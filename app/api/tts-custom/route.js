// 服务端代理：OpenAI 兼容 TTS。访客的 Base URL + Key 转发 /audio/speech，不落盘、不记日志。
import { validatePublicHttpsUrl } from "../../../lib/ssrf";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req) {
  let body;
  try { body = await req.json(); }
  catch { return Response.json({ error: "请求格式不正确" }, { status: 400 }); }
  const { text, baseUrl, model, voice, format = "mp3", speed = 1 } = body || {};
  const key = req.headers.get("x-custom-key") || "";
  if (!baseUrl) return Response.json({ error: "还没有填写自定义接口 Base URL，请先到 Settings 配置。" }, { status: 400 });
  if (!model) return Response.json({ error: "请填写自定义接口 Model" }, { status: 400 });
  if (!voice) return Response.json({ error: "请填写自定义接口 Voice" }, { status: 400 });
  if (!text || !String(text).trim()) return Response.json({ error: "文本不能为空" }, { status: 400 });
  if (String(text).length > 5000)
    return Response.json({ error: "文本太长，单次最多 5000 字" }, { status: 400 });

  let base;
  try { base = await validatePublicHttpsUrl(baseUrl); }
  catch (e) { return Response.json({ error: e.message }, { status: 400 }); }
  const path = base.pathname.replace(/\/+$/, "");
  const url = path.endsWith("/audio/speech")
    ? `${base.origin}${path}`
    : `${base.origin}${path}/audio/speech`;

  let upstream;
  try {
    upstream = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(key ? { Authorization: `Bearer ${key}` } : {}),
      },
      body: JSON.stringify({
        model: String(model), input: String(text), voice: String(voice),
        response_format: format === "wav" ? "wav" : "mp3",
        speed: Math.min(4, Math.max(0.25, Number(speed) || 1)),
      }),
      redirect: "manual",
    });
  } catch (e) {
    return Response.json({ error: `连接自定义接口失败：${e.message}` }, { status: 502 });
  }
  if (!upstream.ok) {
    const detail = (await upstream.text().catch(() => "")).slice(0, 300);
    let msg = detail;
    try { const j = JSON.parse(detail); msg = j.error?.message || j.message || j.error || msg; } catch {}
    if (upstream.status === 401 || upstream.status === 403)
      msg = `自定义接口 Key 无效或无权限（${upstream.status}）：${msg}`;
    return Response.json({ error: msg || `自定义接口返回 ${upstream.status}` }, { status: upstream.status });
  }
  const audio = await upstream.arrayBuffer();
  return new Response(audio, {
    headers: {
      "Content-Type": upstream.headers.get("content-type") ||
        (format === "wav" ? "audio/wav" : "audio/mpeg"),
      "Cache-Control": "no-store",
    },
  });
}
