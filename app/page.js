"use client";
import { useEffect, useRef, useState } from "react";
import { BUILTIN_VOICES, MODELS } from "../lib/voices";

/* ---------- IndexedDB 素材库 ---------- */
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open("ai-voice-studio", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("assets", { keyPath: "id" });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function idbAll() {
  const db = await idb();
  return new Promise((res, rej) => {
    const q = db.transaction("assets").objectStore("assets").getAll();
    q.onsuccess = () => res(q.result.sort((a, b) => b.createdAt - a.createdAt));
    q.onerror = () => rej(q.error);
  });
}
async function idbPut(item) {
  const db = await idb();
  return new Promise((res, rej) => {
    const q = db.transaction("assets", "readwrite").objectStore("assets").put(item);
    q.onsuccess = () => res();
    q.onerror = () => rej(q.error);
  });
}
async function idbDel(id) {
  const db = await idb();
  return new Promise((res, rej) => {
    const q = db.transaction("assets", "readwrite").objectStore("assets").delete(id);
    q.onsuccess = () => res();
    q.onerror = () => rej(q.error);
  });
}

/* ---------- 工具 ---------- */
function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
async function shareBlob(blob, name) {
  const file = new File([blob], name, { type: blob.type || "audio/mpeg" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({ files: [file], title: name });
  } else downloadBlob(blob, name);
}
function encodeWavPCM16(buffer) {
  const ch = Math.min(2, buffer.numberOfChannels);
  const rate = buffer.sampleRate, len = buffer.length * ch;
  const out = new ArrayBuffer(44 + len * 2), v = new DataView(out);
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, "RIFF"); v.setUint32(4, 36 + len * 2, true); ws(8, "WAVEfmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * ch * 2, true);
  v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); ws(36, "data");
  v.setUint32(40, len * 2, true);
  const chans = Array.from({ length: ch }, (_, i) => buffer.getChannelData(i));
  let o = 44;
  for (let i = 0; i < buffer.length; i++)
    for (let c = 0; c < ch; c++) {
      const s = Math.max(-1, Math.min(1, chans[c][i]));
      v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2;
    }
  return new Blob([out], { type: "audio/wav" });
}
async function peaksOf(blob, n = 48) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    const d = buf.getChannelData(0), step = Math.floor(d.length / n), peaks = [];
    for (let i = 0; i < n; i++) {
      let m = 0;
      for (let j = 0; j < step; j += 40) m = Math.max(m, Math.abs(d[i * step + j] || 0));
      peaks.push(Math.max(0.08, m));
    }
    ctx.close();
    return peaks;
  } catch { return Array.from({ length: n }, () => 0.3 + Math.random() * 0.4); }
}

/* ---------- 播放器 ---------- */
function Player({ blob, url, title, onExport, onShare }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [prog, setProg] = useState(0);
  const [dur, setDur] = useState(0);
  const [peaks, setPeaks] = useState([]);
  const [src, setSrc] = useState(url || "");
  useEffect(() => {
    if (blob) { const u = URL.createObjectURL(blob); setSrc(u); peaksOf(blob).then(setPeaks);
      return () => URL.revokeObjectURL(u); }
  }, [blob]);
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  return (
    <div>
      <div className="row" style={{ gap: 12 }}>
        <button className="play-btn" aria-label="播放/暂停" onClick={() => {
          const a = audioRef.current; if (!a) return;
          playing ? a.pause() : a.play();
        }}>{playing ? "❚❚" : "▶"}</button>
        <div className="wave" onClick={(e) => {
          const a = audioRef.current; if (!a || !dur) return;
          const r = e.currentTarget.getBoundingClientRect();
          a.currentTime = ((e.clientX - r.left) / r.width) * dur;
        }}>
          {(peaks.length ? peaks : Array(48).fill(0.3)).map((p, i) => (
            <i key={i} className={dur && i / 48 <= prog / dur ? "played" : ""}
               style={{ height: `${Math.round(p * 40) + 4}px` }} />
          ))}
        </div>
      </div>
      <div className="meta"><span>{fmt(prog)}</span><span>{title || ""}</span><span>{fmt(dur)}</span></div>
      <audio ref={audioRef} src={src} preload="metadata"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setProg(0); }}
        onLoadedMetadata={(e) => setDur(e.target.duration || 0)}
        onTimeUpdate={(e) => setProg(e.target.currentTime)} />
      {(onExport || onShare) && (
        <div className="row" style={{ marginTop: 10 }}>
          {onExport && <button className="btn-secondary" onClick={onExport}>⬇ 导出</button>}
          {onShare && <button className="btn-secondary" onClick={onShare}>↗ 系统分享</button>}
        </div>
      )}
    </div>
  );
}

/* ---------- 主应用 ---------- */
export default function Home() {
  const [tab, setTab] = useState("create");
  const [theme, setTheme] = useState("dark");
  const [apiKey, setApiKey] = useState("");
  const [keyInput, setKeyInput] = useState("");
  const [customVoices, setCustomVoices] = useState([]);
  const [voiceId, setVoiceId] = useState(BUILTIN_VOICES[0].referenceId);
  const [text, setText] = useState("");
  const [model, setModel] = useState("s3-pro-free");
  const [format, setFormat] = useState("mp3");
  const [speed, setSpeed] = useState(1);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [okMsg, setOkMsg] = useState("");
  const [versions, setVersions] = useState([]);
  const [assets, setAssets] = useState([]);
  const [newVoice, setNewVoice] = useState({ name: "", referenceId: "" });
  const fileRef = useRef(null);
  const backupRef = useRef(null);

  const allVoices = [...BUILTIN_VOICES, ...customVoices];
  const currentVoice = allVoices.find((v) => v.referenceId === voiceId) || BUILTIN_VOICES[0];

  useEffect(() => {
    const t = localStorage.getItem("avs-theme") || "dark";
    setTheme(t); document.documentElement.dataset.theme = t;
    setApiKey(localStorage.getItem("avs-fish-key") || "");
    try { setCustomVoices(JSON.parse(localStorage.getItem("avs-custom-voices") || "[]")); } catch {}
    idbAll().then(setAssets).catch(() => {});
  }, []);

  const applyTheme = (t) => {
    setTheme(t); document.documentElement.dataset.theme = t;
    localStorage.setItem("avs-theme", t);
  };
  const saveCustom = (list) => {
    setCustomVoices(list);
    localStorage.setItem("avs-custom-voices", JSON.stringify(list));
  };
  const refreshAssets = () => idbAll().then(setAssets).catch(() => {});

  async function generate() {
    setErr(""); setOkMsg("");
    if (!apiKey) { setErr("还没有填写 Fish API Key。点下方 Settings 填入你自己的 Key 后再生成。"); setTab("settings"); return; }
    if (!text.trim()) { setErr("先输入要生成的文本。"); return; }
    setBusy(true);
    try {
      const r = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-fish-key": apiKey },
        body: JSON.stringify({ text, referenceId: voiceId, model, format, speed }),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j.error || `生成失败（${r.status}）`);
      }
      const blob = await r.blob();
      const v = {
        id: Date.now(), blob, text, voiceName: currentVoice.name, model, format,
        name: `${currentVoice.name}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "")}.${format}`,
      };
      setVersions((prev) => [v, ...prev]);
      await idbPut({ id: v.id, name: v.name, blob, kind: "AI 生成", createdAt: v.id,
                     note: `${currentVoice.name} · ${model}` });
      refreshAssets();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }

  async function testKey() {
    setErr(""); setOkMsg("");
    const key = keyInput.trim() || apiKey;
    if (!key) { setErr("请先填写 Fish API Key。"); return; }
    setBusy(true);
    try {
      const r = await fetch("/api/test", { method: "POST", headers: { "x-fish-key": key } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || `验证失败（${r.status}）`);
      setOkMsg(j.message || "连接成功");
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }

  async function importFile(file) {
    setErr("");
    try {
      let blob, name = file.name;
      if (file.type.startsWith("video/") || /\.(mp4|mov|m4v)$/i.test(file.name)) {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const buf = await ctx.decodeAudioData(await file.arrayBuffer());
        blob = encodeWavPCM16(buf); ctx.close();
        name = file.name.replace(/\.[^.]+$/, "") + ".wav";
      } else blob = file;
      await idbPut({ id: Date.now(), name, blob, kind: "本地导入", createdAt: Date.now(), note: "" });
      refreshAssets(); setOkMsg(`已导入「${name}」到素材库`);
    } catch (e) { setErr(`导入失败：${e.message}。该文件浏览器可能无法解码。`); }
  }

  function exportBackup() {
    const data = { app: "ai-voice-studio", version: 1, theme, customVoices };
    downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
                 "ai-voice-studio-backup.json");
  }
  async function importBackup(file) {
    try {
      const data = JSON.parse(await file.text());
      if (Array.isArray(data.customVoices)) saveCustom(data.customVoices);
      if (data.theme) applyTheme(data.theme);
      setOkMsg("备份已恢复（不含 API Key）");
    } catch { setErr("备份文件格式不正确"); }
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-main">
          <h1>AI Voice Studio</h1>
          <a className="author" href="https://x.com/0xkillcoin" target="_blank" rel="noopener noreferrer">@oAdam新新</a>
        </div>
        <a className="github-btn" href="https://github.com/iiiiiiiiiiiiiKK/ai-voice-studio"
           target="_blank" rel="noopener noreferrer" aria-label="GitHub 仓库" title="GitHub 仓库">
          <svg viewBox="0 0 16 16" width="22" height="22" fill="currentColor" aria-hidden="true">
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
          </svg>
        </a>
      </header>
      <p className="sub">AI 配音工作台 · 内置 18 个克隆音色 · 填自己的 Fish Key 即可生成</p>
      {err && <div className="err">{err}</div>}
      {okMsg && <div className="ok">{okMsg}</div>}

      {tab === "create" && (
        <>
          <div className="card">
            <p className="label">音色（Fish Audio）</p>
            <div className="chips">
              {allVoices.map((v) => (
                <button key={v.referenceId} className={`chip ${v.referenceId === voiceId ? "on" : ""}`}
                        onClick={() => setVoiceId(v.referenceId)}>{v.name}</button>
              ))}
            </div>
            <p className="label" style={{ marginTop: 12 }}>文本</p>
            <textarea value={text} onChange={(e) => setText(e.target.value)}
              placeholder="输入要生成的文本，例如：你好呀，今天也要开心哦。" />
            <div className="meta"><span>{text.length} 字</span><span>当前音色：{currentVoice.name}</span></div>
          </div>
          <div className="card">
            <p className="label">模型</p>
            <select value={model} onChange={(e) => setModel(e.target.value)}>
              {MODELS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
            <div className="row row-stack" style={{ marginTop: 14 }}>
              <div>
                <p className="label">语速 {speed.toFixed(2)}×</p>
                <input type="range" min="0.5" max="2" step="0.05" value={speed}
                       onChange={(e) => setSpeed(Number(e.target.value))} />
              </div>
              <div>
                <p className="label">格式</p>
                <div className="seg">
                  {["mp3", "wav"].map((f) => (
                    <button key={f} className={format === f ? "on" : ""}
                            onClick={() => setFormat(f)}>{f.toUpperCase()}</button>
                  ))}
                </div>
              </div>
            </div>
            <div style={{ height: 14 }} />
            <button className="btn-primary" disabled={busy} onClick={generate}>
              {busy ? "生成中…" : apiKey ? "🎙 生成语音" : "先填 Fish Key 再生成"}
            </button>
            {!apiKey && (
              <p className="small" style={{ marginTop: 10, lineHeight: 1.6 }}>
                还没有 Fish Key？到 <a href="https://fish.audio" target="_blank" rel="noreferrer">fish.audio</a> 注册，
                在 API 页面创建 Key，然后填到 Settings。免费模型 s3-pro-free 不扣费。
              </p>
            )}
          </div>
          {versions.length > 0 && (
            <div className="card">
              <p className="label">生成版本（{versions.length}）</p>
              {versions.map((v, i) => (
                <div className="version" key={v.id}>
                  <div className="small" style={{ marginBottom: 8 }}>
                    V{versions.length - i} · {v.voiceName} · {v.model} · {v.text.slice(0, 24)}
                  </div>
                  <Player blob={v.blob}
                    onExport={() => downloadBlob(v.blob, v.name)}
                    onShare={() => shareBlob(v.blob, v.name)} />
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === "voices" && (
        <>
          <div className="voice-grid">
            {allVoices.map((v) => (
              <div key={v.referenceId} className={`voice-card ${v.referenceId === voiceId ? "sel" : ""}`}>
                <div className="voice-head">
                  <div className="avatar">{v.name.slice(0, 1)}</div>
                  <div className="voice-head-text">
                    <div className="voice-name">{v.name}</div>
                    <div className="voice-tags">{v.tags || "自定义音色"}</div>
                  </div>
                  <span className={`badge ${v.slug ? "" : "mine"}`}>{v.slug ? "内置音色" : "我的音色"}</span>
                </div>
                {v.slug
                  ? <Player url={`/voices/${v.slug}.mp3`} />
                  : <p className="small">reference_id：{v.referenceId.slice(0, 8)}…</p>}
                <div className="row" style={{ marginTop: 10 }}>
                  <button className="btn-secondary" onClick={() => { setVoiceId(v.referenceId); setTab("create"); }}>
                    使用
                  </button>
                  {!v.slug && (
                    <button className="btn-secondary danger" onClick={() =>
                      saveCustom(customVoices.filter((c) => c.referenceId !== v.referenceId))}>删除</button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="add-voice">
            <div className="add-voice-head">
              <span className="badge mine">我的音色</span>
              <span className="add-voice-title">添加自己的 Fish 音色</span>
            </div>
            <p className="add-voice-desc">
              上方是本站内置音色；这里填你自己在 Fish Audio 的音色 reference_id，
              添加后只保存在本机浏览器，和内置音色一起出现在列表与 Create 里。
            </p>
            <input type="text" placeholder="音色名称" value={newVoice.name}
                   onChange={(e) => setNewVoice({ ...newVoice, name: e.target.value })} />
            <div style={{ height: 10 }} />
            <input type="text" placeholder="Fish reference_id" value={newVoice.referenceId}
                   onChange={(e) => setNewVoice({ ...newVoice, referenceId: e.target.value })} />
            <div style={{ height: 12 }} />
            <button className="btn-primary" onClick={() => {
              if (!newVoice.name.trim() || !newVoice.referenceId.trim()) { setErr("名称和 reference_id 都要填"); return; }
              saveCustom([...customVoices, { name: newVoice.name.trim(),
                referenceId: newVoice.referenceId.trim(), tags: "自定义音色" }]);
              setNewVoice({ name: "", referenceId: "" }); setOkMsg("音色已添加，保存在本机浏览器");
            }}>添加音色</button>
          </div>
        </>
      )}

      {tab === "library" && (
        <>
          <div className="card">
            <p className="label">素材库（保存在本机浏览器）</p>
            <button className="btn-primary" onClick={() => fileRef.current?.click()}>
              ⬆ 导入音频 / 视频提取声音
            </button>
            <input ref={fileRef} type="file" accept="audio/*,video/mp4,video/quicktime,.mp3,.wav,.m4a,.aac,.flac,.mp4,.mov"
                   style={{ display: "none" }}
                   onChange={(e) => { if (e.target.files[0]) importFile(e.target.files[0]); e.target.value = ""; }} />
            <p className="small" style={{ marginTop: 8 }}>支持 MP3/WAV/M4A/FLAC 及 MP4/MOV 视频提取（浏览器本地解码，不上传）。</p>
          </div>
          {assets.length === 0 && <div className="card"><p className="small">还没有素材。生成一条语音或导入文件后会出现在这里。</p></div>}
          {assets.map((a) => (
            <div className="card" key={a.id}>
              <div className="lib-item">
                <div className="grow">
                  <div className="voice-name ellipsis">{a.name}</div>
                  <div className="small">{a.kind}{a.note ? ` · ${a.note}` : ""} · {(a.blob.size / 1024).toFixed(0)} KB</div>
                </div>
                <button className="icon-btn" title="重命名" onClick={async () => {
                  const name = prompt("新名称", a.name);
                  if (name) { await idbPut({ ...a, name }); refreshAssets(); }
                }}>✎</button>
                <button className="icon-btn danger" title="删除" onClick={async () => {
                  if (confirm(`删除「${a.name}」？`)) { await idbDel(a.id); refreshAssets(); }
                }}>🗑</button>
              </div>
              <div style={{ height: 10 }} />
              <Player blob={a.blob}
                onExport={() => downloadBlob(a.blob, a.name)}
                onShare={() => shareBlob(a.blob, a.name)} />
            </div>
          ))}
        </>
      )}

      {tab === "settings" && (
        <>
          <div className="card">
            <p className="label">Fish Audio API Key（只存本机浏览器）</p>
            <input type="password" placeholder={apiKey ? `已保存（尾号 ${apiKey.slice(-4)}），输入可更换` : "粘贴你的 Fish API Key"}
                   value={keyInput} onChange={(e) => setKeyInput(e.target.value)} autoComplete="off" />
            <div className="row btn-row" style={{ marginTop: 12 }}>
              <button className="btn-secondary" onClick={() => {
                const k = keyInput.trim();
                if (!k) { setErr("请先粘贴 Key"); return; }
                localStorage.setItem("avs-fish-key", k); setApiKey(k); setKeyInput("");
                setOkMsg("Key 已保存到本机浏览器");
              }}>保存 Key</button>
              <button className="btn-secondary" disabled={busy} onClick={testKey}>测试连接</button>
              {apiKey && <button className="btn-secondary danger" onClick={() => {
                localStorage.removeItem("avs-fish-key"); setApiKey(""); setOkMsg("Key 已删除");
              }}>删除</button>}
            </div>
            <p className="small" style={{ marginTop: 10, lineHeight: 1.6 }}>
              没有 Key？到 <a href="https://fish.audio" target="_blank" rel="noreferrer">fish.audio</a> 注册后在 API 页面创建。
              Key 只存在你自己的浏览器里，生成时经本站服务端转发给 Fish，不保存、不记日志。
            </p>
          </div>
          <div className="card">
            <p className="label">主题</p>
            <div className="seg">
              <button className={theme === "light" ? "on" : ""} onClick={() => applyTheme("light")}>浅色</button>
              <button className={theme === "dark" ? "on" : ""} onClick={() => applyTheme("dark")}>深色</button>
            </div>
          </div>
          <div className="card">
            <p className="label">数据备份（不含 API Key）</p>
            <div className="row">
              <button className="btn-secondary" onClick={exportBackup}>导出备份</button>
              <button className="btn-secondary" onClick={() => backupRef.current?.click()}>导入备份</button>
            </div>
            <input ref={backupRef} type="file" accept="application/json" style={{ display: "none" }}
                   onChange={(e) => { if (e.target.files[0]) importBackup(e.target.files[0]); e.target.value = ""; }} />
          </div>
        </>
      )}

      <p className="footer-note">
        AI Voice Studio · MIT License<br />
        音色为 Fish Audio unlist 模型，生成消耗你自己账户的额度（s3-pro-free 免费）
      </p>

      <nav className="bottom-nav"><div className="inner">
        {[["create", "🎙", "Create"], ["voices", "🎧", "Voices"],
          ["library", "🗂", "Library"], ["settings", "⚙", "Settings"]].map(([id, ico, label]) => (
          <button key={id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>
            <span className="ico">{ico}</span>{label}
          </button>
        ))}
      </div></nav>
    </div>
  );
}
