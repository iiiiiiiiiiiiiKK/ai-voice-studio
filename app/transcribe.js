"use client";
import { useEffect, useRef, useState } from "react";

/* TinyASR 本地转写：WASM 在浏览器里识别，音频不上传、不用 API Key。
   引擎与模型来自 TinyASR（GPL-3.0-or-later）：
   https://github.com/dkaraush/tinyasr
   https://huggingface.co/TelegramMessenger/TinyASR
   模型文件从 HuggingFace 直链下载，首次约 38MB，缓存后离线可用。 */

const HF = "https://huggingface.co/TelegramMessenger/TinyASR/resolve/7a22af6ecb5b28aab96afb92be6b528b079a4d7d/models/";
const FILES = [
  { key: "model", url: HF + "zh.tzf.gz", label: "中文模型", mb: 35.5 },
  { key: "vad", url: HF + "silero_vad.onnx.gz", label: "语音活动检测", mb: 1.9 },
  { key: "para", url: HF + "tinypar.tpar.gz", label: "分段模型", mb: 0.7 },
];
const CACHE = "tinyasr-v1";

/* Worker 源码：单线程 WASM（不依赖跨源隔离），逻辑取自 TinyASR 官方 web 演示并简化为中文文件转写 */
const WORKER_SRC = `
let MEM, x = null, model = 0, vad = null, para = null;
const mem = () => new Uint8Array(MEM.buffer);
function str(p) { if (!p) return null; const m = mem(); let e = p; while (m[e]) e++; return new TextDecoder().decode(m.slice(p, e)); }
function put(b) { const p = x.tinyasr_alloc(b.length); mem().set(b, p); return [p, b.length]; }
function free(a) { x.tinyasr_dealloc(a[0], a[1]); }
function withPcm(a, f) {
  const p = x.tinyasr_alloc(a.length * 4);
  new Float32Array(MEM.buffer, p, a.length).set(a);
  try { return f(p); } finally { x.tinyasr_dealloc(p, a.length * 4); }
}
onmessage = async (ev) => {
  const m = ev.data;
  try {
    if (m.type === "init") {
      vad = new Uint8Array(m.vad);
      para = m.para ? new Uint8Array(m.para) : null;
      const now = () => performance.now() / 1000;
      x = new WebAssembly.Instance(new WebAssembly.Module(m.wasm), { env: { now } }).exports;
      MEM = x.memory;
      postMessage({ type: "ready" });
    } else if (m.type === "model") {
      const a = put(new Uint8Array(m.buf)), v = put(vad), err = x.tinyasr_alloc(256);
      model = x.tinyasr_load(a[0], a[1], v[0], v[1], err, 256);
      free(a); free(v);
      const e = str(err); x.tinyasr_dealloc(err, 256);
      if (!model) throw new Error(e || "模型加载失败");
      if (para) {
        const pb = put(para), pe = x.tinyasr_alloc(256);
        x.tinyasr_set_para(model, pb[0], pb[1], pe, 256);
        free(pb); x.tinyasr_dealloc(pe, 256);
      }
      postMessage({ type: "loaded" });
    } else if (m.type === "file") {
      const t = performance.now(), totalSec = m.x.length / 16000;
      const l = put(new TextEncoder().encode(m.lang + "\\0")), err = x.tinyasr_alloc(512);
      mem()[err] = 0;
      const f = x.tinyasr_file_new(model, l[0], 1, err, 512);
      const e = str(err); free(l); x.tinyasr_dealloc(err, 512);
      if (!f) throw new Error(e || "无法开始识别");
      const drain = () => {
        for (let r; (r = x.tinyasr_file_next(f));) {
          postMessage({ type: "words", words: JSON.parse(str(r)) });
          postMessage({ type: "progress", done: totalSec > 0 ? Math.min(1, x.tinyasr_file_position(f) / totalSec) : 1 });
        }
      };
      for (let off = 0; off < m.x.length; off += 80000) {
        const ch = m.x.subarray(off, Math.min(off + 80000, m.x.length));
        withPcm(ch, (p) => x.tinyasr_file_push(f, p, ch.length));
        drain();
      }
      x.tinyasr_file_finish(f);
      drain();
      x.tinyasr_file_free(f);
      postMessage({ type: "done", sec: (performance.now() - t) / 1000, audioSec: totalSec });
    }
  } catch (err) { postMessage({ type: "error", text: String((err && err.message) || err) }); }
};
`;

let workerPromise = null;

async function gunzip(buf) {
  const b = new Uint8Array(buf, 0, Math.min(2, buf.byteLength));
  if (b[0] !== 0x1f || b[1] !== 0x8b) return buf;
  if (typeof DecompressionStream === "undefined")
    throw new Error("当前浏览器太旧，不支持本地解压模型，请升级浏览器后再试。");
  return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}

async function fetchCached(url, onProgress) {
  let cache = null;
  try { cache = await caches.open(CACHE); } catch {}
  if (cache) {
    const hit = await cache.match(url);
    if (hit) { onProgress && onProgress(1, true); return hit.arrayBuffer(); }
  }
  const r = await fetch(url);
  if (!r.ok) throw new Error(`下载失败（${r.status}），请检查网络后重试。`);
  const total = +r.headers.get("content-length") || 0;
  const rd = r.body.getReader(), parts = [];
  let got = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    parts.push(value); got += value.length;
    onProgress && onProgress(total ? got / total : 0, false, got, total);
  }
  const blob = new Blob(parts);
  if (cache) { try { await cache.put(url, new Response(blob)); } catch {} }
  return blob.arrayBuffer();
}

async function getWorker(onStatus) {
  if (workerPromise) return workerPromise;
  workerPromise = (async () => {
    const bufs = {};
    let doneMb = 0;
    const totalMb = FILES.reduce((s, f) => s + f.mb, 0);
    for (const f of FILES) {
      onStatus({ phase: "download", label: f.label, pct: doneMb / totalMb });
      const raw = await fetchCached(f.url, (p, cached, got, total) => {
        onStatus({ phase: "download", label: f.label, cached,
                   pct: (doneMb + f.mb * p) / totalMb,
                   gotMb: got ? got / 1048576 : 0, fileMb: total ? total / 1048576 : f.mb });
      });
      bufs[f.key] = await gunzip(raw);
      doneMb += f.mb;
    }
    onStatus({ phase: "load", pct: 1 });
    let wasm = null;
    for (const name of ["tinyasr-relaxed.wasm", "tinyasr.wasm"]) {
      try {
        const b = await fetchCached("/tinyasr/" + name);
        if (WebAssembly.validate(b)) { wasm = b; break; }
      } catch {}
    }
    if (!wasm) throw new Error("识别引擎下载失败，请刷新后重试。");
    const src = URL.createObjectURL(new Blob([WORKER_SRC], { type: "text/javascript" }));
    const w = new Worker(src);
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("引擎启动超时，请刷新后重试。")), 60000);
      w.onmessage = (ev) => {
        if (ev.data.type === "ready") {
          w.postMessage({ type: "model", buf: bufs.model }, [bufs.model]);
        } else if (ev.data.type === "loaded") {
          clearTimeout(timer); URL.revokeObjectURL(src); resolve();
        } else if (ev.data.type === "error") {
          clearTimeout(timer); reject(new Error(ev.data.text));
        }
      };
      w.onerror = () => { clearTimeout(timer); reject(new Error("识别引擎出错，请刷新后重试。")); };
      w.postMessage({ type: "init", wasm, vad: bufs.vad, para: bufs.para },
                    [wasm, bufs.vad, bufs.para]);
    });
    return w;
  })();
  workerPromise.catch(() => { workerPromise = null; });
  return workerPromise;
}

async function decodeTo16k(blob) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  try {
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    const frames = Math.ceil(buf.duration * 16000);
    const off = new OfflineAudioContext(1, frames, 16000);
    const src = off.createBufferSource();
    src.buffer = buf; src.connect(off.destination); src.start();
    const rendered = await off.startRendering();
    return { pcm: rendered.getChannelData(0).slice(), duration: buf.duration };
  } finally { ctx.close(); }
}

function groupSegments(words) {
  const segs = [];
  let cur = null;
  for (const w of words) {
    if (!w.text || w.text === "\n" || w.text === "\n\n") continue;
    const gap = cur ? w.start - cur.end : 0;
    if (!cur || gap > 1.4 || /[。！？!?…]$/.test(cur.text) && cur.text.length > 12) {
      cur = { start: w.start, end: w.end, text: "" };
      segs.push(cur);
    }
    cur.text += (cur.text && !w.join && !/[，。！？、；：,.!?;:]/.test(w.text[0]) ? "" : "") + w.text;
    cur.end = w.end;
  }
  return segs.filter((s) => s.text.trim());
}

const DEMOS = [
  { slug: "batch3-2", name: "奶茶少女音", dur: "0:21" },
  { slug: "yujie", name: "御姐音", dur: "0:05" },
  { slug: "batch3-1", name: "凶巴巴关心音", dur: "0:21" },
];

const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const fmtSrt = (s) => {
  const ms = Math.round((s % 1) * 1000);
  return `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(Math.floor(s) % 60).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
};

export default function Transcribe({ Player, Icon, downloadBlob, onSaveToLibrary }) {
  const [lang, setLang] = useState("zh-Hans");
  const [phase, setPhase] = useState("idle"); // idle|download|load|decode|recognize|done|error
  const [statusText, setStatusText] = useState("");
  const [pct, setPct] = useState(0);
  const [fileInfo, setFileInfo] = useState(null);
  const [blob, setBlob] = useState(null);
  const [segments, setSegments] = useState([]);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [recording, setRecording] = useState(false);
  const [recSec, setRecSec] = useState(0);
  const fileRef = useRef(null);
  const topRef = useRef(null);
  const demoAudioRef = useRef(null);
  const [demoPlaying, setDemoPlaying] = useState("");
  const recRef = useRef(null);
  const busy = ["download", "load", "decode", "recognize"].includes(phase);

  useEffect(() => () => { try { recRef.current?.stream?.getTracks().forEach((t) => t.stop()); } catch {} }, []);

  async function transcribe(inputBlob, name) {
    setError(""); setSegments([]); setCopied(false); setSavedMsg("");
    setBlob(inputBlob);
    setFileInfo({ name, size: inputBlob.size });
    try {
      setPhase("decode"); setStatusText("正在读取音频…"); setPct(0);
      const { pcm, duration } = await decodeTo16k(inputBlob);
      setFileInfo({ name, size: inputBlob.size, duration });
      const w = await getWorker((s) => {
        if (s.phase === "download") {
          setPhase("download"); setPct(s.pct);
          setStatusText(s.cached ? "正在加载已缓存的模型…"
            : `首次使用需下载${s.label}（共约 38MB，之后离线可用）${s.gotMb ? ` ${s.gotMb.toFixed(1)} / ${s.fileMb.toFixed(1)} MB` : ""}`);
        } else { setPhase("load"); setStatusText("正在加载识别模型…"); }
      });
      setPhase("recognize"); setPct(0); setStatusText("正在本地识别…");
      const words = [];
      await new Promise((resolve, reject) => {
        w.onmessage = (ev) => {
          const m = ev.data;
          if (m.type === "words") { words.push(...m.words); setSegments(groupSegments(words)); }
          else if (m.type === "progress") setPct(m.done);
          else if (m.type === "done") {
            setSegments(groupSegments(words));
            setPhase("done");
            setStatusText(`识别完成 · ${m.audioSec.toFixed(0)} 秒音频用时 ${m.sec.toFixed(1)} 秒，全程在本机完成`);
            resolve();
          } else if (m.type === "error") reject(new Error(m.text));
        };
        w.onerror = () => reject(new Error("识别引擎出错，请刷新后重试。"));
        w.postMessage({ type: "file", x: pcm, lang }, [pcm.buffer]);
      });
    } catch (e) {
      setPhase("error");
      setError(e.message || "识别失败");
    }
  }

  async function toggleRecord() {
    if (recording) { recRef.current?.rec?.stop(); return; }
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        clearInterval(recRef.current.timer);
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const b = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
        transcribe(b, "录音 " + new Date().toLocaleTimeString("zh-CN", { hour12: false }));
      };
      recRef.current = { rec, stream, timer: setInterval(() => setRecSec((s) => s + 1), 1000) };
      setRecSec(0); setRecording(true);
      rec.start();
    } catch {
      setError("无法使用麦克风，请在浏览器设置里允许录音权限，或改用上传文件。");
    }
  }

  async function runDemo(d) {
    if (busy) return;
    try { demoAudioRef.current?.pause(); } catch {}
    setDemoPlaying("");
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    try {
      const r = await fetch(`/voices/${d.slug}.mp3`);
      if (!r.ok) throw new Error("演示音频加载失败，请检查网络后重试。");
      const b = await r.blob();
      transcribe(new Blob([b], { type: "audio/mpeg" }), `演示 · ${d.name}.mp3`);
    } catch (e) { setPhase("error"); setError(e.message || "演示音频加载失败"); }
  }

  const fullText = segments.map((s) => s.text).join("\n");
  const baseName = (fileInfo?.name || "transcript").replace(/\.[^.]+$/, "")
    .replace(/[\\/:*?"<>|]/g, "-").trim() || "transcript";
  const MIME_EXT = { "audio/mpeg": "mp3", "audio/wav": "wav", "audio/x-wav": "wav",
    "audio/mp4": "m4a", "audio/aac": "aac", "audio/flac": "flac", "audio/ogg": "ogg",
    "audio/webm": "webm", "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };
  const srcExt = ((fileInfo?.name || "").match(/\.([a-z0-9]+)$/i)?.[1]
    || MIME_EXT[(blob?.type || "").split(";")[0]] || "audio").toLowerCase();
  const today = new Date();
  const dateStr = `${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, "0")}${String(today.getDate()).padStart(2, "0")}`;

  return (
    <>
      <div ref={topRef} className="tr-head">
        <h2 className="tr-title">语音转文字</h2>
        <span className="tr-badge">本地识别 · 不上传 · 免费</span>
      </div>
      <div className="card">
        <div className="seg" style={{ marginBottom: 14 }}>
          <button className={lang === "zh-Hans" ? "on" : ""} disabled={busy}
                  onClick={() => setLang("zh-Hans")}>简体中文</button>
          <button className={lang === "zh-Hant" ? "on" : ""} disabled={busy}
                  onClick={() => setLang("zh-Hant")}>繁體中文</button>
        </div>
        <div className="tr-actions">
          <button className="tr-upload" disabled={busy || recording}
                  onClick={() => fileRef.current?.click()}>
            <span className="tr-upload-ico"><Icon name="upload" size={24} /></span>
            <span className="tr-upload-title">点击上传音频/视频</span>
            <span className="small">支持 MP3 / WAV / M4A / MP4 / MOV</span>
          </button>
          <button className={`tr-record ${recording ? "on" : ""}`} disabled={busy}
                  onClick={toggleRecord}>
            <span className="tr-record-ico"><Icon name="mic" size={24} /></span>
            <span className="tr-upload-title">{recording ? `录音中 ${fmtTime(recSec)}` : "开始录音"}</span>
            <span className="small">{recording ? "点按停止并识别" : "点按说话"}</span>
          </button>
        </div>
        <input ref={fileRef} type="file"
               accept="audio/*,video/mp4,video/quicktime,.mp3,.wav,.m4a,.aac,.flac,.mp4,.mov,.webm"
               style={{ display: "none" }}
               onChange={(e) => {
                 const f = e.target.files[0];
                 if (f) transcribe(f, f.name);
                 e.target.value = "";
               }} />
        {busy && (
          <div className="tr-status">
            <div className="small">{statusText}</div>
            <div className="tr-progress"><i style={{ width: `${Math.round(pct * 100)}%` }} /></div>
          </div>
        )}
        {phase === "done" && <div className="ok" style={{ marginTop: 12, marginBottom: 0 }}>{statusText}</div>}
        {error && <div className="err" style={{ marginTop: 12, marginBottom: 0 }}>{error}</div>}
      </div>

      {blob && fileInfo && (
        <div className="card">
          <div className="lib-item" style={{ marginBottom: 10 }}>
            <div className="grow">
              <div className="voice-name ellipsis">{fileInfo.name}</div>
              <div className="small">
                {fileInfo.duration ? `${fmtTime(fileInfo.duration)} · ` : ""}
                {(fileInfo.size / 1048576).toFixed(1)} MB
              </div>
            </div>
          </div>
          <Player blob={blob} />
        </div>
      )}

      {segments.length > 0 && (
        <div className="card">
          <p className="label">识别结果</p>
          <div className="tr-segments">
            {segments.map((s, i) => (
              <div className="tr-seg" key={i}>
                <span className="tr-time">{fmtTime(s.start)}</span>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
          <div className="tr-result-actions">
            <button className="btn-primary tr-copy" onClick={async () => {
              try { await navigator.clipboard.writeText(fullText); }
              catch {
                const ta = document.createElement("textarea");
                ta.value = fullText; ta.style.position = "fixed"; ta.style.opacity = "0";
                document.body.appendChild(ta); ta.select();
                try { document.execCommand("copy"); } catch {}
                ta.remove();
              }
              setCopied(true); setTimeout(() => setCopied(false), 1600);
            }}>{copied ? "已复制" : "复制全文"}</button>
            <button className="btn-secondary tr-export" onClick={() =>
              downloadBlob(new Blob([segments.map((s, i) =>
                `${i + 1}\n${fmtSrt(s.start)} --> ${fmtSrt(s.end)}\n${s.text}\n`).join("\n")],
                { type: "text/plain;charset=utf-8" }), baseName + ".srt")}>
              字幕 SRT
            </button>
            <button className="btn-secondary tr-export" onClick={() =>
              downloadBlob(new Blob([fullText], { type: "text/plain;charset=utf-8" }), baseName + ".txt")}>
              导出 TXT
            </button>
            <button className="btn-secondary tr-export" disabled={!blob} onClick={() =>
              blob && downloadBlob(blob, `${baseName}-转写${dateStr}.${srcExt}`)}>
              导出音频
            </button>
            <button className="btn-secondary tr-export" disabled={!blob || !onSaveToLibrary} onClick={async () => {
              try {
                const ok = await onSaveToLibrary({
                  name: `${baseName}-转写${dateStr}.${srcExt}`, blob, text: fullText,
                  segments: segments.map((s) => ({ start: s.start, end: s.end, text: s.text })),
                });
                setSavedMsg(ok ? "已存入素材库，去「素材」页查看" : "素材库里已存在这条转写，未重复保存");
              } catch { setSavedMsg("保存失败，浏览器存储可能已满"); }
            }}>存素材库</button>
            <button className="btn-secondary tr-export" onClick={async () => {
              const title = `${baseName} 转写`;
              if (blob && navigator.canShare) {
                const file = new File([blob], `${baseName}-转写${dateStr}.${srcExt}`,
                  { type: blob.type || "audio/mpeg" });
                if (navigator.canShare({ files: [file] })) {
                  try { await navigator.share({ files: [file], title, text: fullText }); return; }
                  catch (e) { if (e && e.name === "AbortError") return; }
                }
              }
              if (navigator.share) {
                try { await navigator.share({ title, text: fullText }); return; }
                catch (e) { if (e && e.name === "AbortError") return; }
              }
              try { await navigator.clipboard.writeText(fullText); } catch {}
              setSavedMsg("当前浏览器不支持系统分享，已复制全文，可粘贴发送");
            }}>分享</button>
          </div>
          {savedMsg && <div className="ok" style={{ marginTop: 10, marginBottom: 0 }}>{savedMsg}</div>}
        </div>
      )}


      <div className="card demo-card">
        <p className="label demo-title">演示素材 · 点一下看效果</p>
        <div className="demo-steps">
          <span><b>1</b>选音频或录音</span>
          <span><b>2</b>本地识别不上传</span>
          <span><b>3</b>复制全文或导出字幕</span>
        </div>
        {DEMOS.map((d) => (
          <div className="demo-item" key={d.slug}>
            <img className="avatar avatar-img" src={`/voices/avatars/${d.slug}-v2.jpg`} alt={d.name} loading="lazy" />
            <div className="grow">
              <div className="voice-name">{d.name}</div>
              <div className="small">内置演示音频 · {d.dur}</div>
            </div>
            <button className="play-btn demo-play" aria-label={`播放${d.name}演示`}
                    onClick={() => {
                      const a = demoAudioRef.current; if (!a) return;
                      if (demoPlaying === d.slug) { a.pause(); return; }
                      a.src = `/voices/${d.slug}.mp3`; a.play();
                      setDemoPlaying(d.slug);
                    }}>
              <Icon name={demoPlaying === d.slug ? "pause" : "play"} size={18} />
            </button>
            <button className="btn-secondary demo-run" disabled={busy} onClick={() => runDemo(d)}>
              一键转写演示
            </button>
          </div>
        ))}
        <audio ref={demoAudioRef} preload="none"
               onPause={() => setDemoPlaying("")} onEnded={() => setDemoPlaying("")} />
        <p className="small" style={{ margin: "10px 2px 0", lineHeight: 1.6 }}>
          点「一键转写演示」会把这条音频送进上面的真实识别流程，首次需下载约 38MB 模型，之后离线可用。
        </p>
      </div>

    </>
  );
}
