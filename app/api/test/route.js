// 连接测试：用访客 Key 验证三家服务商配置，不保存 Key。
import { validatePublicHttpsUrl } from "../../../lib/ssrf";

export const runtime = "nodejs";

export async function POST(req) {
  const provider = req.headers.get("x-provider") || "fish";
  let body = {};
  try { body = await req.json(); } catch {}

  if (provider === "minimax") {
    const key = req.headers.get("x-minimax-key");
    if (!key) return Response.json({ error: "请先填写 MiniMax API Key" }, { status: 401 });
    const host = body.region === "global" ? "api.minimax.io" : "api.minimaxi.com";
    try {
      const r = await fetch(`https://${host}/v1/get_voice`, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ voice_type: "system" }),
        redirect: "manual",
      });
      const detail = await r.text().catch(() => "");
      let j = null; try { j = JSON.parse(detail); } catch {}
      const code = j?.base_resp?.status_code;
      if (r.ok && (code === undefined || code === 0))
        return Response.json({ ok: true, message: "MiniMax 连接成功，Key 有效" });
      const msg = j?.base_resp?.status_msg || detail.slice(0, 200);
      return Response.json(
        { error: `MiniMax Key 验证失败（${r.status}）${msg ? "：" + msg : ""}。国内/国际域名不互通，可切换区域再试。` },
        { status: r.ok ? 400 : r.status }
      );
    } catch (e) {
      return Response.json({ error: `连接 MiniMax 失败：${e.message}` }, { status: 502 });
    }
  }

  if (provider === "custom") {
    if (!body.baseUrl) return Response.json({ error: "请先填写自定义接口 Base URL" }, { status: 400 });
    let base;
    try { base = await validatePublicHttpsUrl(body.baseUrl); }
    catch (e) { return Response.json({ error: e.message }, { status: 400 }); }
    const key = req.headers.get("x-custom-key") || "";
    const path = base.pathname.replace(/\/+$/, "").replace(/\/audio\/speech$/, "");
    try {
      const r = await fetch(`${base.origin}${path}/models`, {
        headers: key ? { Authorization: `Bearer ${key}` } : {},
        redirect: "manual",
      });
      if (r.ok) return Response.json({ ok: true, message: "自定义接口连接成功" });
      const detail = (await r.text().catch(() => "")).slice(0, 200);
      return Response.json(
        { error: `自定义接口验证失败（${r.status}）${detail ? "：" + detail : ""}（部分服务不支持 /models，可直接生成测试）` },
        { status: r.status }
      );
    } catch (e) {
      return Response.json({ error: `连接自定义接口失败：${e.message}` }, { status: 502 });
    }
  }

  const key = req.headers.get("x-fish-key");
  if (!key) return Response.json({ error: "请先填写 Fish API Key" }, { status: 401 });
  try {
    const r = await fetch("https://api.fish.audio/model?page_size=1", {
      headers: { Authorization: `Bearer ${key}` },
      redirect: "manual",
    });
    if (r.ok) return Response.json({ ok: true, message: "连接成功，Key 有效" });
    const detail = (await r.text().catch(() => "")).slice(0, 200);
    return Response.json(
      { error: `Key 验证失败（${r.status}）${detail ? "：" + detail : ""}` },
      { status: r.status }
    );
  } catch (e) {
    return Response.json({ error: `连接 Fish Audio 失败：${e.message}` }, { status: 502 });
  }
}
