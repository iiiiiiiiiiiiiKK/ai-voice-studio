// 服务端代理：访客的 Fish API Key 从请求头转发给 Fish Audio，不落盘、不记日志。
export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req) {
  const key = req.headers.get("x-fish-key");
  if (!key) {
    return Response.json(
      { error: "还没有填写 Fish API Key，请先到 Settings 填入你自己的 Key。" },
      { status: 401 }
    );
  }
  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "请求格式不正确" }, { status: 400 });
  }
  const { text, referenceId, model = "s3-pro-free", format = "mp3", speed } = body || {};
  if (!text || !String(text).trim()) {
    return Response.json({ error: "文本不能为空" }, { status: 400 });
  }
  if (String(text).length > 5000) {
    return Response.json({ error: "文本太长，单次最多 5000 字" }, { status: 400 });
  }
  const payload = { text: String(text), format };
  if (referenceId) payload.reference_id = referenceId;
  if (speed && Number(speed) !== 1) payload.prosody = { speed: Number(speed) };

  let upstream;
  try {
    upstream = await fetch("https://api.fish.audio/v1/tts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        model,
      },
      body: JSON.stringify(payload),
      redirect: "manual",
    });
  } catch (e) {
    return Response.json({ error: `连接 Fish Audio 失败：${e.message}` }, { status: 502 });
  }
  if (!upstream.ok) {
    const detail = await upstream.text().catch(() => "");
    let msg = detail.slice(0, 300);
    try {
      const j = JSON.parse(detail);
      msg = j.message || j.error || msg;
    } catch {}
    if (upstream.status === 401 || upstream.status === 403) {
      msg = `Fish Key 无效或无权限（${upstream.status}）：${msg}`;
    } else if (upstream.status === 402) {
      msg = `Fish 账户余额不足（402）：${msg}。可切换免费模型 s3-pro-free。`;
    }
    return Response.json({ error: msg || `Fish Audio 返回 ${upstream.status}` }, { status: upstream.status });
  }
  const audio = await upstream.arrayBuffer();
  return new Response(audio, {
    headers: {
      "Content-Type": format === "wav" ? "audio/wav" : "audio/mpeg",
      "Cache-Control": "no-store",
    },
  });
}
