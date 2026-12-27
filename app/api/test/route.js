// 连接测试：用访客 Key 调 Fish 模型列表验证 Key 是否有效，不保存 Key。
export const runtime = "nodejs";

export async function POST(req) {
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
