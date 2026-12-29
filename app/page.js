"use client";
import { useEffect, useRef, useState } from "react";
import { BUILTIN_VOICES, MODELS } from "../lib/voices";
import Transcribe from "./transcribe";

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


/* ---------- 细线图标（统一 SVG，currentColor） ---------- */
const ICON_PATHS = {
  mic: <><rect x="9" y="2.5" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0" /><path d="M12 17.5V21" /></>,
  headphones: <><path d="M4 15v-2.5a8 8 0 0 1 16 0V15" /><rect x="3" y="14" width="4" height="7" rx="1.6" /><rect x="17" y="14" width="4" height="7" rx="1.6" /></>,
  folder: <path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h4l2 2.5h9A1.5 1.5 0 0 1 21 10v7.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5Z" />,
  sliders: <><path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="12" r="2" /><circle cx="17" cy="17" r="2" /></>,
  play: <path d="M8 5.5v13l11-6.5Z" fill="currentColor" stroke="none" />,
  pause: <><rect x="6.5" y="5" width="3.6" height="14" rx="1" fill="currentColor" stroke="none" /><rect x="13.9" y="5" width="3.6" height="14" rx="1" fill="currentColor" stroke="none" /></>,
  download: <><path d="M12 4v11M7.5 11 12 15.5 16.5 11" /><path d="M4.5 19.5h15" /></>,
  upload: <><path d="M12 15V4M7.5 8 12 3.5 16.5 8" /><path d="M4.5 19.5h15" /></>,
  share: <><path d="M12 15V4M7.5 8 12 3.5 16.5 8" /><path d="M5 13v6.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V13" /></>,
  trash: <><path d="M4.5 6.5h15M9.5 6V4.5A1.5 1.5 0 0 1 11 3h2a1.5 1.5 0 0 1 1.5 1.5V6" /><path d="M6.5 6.5l1 13A1.5 1.5 0 0 0 9 21h6a1.5 1.5 0 0 0 1.5-1.5l1-13" /></>,
  pencil: <path d="M16.8 4.2a2.1 2.1 0 0 1 3 3L8 19l-4 1 1-4Z" />,
  transcribe: <><path d="M6 3.5h8L19 8.5v12H6Z" /><path d="M13.5 3.5v5.5H19" /><path d="M9 13h6M9 16.5h6" /></>,
  sparkle: <path d="M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" />,
  paste: <><rect x="6" y="4.5" width="12" height="16.5" rx="2" /><path d="M9.5 4.5V3h5v1.5M9.5 11h5M9.5 15h5" /></>,
  wave: <path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4" />,
  chevron: <path d="M9 5l7 7-7 7" />,
  more: <><circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none" /></>,
  undo: <><path d="M8.5 6 4.5 10l4 4" /><path d="M4.5 10H15a5 5 0 0 1 0 10h-3" /></>,
  copy: <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>,
  heart: <path d="M12 20.5S3.5 15.5 3.5 9.3A4.6 4.6 0 0 1 12 6a4.6 4.6 0 0 1 8.5 3.3c0 6.2-8.5 11.2-8.5 11.2Z" fill="currentColor" stroke="none" />,
  star: <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9Z" fill="currentColor" stroke="none" />,
};
function Icon({ name, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
      style={{ flex: "none", verticalAlign: "-4px" }}>{ICON_PATHS[name]}</svg>
  );
}

/* ---------- 播放器 ---------- */
function Player({ blob, url, title, onExport, onShare, accent, onCopyText }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [prog, setProg] = useState(0);
  const [dur, setDur] = useState(0);
  const [peaks, setPeaks] = useState([]);
  const [src, setSrc] = useState(url || "");
  const [showMore, setShowMore] = useState(false);
  useEffect(() => {
    if (blob) { const u = URL.createObjectURL(blob); setSrc(u); peaksOf(blob).then(setPeaks);
      return () => URL.revokeObjectURL(u); }
  }, [blob]);
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  return (
    <div className={accent ? "player-accent" : ""}>
      <div className="row" style={{ gap: 12 }}>
        <button className="play-btn" aria-label="播放/暂停" onClick={() => {
          const a = audioRef.current; if (!a) return;
          playing ? a.pause() : a.play();
        }}>{playing ? <Icon name="pause" size={20} /> : <Icon name="play" size={20} />}</button>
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
      {(onExport || onShare) && (accent ? (
        <>
          <div className="player-actions">
            {onExport && <button className="player-act" onClick={onExport}><Icon name="download" size={19} />下载</button>}
            {onShare && <button className="player-act" onClick={onShare}><Icon name="share" size={19} />分享</button>}
            <button className="player-act" aria-expanded={showMore} onClick={() => setShowMore(!showMore)}><Icon name="more" size={19} />更多</button>
          </div>
          {showMore && (
            <div className="row" style={{ marginTop: 8 }}>
              {onCopyText && <button className="btn-secondary" onClick={onCopyText}><Icon name="copy" size={16} /> 复制文本</button>}
              <button className="btn-secondary" onClick={() => { const a = audioRef.current; if (a) { a.currentTime = 0; a.play(); } }}>从头播放</button>
            </div>
          )}
        </>
      ) : (
        <div className="row" style={{ marginTop: 10 }}>
          {onExport && <button className="btn-secondary" onClick={onExport}><Icon name="download" size={17} /> 导出</button>}
          {onShare && <button className="btn-secondary" onClick={onShare}><Icon name="share" size={17} /> 系统分享</button>}
        </div>
      ))}
    </div>
  );
}

const PROVIDERS = [["fish", "Fish Audio"], ["minimax", "MiniMax"], ["custom", "自定义"]];
const MINIMAX_MODELS = ["speech-02-hd", "speech-02-turbo", "speech-2.8-hd", "speech-2.8-turbo",
  "speech-2.6-hd", "speech-2.6-turbo", "speech-01-hd", "speech-01-turbo"];
const MINIMAX_VOICES = [
  ["female-tianmei", "甜美女声 female-tianmei"], ["female-shaonv", "少女音 female-shaonv"],
  ["female-yujie", "御姐音 female-yujie"], ["male-qn-qingse", "青涩男声 male-qn-qingse"],
  ["male-qn-jingying", "精英男声 male-qn-jingying"], ["presenter_female", "女主持 presenter_female"],
  ["presenter_male", "男主持 presenter_male"], ["audiobook_female_1", "有声书女声 audiobook_female_1"],
];
const MINIMAX_EMOTIONS = [["auto", "自动"], ["happy", "开心"], ["sad", "悲伤"], ["angry", "生气"],
  ["fearful", "害怕"], ["disgusted", "厌恶"], ["surprised", "惊讶"], ["calm", "平静"],
  ["fluent", "流畅"], ["whisper", "耳语"]];


const AVATAR_BG = ["#ffe0cc", "#d7f0df", "#d7e9f7", "#fdeec9", "#dff3ee", "#e8e4d8", "#ffd9c7", "#d9ecd2"];
const THEMES = [["light", "浅色极简"], ["dark", "深色专业"], ["warm", "暖灰编辑"],
  ["teal", "深海青"], ["gold", "黑金"], ["forest", "森林绿"]];
const THEME_ICONS = {
  light: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  dark: <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z" />,
  warm: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15Z" /><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" /></>,
  teal: <path d="M2 12c2.5-3 5-3 7.5 0S14.5 15 17 12s3.5-2.6 5-1M2 17c2.5-3 5-3 7.5 0S14.5 20 17 17s3.5-2.6 5-1" />,
  gold: <path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4L12 3ZM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" />,
  forest: <path d="M11 20A7 7 0 0 1 4 13c0-4 3-8 9-9 4-.7 7 0 7 0s-.3 4-1.5 8c-1.4 4.7-4.5 8-7.5 8ZM4 21c4-6 8-10 12-12" />,
};

/* ---------- 主应用 ---------- */
export default function Home() {
  const [tab, setTab] = useState("create");
  const [theme, setTheme] = useState("light");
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
  const [copiedRef, setCopiedRef] = useState("");
  const [provider, setProvider] = useState("fish");
  const [mmKey, setMmKey] = useState("");
  const [mmKeyInput, setMmKeyInput] = useState("");
  const [mmRegion, setMmRegion] = useState("cn");
  const [mmModel, setMmModel] = useState("speech-02-hd");
  const [mmVoice, setMmVoice] = useState("female-tianmei");
  const [mmVoiceCustom, setMmVoiceCustom] = useState("");
  const [mmVol, setMmVol] = useState(1);
  const [mmPitch, setMmPitch] = useState(0);
  const [mmEmotion, setMmEmotion] = useState("auto");
  const [customCfg, setCustomCfg] = useState({ baseUrl: "", apiKey: "", model: "", voice: "" });
  const [customInput, setCustomInput] = useState({ baseUrl: "", apiKey: "", model: "", voice: "" });
  const [undoText, setUndoText] = useState(null);
  const [heroSlug, setHeroSlug] = useState("batch3-2");
  const [voiceCat, setVoiceCat] = useState("全部");
  const [heroPlaying, setHeroPlaying] = useState(false);
  const heroAudioRef = useRef(null);
  const heroTrackRef = useRef(null);
  const heroScrollTimer = useRef(null);
  const heroDragRef = useRef({ x: 0, moved: false });
  const [listening, setListening] = useState(false);
  const recRef = useRef(null);
  const fileRef = useRef(null);
  const backupRef = useRef(null);

  useEffect(() => {
    if (!okMsg) return;
    const t = setTimeout(() => setOkMsg(""), 3500);
    return () => clearTimeout(t);
  }, [okMsg]);

  const allVoices = [...BUILTIN_VOICES, ...customVoices];
  const currentVoice = allVoices.find((v) => v.referenceId === voiceId) || BUILTIN_VOICES[0];
  const heroVoice = BUILTIN_VOICES.find((v) => v.slug === heroSlug) || BUILTIN_VOICES[0];
  const VOICE_CATS = ["全部", "少女", "御姐", "撒娇", "日常", "治愈", "搞笑", "哄睡", "解说"];
  const shownVoices = voiceCat === "全部" ? allVoices
    : allVoices.filter((v) => (v.cats || []).includes(voiceCat));
  const heroIndex = Math.max(0, BUILTIN_VOICES.findIndex((v) => v.slug === heroSlug));
  const goHero = (i, smooth = true) => {
    const n = BUILTIN_VOICES.length;
    const idx = ((i % n) + n) % n;
    const v = BUILTIN_VOICES[idx];
    if (v.slug !== heroSlug) { setHeroSlug(v.slug); setHeroPlaying(false); }
    const track = heroTrackRef.current;
    if (track) track.scrollTo({ left: idx * track.clientWidth, behavior: smooth ? "smooth" : "auto" });
  };
  const pickHero = (v) => {
    if (!v.slug) return;
    goHero(BUILTIN_VOICES.findIndex((x) => x.slug === v.slug));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const onHeroScroll = () => {
    const track = heroTrackRef.current; if (!track || !track.clientWidth) return;
    clearTimeout(heroScrollTimer.current);
    heroScrollTimer.current = setTimeout(() => {
      const idx = Math.min(BUILTIN_VOICES.length - 1,
        Math.max(0, Math.round(track.scrollLeft / track.clientWidth)));
      const v = BUILTIN_VOICES[idx];
      if (v && v.slug !== heroSlug) { setHeroSlug(v.slug); setHeroPlaying(false); }
    }, 110);
  };
  useEffect(() => {
    if (tab !== "voices") return;
    const raf = requestAnimationFrame(() => {
      const track = heroTrackRef.current;
      if (track) track.scrollTo({ left: heroIndex * track.clientWidth, behavior: "auto" });
    });
    return () => cancelAnimationFrame(raf);
    // 只在切到音色页时定位轮播，滑动本身由 onHeroScroll 同步
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);
  const toggleHeroPlay = () => {
    const a = heroAudioRef.current; if (!a) return;
    heroPlaying ? a.pause() : a.play();
  };

  useEffect(() => {
    const t = THEMES.some(([id]) => id === localStorage.getItem("avs-theme")) ? localStorage.getItem("avs-theme") : "light";
    setTheme(t); document.documentElement.dataset.theme = t;
    setApiKey(localStorage.getItem("avs-fish-key") || "");
    setProvider(localStorage.getItem("avs-provider") || "fish");
    setMmKey(localStorage.getItem("avs-minimax-key") || "");
    setMmRegion(localStorage.getItem("avs-minimax-region") || "cn");
    try {
      const cfg = JSON.parse(localStorage.getItem("avs-custom-cfg") || "{}");
      const merged = { baseUrl: "", apiKey: "", model: "", voice: "", ...cfg };
      setCustomCfg(merged); setCustomInput(merged);
    } catch {}
    try { setCustomVoices(JSON.parse(localStorage.getItem("avs-custom-voices") || "[]")); } catch {}
    idbAll().then(setAssets).catch(() => {});
  }, []);

  const applyTheme = (t) => {
    setTheme(t); document.documentElement.dataset.theme = t;
    localStorage.setItem("avs-theme", t);
  };
  const cycleTheme = () => {
    const i = THEMES.findIndex(([id]) => id === theme);
    applyTheme(THEMES[(i + 1) % THEMES.length][0]);
  };
  const saveCustom = (list) => {
    setCustomVoices(list);
    localStorage.setItem("avs-custom-voices", JSON.stringify(list));
  };
  const refreshAssets = () => idbAll().then(setAssets).catch(() => {});
  async function saveTranscriptToLibrary({ name, blob, text, segments }) {
    const all = await idbAll();
    if (all.some((a) => a.kind === "转写" && a.text === text && a.blob && a.blob.size === blob.size)) return false;
    await idbPut({ id: Date.now(), name, blob, kind: "转写", createdAt: Date.now(),
                   note: "语音转文字", text, segments });
    refreshAssets(); return true;
  }
  const copyRef = async (id) => {
    try { await navigator.clipboard.writeText(id); }
    catch {
      const ta = document.createElement("textarea");
      ta.value = id; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch {}
      ta.remove();
    }
    setCopiedRef(id);
    setTimeout(() => setCopiedRef((c) => (c === id ? "" : c)), 1600);
  };


  /* 本地规则润色：不调用任何大模型，只做标点/空格/停顿整理 */
  function polishLocal(raw) {
    let t = raw.replace(/\u3000/g, " ").replace(/\r\n?/g, "\n");
    t = t.split("\n").map((l) => l.trim().replace(/[ \t]+/g, " ")).join("\n");
    t = t.replace(/\n{3,}/g, "\n\n");
    const CJK = "[\u3400-\u9fff]";
    t = t.replace(new RegExp(`(${CJK})\\s*,\\s*`, "g"), "$1，")
         .replace(new RegExp(`(${CJK})\\s*\\.\\s*`, "g"), "$1。")
         .replace(new RegExp(`(${CJK})\\s*;\\s*`, "g"), "$1；")
         .replace(new RegExp(`(${CJK})\\s*:\\s*`, "g"), "$1：")
         .replace(new RegExp(`(${CJK})\\s*\\?\\s*`, "g"), "$1？")
         .replace(new RegExp(`(${CJK})\\s*!\\s*`, "g"), "$1！");
    t = t.replace(/\s+([，。；：？！、])/g, "$1").replace(/([，。；：？！、])\s+/g, "$1");
    t = t.replace(/([，。；：？！])\1+/g, "$1").replace(/([？！])。/g, "$1");
    t = t.replace(new RegExp(`(${CJK}) +(${CJK})`, "g"), "$1$2");
    /* 口语停顿：句首连接词后、长句中转折词前补逗号 */
    t = t.replace(/(^|[。！？\n])(然后|但是|不过|所以|其实|就是说)(?=[^，。！？；：、\n]{4,})/g, "$1$2，");
    t = t.replace(/([^，。！？；：、\n]{8,}?)(但是|不过|所以|因为|如果|然后)(?=[^，。！？；：、\n]{4,})/g, "$1，$2");
    t = t.trim();
    if (t && !/[。！？….]$/.test(t)) t += /[\u3400-\u9fff]$/.test(t) ? "。" : ".";
    return t;
  }
  function doPolish() {
    setErr(""); setOkMsg("");
    if (!text.trim()) { setErr("先输入文本，再点 AI 润色。"); return; }
    const out = polishLocal(text);
    if (out === text) { setOkMsg("文本已经很整齐了，本地润色没有改动。"); return; }
    setUndoText(text); setText(out);
    setOkMsg("已本地润色（规则整理标点与停顿，未调用大模型），不满意可点「撤销」。");
  }
  async function doPaste() {
    setErr(""); setOkMsg("");
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip) { setErr("剪贴板是空的，先复制一段文字再点粘贴。"); return; }
      setUndoText(text);
      setText(text.trim() ? text.replace(/\s+$/, "") + "\n" + clip : clip);
      setOkMsg("已粘贴剪贴板内容，可点「撤销」恢复。");
    } catch { setErr("浏览器不让读剪贴板，请长按文本框手动粘贴。"); }
  }
  function doClear() {
    if (!text) return;
    setUndoText(text); setText(""); setOkMsg("已清空，可点「撤销」恢复。");
  }
  function doVoiceInput() {
    setErr(""); setOkMsg("");
    if (listening) { recRef.current?.stop(); return; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setErr("这个浏览器不支持语音输入，换 Safari 或 Chrome 再试，或直接打字。"); return; }
    const rec = new SR();
    rec.lang = "zh-CN"; rec.interimResults = false; rec.continuous = false;
    rec.onresult = (e) => {
      const said = Array.from(e.results).map((r) => r[0].transcript).join("");
      if (said) setText((prev) => (prev.trim() ? prev.replace(/\s+$/, "") + said : said));
    };
    rec.onerror = (e) => {
      setListening(false);
      if (e.error !== "aborted") setErr("语音输入没成功（" + e.error + "），检查麦克风权限后再试。");
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    try { rec.start(); setListening(true); setOkMsg("正在听你说话，说完自动填入文本框。"); }
    catch { setErr("语音输入启动失败，稍后再试。"); }
  }

  const switchProvider = (id) => { setProvider(id); localStorage.setItem("avs-provider", id); };
  const saveCustomCfg = (cfg) => {
    setCustomCfg(cfg); setCustomInput(cfg);
    localStorage.setItem("avs-custom-cfg", JSON.stringify(cfg));
  };
  const providerKeyReady = provider === "fish" ? !!apiKey
    : provider === "minimax" ? !!mmKey : !!customCfg.baseUrl;

  async function generate() {
    setErr(""); setOkMsg("");
    if (!text.trim()) { setErr("先输入要生成的文本。"); return; }
    let url, headers, payload, voiceName, modelName;
    if (provider === "minimax") {
      if (!mmKey) { setErr("还没有填写 MiniMax API Key。点下方「设置」填入你自己的 Key 后再生成。"); setTab("settings"); return; }
      const vid = mmVoiceCustom.trim() || mmVoice;
      url = "/api/tts-minimax";
      headers = { "Content-Type": "application/json", "x-minimax-key": mmKey };
      payload = { text, voiceId: vid, model: mmModel, speed, vol: mmVol, pitch: mmPitch,
                  emotion: mmEmotion, format, region: mmRegion };
      voiceName = vid; modelName = mmModel;
    } else if (provider === "custom") {
      if (!customCfg.baseUrl || !customCfg.model || !customCfg.voice) {
        setErr("自定义接口还没配置完整。点下方「设置」填 Base URL、Model 和 Voice。"); setTab("settings"); return;
      }
      url = "/api/tts-custom";
      headers = { "Content-Type": "application/json", "x-custom-key": customCfg.apiKey || "" };
      payload = { text, baseUrl: customCfg.baseUrl, model: customCfg.model,
                  voice: customCfg.voice, format, speed };
      voiceName = customCfg.voice; modelName = customCfg.model;
    } else {
      if (!apiKey) { setErr("还没有填写 Fish API Key。点下方「设置」填入你自己的 Key 后再生成。"); setTab("settings"); return; }
      url = "/api/tts";
      headers = { "Content-Type": "application/json", "x-fish-key": apiKey };
      payload = { text, referenceId: voiceId, model, format, speed };
      voiceName = currentVoice.name; modelName = model;
    }
    setBusy(true);
    try {
      const r = await fetch(url, { method: "POST", headers, body: JSON.stringify(payload) });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j.error || `生成失败（${r.status}）`);
      }
      const blob = await r.blob();
      const v = {
        id: Date.now(), blob, text, voiceName, model: modelName, format,
        name: `${voiceName}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "")}.${format}`,
      };
      setVersions((prev) => [v, ...prev]);
      await idbPut({ id: v.id, name: v.name, blob, kind: "AI 生成", createdAt: v.id,
                     note: `${voiceName} · ${modelName}` });
      refreshAssets();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }

  async function testProvider(which) {
    setErr(""); setOkMsg("");
    let headers, payload = {};
    if (which === "minimax") {
      const key = mmKeyInput.trim() || mmKey;
      if (!key) { setErr("请先填写 MiniMax API Key。"); return; }
      headers = { "x-provider": "minimax", "x-minimax-key": key, "Content-Type": "application/json" };
      payload = { region: mmRegion };
    } else if (which === "custom") {
      if (!customInput.baseUrl.trim()) { setErr("请先填写自定义接口 Base URL。"); return; }
      headers = { "x-provider": "custom", "x-custom-key": customInput.apiKey.trim(),
                  "Content-Type": "application/json" };
      payload = { baseUrl: customInput.baseUrl.trim() };
    } else {
      const key = keyInput.trim() || apiKey;
      if (!key) { setErr("请先填写 Fish API Key。"); return; }
      headers = { "x-provider": "fish", "x-fish-key": key, "Content-Type": "application/json" };
    }
    setBusy(true);
    try {
      const r = await fetch("/api/test", { method: "POST", headers, body: JSON.stringify(payload) });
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
    const data = { app: "ai-voice-studio", version: 2, theme, customVoices, provider, mmRegion,
      customCfg: { ...customCfg, apiKey: "" } };
    downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
                 "ai-voice-studio-backup.json");
  }
  async function importBackup(file) {
    try {
      const data = JSON.parse(await file.text());
      if (Array.isArray(data.customVoices)) saveCustom(data.customVoices);
      if (data.theme) applyTheme(data.theme);
      if (data.provider) switchProvider(data.provider);
      if (data.mmRegion) { setMmRegion(data.mmRegion); localStorage.setItem("avs-minimax-region", data.mmRegion); }
      if (data.customCfg) saveCustomCfg({ ...customCfg, ...data.customCfg, apiKey: customCfg.apiKey });
      setOkMsg("备份已恢复（不含 API Key）");
    } catch { setErr("备份文件格式不正确"); }
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-main">
          <h1>AI Voice Studio</h1>
        </div>
        <div className="topbar-actions">
          <a className="github-btn" href="https://github.com/iiiiiiiiiiiiiKK/ai-voice-studio"
             target="_blank" rel="noopener noreferrer" aria-label="GitHub 仓库" title="GitHub 仓库">
            <svg viewBox="0 0 16 16" width="22" height="22" fill="currentColor" aria-hidden="true">
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
            </svg>
          </a>
          <span className="topbar-divider" aria-hidden="true" />
          <a className="github-btn" href="https://x.com/0xkillcoin"
             target="_blank" rel="noopener noreferrer" aria-label="𝕏 @oAdam新新" title="𝕏 @oAdam新新">
            <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.451-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117l11.966 15.644Z" />
            </svg>
          </a>
          <span className="topbar-divider" aria-hidden="true" />
          <button className="github-btn" onClick={cycleTheme}
             aria-label={"主题：" + (THEMES.find(([id]) => id === theme) || THEMES[0])[1] + "，点击切换"}
             title={"主题：" + (THEMES.find(([id]) => id === theme) || THEMES[0])[1]}>
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor"
                 strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {THEME_ICONS[theme] || THEME_ICONS.light}
            </svg>
          </button>
        </div>
      </header>
      <p className="sub">AI 配音工作台 · 内置 {BUILTIN_VOICES.length} 个克隆音色 · 填自己的 Key 即可生成</p>
      {err && <div className="err">{err}</div>}
      {okMsg && <div className="ok">{okMsg}</div>}

      {tab === "create" && (
        <>
          <div className="card create-card">
            <div className="seg seg-provider">
              {PROVIDERS.map(([id, label]) => (
                <button key={id} className={provider === id ? "on" : ""}
                        onClick={() => switchProvider(id)}>{label}</button>
              ))}
            </div>

            <div className="section-head">
              <span className="section-title"><span className="spark">✦</span> 文本内容</span>
              <span className="head-actions">
                {undoText !== null && (
                  <button className="mini-btn" onClick={() => { setText(undoText); setUndoText(null); setOkMsg("已撤销，恢复到之前的内容。"); }}>
                    <Icon name="undo" size={15} /> 撤销
                  </button>
                )}
                <button className="polish-btn" onClick={doPolish} title="本地规则润色：整理标点、空格与停顿，不调用大模型">
                  <Icon name="sparkle" size={16} /> AI 润色
                </button>
              </span>
            </div>
            <div className="text-box">
              <textarea value={text}
                onChange={(e) => { setText(e.target.value); setUndoText(null); }}
                placeholder="输入要生成的文本，例如：你好呀，今天也要开心哦。" />
              <div className="text-toolbar">
                <span className="char-count">{text.length} 字</span>
                <span className="toolbar-icons">
                  <button className="tool-btn" title="粘贴剪贴板" aria-label="粘贴剪贴板" onClick={doPaste}><Icon name="paste" size={20} /></button>
                  <button className="tool-btn" title="清空文本" aria-label="清空文本" onClick={doClear}><Icon name="trash" size={20} /></button>
                  <button className={"tool-btn" + (listening ? " listening" : "")}
                          title={listening ? "停止语音输入" : "语音输入"} aria-label="语音输入" onClick={doVoiceInput}>
                    <Icon name="mic" size={20} />
                  </button>
                </span>
              </div>
            </div>
            <p className="small polish-hint">AI 润色为本地规则处理，不调用大模型、不上传文本。</p>

            <div className="section-head">
              <span className="section-title">选择音色</span>
              <button className="manage-btn" onClick={() => setTab("voices")}>管理 <Icon name="chevron" size={15} /></button>
            </div>
            {provider === "fish" && (
              <div className="voice-scroll">
                {allVoices.map((v, i) => (
                  <button key={v.referenceId}
                          className={"voice-pick" + (v.referenceId === voiceId ? " on" : "")}
                          onClick={() => setVoiceId(v.referenceId)}>
                    {v.slug
                      ? <img className="pick-avatar" src={`/voices/avatars/${v.slug}-v2.jpg`} alt={v.name} loading="lazy" />
                      : <span className="pick-avatar" style={{ background: AVATAR_BG[i % AVATAR_BG.length] }}>{v.name.slice(0, 1)}</span>}
                    <span className="pick-name">{v.name}</span>
                    <span className="pick-wave" aria-hidden="true">
                      {[7, 13, 18, 10, 15].map((h, j) => (
                        <i key={j} style={{ height: ((h + i * 3 + j * 2) % 14) + 6 }} />
                      ))}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {provider === "minimax" && (<>
              <select value={mmVoice} onChange={(e) => setMmVoice(e.target.value)}>
                {MINIMAX_VOICES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
              <div style={{ height: 10 }} />
              <input type="text" placeholder="或手填自己的 Voice ID（克隆音色等，填了优先）"
                     value={mmVoiceCustom} onChange={(e) => setMmVoiceCustom(e.target.value)} />
            </>)}
            {provider === "custom" && (
              <p className="small" style={{ lineHeight: 1.6, margin: 0 }}>
                {customCfg.baseUrl
                  ? <>当前：{customCfg.baseUrl} · Model {customCfg.model || "未填"} · Voice {customCfg.voice || "未填"}</>
                  : "还没配置。点下方「设置」填 Base URL、API Key、Model 和 Voice。"}
              </p>
            )}

            <button className="btn-generate" disabled={busy} onClick={generate}>
              {busy ? "生成中…" : providerKeyReady ? <><Icon name="wave" size={21} /> 生成语音</>
                : provider === "minimax" ? "先填 MiniMax Key 再生成"
                : provider === "custom" ? "先配置自定义接口再生成" : "先填 Fish Key 再生成"}
            </button>
            {provider === "fish" && !apiKey && (
              <p className="small" style={{ marginTop: 10, lineHeight: 1.6 }}>
                还没有 Fish Key？到 <a href="https://fish.audio" target="_blank" rel="noreferrer">fish.audio</a> 注册，
                在 API 页面创建 Key，然后填到「设置」。免费模型 s3-pro-free 不扣费。
              </p>
            )}
            {provider === "minimax" && !mmKey && (
              <p className="small" style={{ marginTop: 10, lineHeight: 1.6 }}>
                还没有 MiniMax Key？到 <a href="https://platform.minimaxi.com" target="_blank" rel="noreferrer">platform.minimaxi.com</a>（国内）
                或 <a href="https://platform.minimax.io" target="_blank" rel="noreferrer">platform.minimax.io</a>（国际）注册创建，
                然后填到「设置」，并选对区域。
              </p>
            )}

            <details className="params">
              <summary>参数设置<span className="params-sub">
                {provider === "fish" ? model : provider === "minimax" ? mmModel : "自定义"} · 语速 {speed.toFixed(2)}× · {format.toUpperCase()}
              </span></summary>
              <div className="params-body">
                {provider === "fish" && (<>
                  <p className="label">模型</p>
                  <select value={model} onChange={(e) => setModel(e.target.value)}>
                    {MODELS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                  </select>
                </>)}
                {provider === "minimax" && (<>
                  <p className="label">模型</p>
                  <select value={mmModel} onChange={(e) => setMmModel(e.target.value)}>
                    {MINIMAX_MODELS.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                  <div className="row row-stack" style={{ marginTop: 14 }}>
                    <div>
                      <p className="label">情绪</p>
                      <select value={mmEmotion} onChange={(e) => setMmEmotion(e.target.value)}>
                        {MINIMAX_EMOTIONS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                      </select>
                    </div>
                    <div>
                      <p className="label">音调 {mmPitch > 0 ? `+${mmPitch}` : mmPitch}</p>
                      <input type="range" min="-12" max="12" step="1" value={mmPitch}
                             onChange={(e) => setMmPitch(Number(e.target.value))} />
                    </div>
                  </div>
                  <p className="label" style={{ marginTop: 12 }}>音量 {mmVol.toFixed(1)}</p>
                  <input type="range" min="0.1" max="10" step="0.1" value={mmVol}
                         onChange={(e) => setMmVol(Number(e.target.value))} />
                </>)}
                {provider === "custom" && (
                  <p className="small" style={{ lineHeight: 1.6 }}>
                    模型与音色在「设置」的自定义接口里配置，这里可调语速和格式。
                  </p>
                )}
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
              </div>
            </details>
          </div>
          {versions.length > 0 && (
            <div className="card">
              <p className="label">生成版本（{versions.length}）</p>
              {versions.map((v, i) => (
                <div className="version" key={v.id}>
                  <div className="small" style={{ marginBottom: 8 }}>
                    V{versions.length - i} · {v.voiceName} · {v.model} · {v.text.slice(0, 24)}
                  </div>
                  <Player blob={v.blob} accent
                    onExport={() => downloadBlob(v.blob, v.name)}
                    onShare={() => shareBlob(v.blob, v.name)}
                    onCopyText={async () => {
                      try { await navigator.clipboard.writeText(v.text); setOkMsg("文本已复制"); }
                      catch { setErr("复制失败，请长按文本手动复制。"); }
                    }} />
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === "voices" && (
        <>
          <div className="hero-card">
            <div className="hero-media">
              <div className="hero-track" ref={heroTrackRef} onScroll={onHeroScroll}
                   onPointerDown={(e) => { heroDragRef.current = { x: e.clientX, moved: false }; }}
                   onPointerMove={(e) => {
                     if (Math.abs(e.clientX - heroDragRef.current.x) > 8) heroDragRef.current.moved = true;
                   }}
                   onClickCapture={(e) => {
                     if (heroDragRef.current.moved) { e.preventDefault(); e.stopPropagation(); }
                     heroDragRef.current.moved = false;
                   }}>
                {BUILTIN_VOICES.map((v, i) => (
                  <button key={v.slug} type="button" className="hero-slide"
                          aria-label={`试听${v.name}（左右滑动可切换音色）`}
                          onClick={toggleHeroPlay}>
                    <img className="hero-img" src={`/voices/heroes/${v.slug}-v3.jpg`} alt={v.name}
                         width="1280" height="720" style={{ objectPosition: v.focal || "center" }}
                         loading={i === heroIndex ? "eager" : "lazy"} decoding="async" draggable="false" />
                    <span className={`hero-play-badge ${heroPlaying && i === heroIndex ? "on" : ""}`}>
                      <Icon name={heroPlaying && i === heroIndex ? "pause" : "play"} size={22} />
                    </span>
                  </button>
                ))}
              </div>
              <span className="hero-count">{heroIndex + 1} / {BUILTIN_VOICES.length}</span>
              {heroPlaying && <span className="hero-playing-tag">试听中</span>}
              <span className="hero-dots" aria-hidden="true">
                {BUILTIN_VOICES.map((v, i) => (
                  <i key={v.slug} className={i === heroIndex ? "on" : ""} />
                ))}
              </span>
            </div>
            <div className="hero-body">
              <div className="hero-name">{heroVoice.name}</div>
              <p className="hero-intro">{heroVoice.intro}</p>
              <div className="hero-tags">
                {(heroVoice.cats || []).map((c) => (
                  <button key={c} type="button" className="hero-tag"
                          onClick={() => setVoiceCat(c)}>{c}</button>
                ))}
                {heroVoice.tags.split(" · ")
                  .filter((t) => !(heroVoice.cats || []).includes(t))
                  .map((t) => (
                    <span key={t} className="hero-tag soft">{t}</span>
                  ))}
              </div>
              <div className="hero-stats">
                {[["heart", "甜度", heroVoice.stats[0]], ["wave", "适配度", heroVoice.stats[1]],
                  ["star", "治愈感", heroVoice.stats[2]]].map(([ico, label, val]) => (
                  <div key={label} className="hero-stat">
                    <span className="hero-stat-ico"><Icon name={ico} size={17} /></span>
                    <span className="hero-stat-label">{label}</span>
                    <span className="hero-stat-val">{val}</span>
                    <span className="hero-stat-bar"><i style={{ width: `${val}%` }} /></span>
                  </div>
                ))}
              </div>
              <div className="row">
                <button className="btn-generate hero-listen" onClick={toggleHeroPlay}>
                  <Icon name={heroPlaying ? "pause" : "play"} size={19} />
                  {heroPlaying ? "暂停试听" : "试听这个音色"}
                </button>
                <button className="btn-secondary hero-use" onClick={() => {
                  switchProvider("fish"); setVoiceId(heroVoice.referenceId); setTab("create");
                }}>使用</button>
              </div>
              <audio ref={heroAudioRef} key={heroVoice.slug} src={`/voices/${heroVoice.slug}.mp3`}
                     preload="metadata" onPlay={() => setHeroPlaying(true)}
                     onPause={() => setHeroPlaying(false)} onEnded={() => setHeroPlaying(false)} />
            </div>
          </div>
          <div className="chips cat-chips" role="tablist" aria-label="音色分类">
            {VOICE_CATS.map((c) => (
              <button key={c} type="button" role="tab" aria-selected={voiceCat === c}
                      className={`chip cat-chip ${voiceCat === c ? "on" : ""}`}
                      onClick={() => setVoiceCat(c)}>{c}</button>
            ))}
          </div>
          {shownVoices.length === 0 && <p className="small" style={{ padding: "8px 2px" }}>这个分类下还没有音色。</p>}
          <div className="voice-grid">
            {shownVoices.map((v) => (
              <div key={v.referenceId} onClick={() => pickHero(v)}
                   className={`voice-card ${v.referenceId === voiceId ? "sel" : ""} ${v.slug === heroSlug ? "hero-on" : ""}`}>
                <div className="voice-head">
                  {v.slug
                    ? <img className="avatar avatar-img" src={`/voices/avatars/${v.slug}-v2.jpg`} alt={v.name} loading="lazy" />
                    : <div className="avatar">{v.name.slice(0, 1)}</div>}
                  <div className="voice-head-text">
                    <div className="voice-name">{v.name}</div>
                    <div className="voice-tags">{v.tags || "自定义音色"}</div>
                  </div>
                  <span className={`badge ${v.slug ? "" : "mine"}`}>{v.slug ? "内置音色" : "我的音色 · Fish"}</span>
                </div>
                <button type="button" title="点按复制 reference_id"
                        className={`voice-ref ${copiedRef === v.referenceId ? "copied" : ""}`}
                        onClick={(e) => { e.stopPropagation(); copyRef(v.referenceId); }}>
                  {copiedRef === v.referenceId ? "已复制：" : "reference_id："}{v.referenceId}
                </button>
                {v.slug && <div onClick={(e) => e.stopPropagation()}><Player url={`/voices/${v.slug}.mp3`} /></div>}
                <div className="row" style={{ marginTop: 10 }}>
                  <button className="btn-secondary" onClick={(e) => { e.stopPropagation(); switchProvider("fish"); setVoiceId(v.referenceId); setTab("create"); }}>
                    使用
                  </button>
                  {!v.slug && (
                    <button className="btn-secondary danger" onClick={(e) => { e.stopPropagation();
                      saveCustom(customVoices.filter((c) => c.referenceId !== v.referenceId)); }}>删除</button>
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
              添加后只保存在本机浏览器，和内置音色一起出现在列表与「创作」里。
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

      <div style={{ display: tab === "transcribe" ? "block" : "none" }}>
        <Transcribe Player={Player} Icon={Icon} downloadBlob={downloadBlob} onSaveToLibrary={saveTranscriptToLibrary} />
      </div>

      {tab === "library" && (
        <>
          <div className="card">
            <p className="label">素材库（保存在本机浏览器）</p>
            <button className="btn-primary" onClick={() => fileRef.current?.click()}>
              <Icon name="upload" size={17} /> 导入音频 / 视频提取声音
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
                }}><Icon name="pencil" size={18} /></button>
                <button className="icon-btn danger" title="删除" onClick={async () => {
                  if (confirm(`删除「${a.name}」？`)) { await idbDel(a.id); refreshAssets(); }
                }}><Icon name="trash" size={18} /></button>
              </div>
              <div style={{ height: 10 }} />
              <Player blob={a.blob}
                onExport={() => downloadBlob(a.blob, a.name)}
                onShare={() => shareBlob(a.blob, a.name)} />
              {a.text && (
                <details className="lib-text">
                  <summary>转写文本（{a.text.length} 字）</summary>
                  {(a.segments && a.segments.length ? a.segments : [{ start: 0, text: a.text }]).map((s, i) => (
                    <p key={i}><span className="tr-time">{String(Math.floor(s.start / 60)).padStart(2, "0")}:{String(Math.floor(s.start % 60)).padStart(2, "0")}</span> {s.text}</p>
                  ))}
                  <div className="row" style={{ marginTop: 8 }}>
                    <button className="btn-secondary" onClick={() => downloadBlob(
                      new Blob([a.text], { type: "text/plain;charset=utf-8" }),
                      a.name.replace(/\.[^.]+$/, "") + ".txt")}>下载文本 TXT</button>
                  </div>
                </details>
              )}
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
              <button className="btn-secondary" disabled={busy} onClick={() => testProvider("fish")}>测试连接</button>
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
            <p className="label">MiniMax API Key（只存本机浏览器）</p>
            <div className="seg" style={{ marginBottom: 12 }}>
              <button className={mmRegion === "cn" ? "on" : ""} onClick={() => {
                setMmRegion("cn"); localStorage.setItem("avs-minimax-region", "cn");
              }}>国内版</button>
              <button className={mmRegion === "global" ? "on" : ""} onClick={() => {
                setMmRegion("global"); localStorage.setItem("avs-minimax-region", "global");
              }}>国际版</button>
            </div>
            <input type="password" placeholder={mmKey ? `已保存（尾号 ${mmKey.slice(-4)}），输入可更换` : "粘贴你的 MiniMax API Key"}
                   value={mmKeyInput} onChange={(e) => setMmKeyInput(e.target.value)} autoComplete="off" />
            <div className="row btn-row" style={{ marginTop: 12 }}>
              <button className="btn-secondary" onClick={() => {
                const k = mmKeyInput.trim();
                if (!k) { setErr("请先粘贴 Key"); return; }
                localStorage.setItem("avs-minimax-key", k); setMmKey(k); setMmKeyInput("");
                setOkMsg("MiniMax Key 已保存到本机浏览器");
              }}>保存 Key</button>
              <button className="btn-secondary" disabled={busy} onClick={() => testProvider("minimax")}>测试连接</button>
              {mmKey && <button className="btn-secondary danger" onClick={() => {
                localStorage.removeItem("avs-minimax-key"); setMmKey(""); setOkMsg("MiniMax Key 已删除");
              }}>删除</button>}
            </div>
            <p className="small" style={{ marginTop: 10, lineHeight: 1.6 }}>
              没有 Key？国内到 <a href="https://platform.minimaxi.com" target="_blank" rel="noreferrer">platform.minimaxi.com</a>，
              国际到 <a href="https://platform.minimax.io" target="_blank" rel="noreferrer">platform.minimax.io</a> 注册创建，
              区域要和 Key 来源一致。Key 只存在你自己的浏览器里，生成时经本站服务端转发，不保存、不记日志。
            </p>
          </div>
          <div className="card">
            <p className="label">自定义接口（OpenAI 兼容，只存本机浏览器）</p>
            <input type="text" placeholder="Base URL，如 https://api.openai.com/v1"
                   value={customInput.baseUrl} autoComplete="off"
                   onChange={(e) => setCustomInput({ ...customInput, baseUrl: e.target.value })} />
            <div style={{ height: 10 }} />
            <input type="password" placeholder={customCfg.apiKey ? `API Key 已保存（尾号 ${customCfg.apiKey.slice(-4)}），输入可更换` : "API Key"}
                   value={customInput.apiKey} autoComplete="off"
                   onChange={(e) => setCustomInput({ ...customInput, apiKey: e.target.value })} />
            <div style={{ height: 10 }} />
            <div className="row row-stack">
              <input type="text" placeholder="Model，如 tts-1" value={customInput.model} autoComplete="off"
                     onChange={(e) => setCustomInput({ ...customInput, model: e.target.value })} />
              <input type="text" placeholder="Voice，如 alloy" value={customInput.voice} autoComplete="off"
                     onChange={(e) => setCustomInput({ ...customInput, voice: e.target.value })} />
            </div>
            <div className="row btn-row" style={{ marginTop: 12 }}>
              <button className="btn-secondary" onClick={() => {
                const cfg = { baseUrl: customInput.baseUrl.trim(), apiKey: customInput.apiKey.trim(),
                              model: customInput.model.trim(), voice: customInput.voice.trim() };
                if (!cfg.baseUrl || !cfg.model || !cfg.voice) { setErr("Base URL、Model、Voice 都要填"); return; }
                saveCustomCfg(cfg); setOkMsg("自定义接口已保存到本机浏览器");
              }}>保存配置</button>
              <button className="btn-secondary" disabled={busy} onClick={() => testProvider("custom")}>测试连接</button>
              {customCfg.baseUrl && <button className="btn-secondary danger" onClick={() => {
                saveCustomCfg({ baseUrl: "", apiKey: "", model: "", voice: "" });
                setOkMsg("自定义接口配置已删除");
              }}>删除</button>}
            </div>
            <p className="small" style={{ marginTop: 10, lineHeight: 1.6 }}>
              适用于 OpenAI 及兼容 /audio/speech 的服务。只允许 https 公网地址；
              配置只存在你自己的浏览器里，生成时经本站服务端转发，不保存、不记日志。
            </p>
          </div>
          <div className="card">
            <p className="label">主题</p>
            <div className="chips" style={{ flexWrap: "wrap", overflowX: "visible" }}>
              {THEMES.map(([id, label]) => (
                <button key={id} className={"chip" + (theme === id ? " on" : "")}
                        style={{ height: 44 }} onClick={() => applyTheme(id)}>{label}</button>
              ))}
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
        AI Voice Studio · GPL-3.0 License ·{" "}
        <a className="footer-author" href="https://x.com/0xkillcoin" target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.451-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117l11.966 15.644Z" />
          </svg>
          @oAdam新新
        </a><br />
        内置音色为 Fish Audio unlist 模型；注意付费模型均会消耗额度。<br />
        转写引擎 TinyASR（GPL-3.0-or-later） 模型：<a href="https://huggingface.co/TelegramMessenger/TinyASR" target="_blank" rel="noreferrer">HuggingFace</a>
      </p>

      <nav className="bottom-nav"><div className="inner">
        {[["create", "mic", "创作"], ["voices", "headphones", "音色"],
          ["transcribe", "transcribe", "转写"], ["library", "folder", "素材"],
          ["settings", "sliders", "设置"]].map(([id, ico, label]) => (
          <button key={id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>
            <span className="ico"><Icon name={ico} size={23} /></span>{label}
          </button>
        ))}
      </div></nav>
    </div>
  );
}
