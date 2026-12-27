// 自定义接口 SSRF 基本防护：只允许 https、拒绝本机/内网地址（含 DNS 解析结果）。
import { lookup } from "node:dns/promises";
import net from "node:net";

function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a >= 224
    );
  }
  if (net.isIPv6(ip)) {
    const s = ip.toLowerCase();
    return s === "::1" || s === "::" || s.startsWith("fe8") || s.startsWith("fe9") ||
      s.startsWith("fea") || s.startsWith("feb") || s.startsWith("fc") || s.startsWith("fd") ||
      s.startsWith("::ffff:127.") || s.startsWith("::ffff:10.") || s.startsWith("::ffff:192.168.");
  }
  return true;
}

export async function validatePublicHttpsUrl(raw) {
  let u;
  try { u = new URL(String(raw || "").trim()); } catch { throw new Error("Base URL 格式不正确"); }
  if (u.protocol !== "https:") throw new Error("自定义接口只允许 https 地址");
  const host = u.hostname.toLowerCase();
  if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal"))
    throw new Error("不允许使用本机或内网地址");
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error("不允许使用内网 IP 地址");
  } else {
    let addrs;
    try { addrs = await lookup(host, { all: true }); }
    catch { throw new Error(`无法解析域名 ${host}`); }
    if (!addrs.length || addrs.some((a) => isPrivateIp(a.address)))
      throw new Error("该域名解析到内网地址，已拒绝");
  }
  u.username = ""; u.password = ""; u.hash = "";
  return u;
}
