// 服务端代理：访客的 MiniMax API Key 从请求头转发，不落盘、不记日志。
// 官方接口 POST /v1/t2a_v2；国内域名 api.minimaxi.com，国际域名 api.minimax.io。
export const runtime = "nodejs";
export const maxDuration = 60;

const MODELS = ["speech-2.8-hd", "speech-2.8-turbo", "speech-2.6-hd", "speech-2.6-turbo",
  "speech-02-hd", "speech-02-turbo", "speech-01-hd", "speech-01-turbo"];
const EMOTIONS = ["happy", "sad", "angry", "fearful", "disgusted", "surprised", "calm", "fluent", "whisper"];

export async function POST(req) {
  const key = req.headers.get("x-minimax-key");
  if (!key) {
    return Response.json(
      { error: "还没有填写 MiniMax API Key，请先到 Settings 填入你自己的 Key。" },
      { status: 401 }
    );
  }
  let body;
  try { body = await req.json(); }
  catch { return Response.json({ error: "请求格式不正确" }, { status: 400 }); }
  const { text, voiceId, model = "speech-02-hd", speed = 1, vol = 1, pitch = 0,
          emotion = "auto", format = "mp3", region = "cn" } = body || {};
  if (!text || !String(text).trim())
    return Response.json({ error: "文本不能为空" }, { status: 400 });
  if (String(text).length > 5000)
    return Response.json({ error: "文本太长，单次最多 5000 字" }, { status: 400 });
  if (!voiceId || !String(voiceId).trim())
    return Response.json({ error: "请填写 MiniMax Voice ID" }, { status: 400 });
  if (!MODELS.includes(model))
    return Response.json({ error: `不支持的 MiniMax 模型：${model}` }, { status: 400 });

  const voiceSetting = {
    voice_id: String(voiceId).trim(),
    speed: Math.min(2, Math.max(0.5, Number(speed) || 1)),
    vol: Math.min(10, Math.max(0.1, Number(vol) || 1)),
    pitch: Math.min(12, Math.max(-12, Math.round(Number(pitch) || 0))),
  };
  if (EMOTIONS.includes(emotion)) voiceSetting.emotion = emotion;
  const payload = {
    model,
    text: String(text),
    stream: false,
    voice_setting: voiceSetting,
    audio_setting: {
      sample_rate: 32000, bitrate: 128000,
      format: format === "wav" ? "wav" : "mp3", channel: 1,
    },
    output_format: "hex",
  };
  const host = region === "global" ? "api.minimax.io" : "api.minimaxi.com";
  let upstream;
  try {
    upstream = await fetch(`https://${host}/v1/t2a_v2`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      redirect: "manual",
    });
  } catch (e) {
    return Response.json({ error: `连接 MiniMax 失败：${e.message}` }, { status: 502 });
  }
  const detail = await upstream.text().catch(() => "");
  let j = null;
  try { j = JSON.parse(detail); } catch {}
  const statusCode = j?.base_resp?.status_code;
  if (!upstream.ok || (statusCode !== undefined && statusCode !== 0)) {
    let msg = j?.base_resp?.status_msg || detail.slice(0, 300);
    if (upstream.status === 401 || upstream.status === 403 || statusCode === 1004 || statusCode === 2049)
      msg = `MiniMax Key 无效或无权限：${msg}（国内/国际域名不互通，可在 Settings 切换区域）`;
    else if (statusCode === 1008 || statusCode === 2056)
      msg = `MiniMax 账户余额或额度不足：${msg}`;
    return Response.json(
      { error: msg || `MiniMax 返回 ${upstream.status}` },
      { status: upstream.ok ? 400 : upstream.status }
    );
  }
  const hex = j?.data?.audio;
  if (!hex) return Response.json({ error: "MiniMax 未返回音频数据" }, { status: 502 });
  const audio = Buffer.from(hex, "hex");
  return new Response(audio, {
    headers: {
      "Content-Type": format === "wav" ? "audio/wav" : "audio/mpeg",
      "Cache-Control": "no-store",
    },
  });
}
