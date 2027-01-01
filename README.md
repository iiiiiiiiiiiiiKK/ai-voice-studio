# AI Voice Studio — 开源 AI 配音工作台

内置 33 个 Fish Audio 克隆音色，支持 Fish Audio / MiniMax / 自定义 OpenAI 兼容接口三家，填入你自己的 API Key 即可生成语音、试听、导出；另有 TinyASR 本地语音转文字，浏览器里识别、不上传、不用 Key。无需注册本站账号，Key 只存在你自己的浏览器里。作者 [@oAdam新新](https://x.com/0xkillcoin)。

## 在线使用

在线网址：https://voice.321.market

打开网址 → Settings 填入对应服务商 API Key → Create 选服务商和音色、输入文本 → 生成。

还没有 Fish Key？到 [fish.audio](https://fish.audio) 注册，在 API 页面创建 Key。免费模型 `s3-pro-free` 不扣费。

## 功能

- **Create**：三家服务商切换（Fish Audio / MiniMax / 自定义）
  - Fish Audio：33 个内置音色 + 自定义 reference_id、模型选择（s3-pro-free 免费 / s2.1-pro 等付费）、语速
  - MiniMax：国内/国际区域、speech-02-hd 等模型、常用音色预设 + 手填 Voice ID、语速/音量/音调/情绪
  - 自定义：OpenAI 兼容接口（Base URL + API Key + Model + Voice），只允许 https 公网地址
  - 通用：MP3/WAV 格式、多版本保留、波形试听、导出与系统分享
- **Transcribe**：语音转文字。上传音频/视频（MP3/WAV/M4A/MP4/MOV）或浏览器录音，TinyASR WASM 在本机识别，简繁中文可选，结果带时间戳分段，可复制全文、导出 SRT 字幕 / TXT。模型约 38MB 首次下载后缓存，之后离线可用
- **Voices**：内置音色卡（Fish 专属）、试听、点「使用」加载到 Create、添加自己的 Fish reference_id（存浏览器本地）
- **Library**：生成与导入的音频存 IndexedDB，试听/导出/重命名/删除；导入本地音频，或从 MP4/MOV 视频提取声音（浏览器本地解码转 WAV PCM16，不上传）
- **Settings**：三家配置分开管理（localStorage）、各自连接测试、深浅主题、备份导出/导入（不含 Key）
- iPhone 优先的 iOS 风格界面，深浅两套主题

## 内置音色

均为 Fish Audio unlist 模型，知道 reference_id 即可用自己的 Key 调用：

| 音色 | reference_id | 风格 |
|---|---|---|
| 甜妹音 | `89bdbcdf251f4203a660b29e472350b0` | 甜妹 · 少女 · 软糯 |
| 甜蜜音 | `27ec6f0c39db4945847117b3eae63ad3` | 甜蜜 · 温柔 · 治愈 |
| 撒娇音 | `329301c6762c4cc38719e638a639a61f` | 撒娇 · 吃醋 · 娇嗔 |
| 御姐音 | `bc0477c3296b44908482555e1eec7799` | 御姐 · 强势 · 撩人 |
| 高冷女王音 | `516c448a137146c4aa028ca10152164e` | 高冷 · 女王 · 命令 |
| 小狐狸音 | `daf388e8d1f94b09b2877e485921e60e` | 小狐狸 · 俏皮 · 勾人 |
| 闹脾气音 | `33ffdd928db04ded8128677db2f23d79` | 闹脾气 · 委屈 · 娇蛮 |
| 倒计时御姐音 | `6a1278dfbdb04b42a3ccb03eed5fd66c` | 御姐 · 倒计时 · 掌控 |
| 摔倒求扶音 | `dc2a97e0c84c4125a89aef6bfc152888` | 柔弱 · 求扶 · 楚楚可怜 |
| 羞羞老婆音 | `d36077ebeabb4b13b0f547f4a9d0960b` | 害羞 · 老婆 · 软甜 |
| 晚安少女音 | `f0d813a88d3b4b28a191b16ccca6fbf1` | 晚安 · 少女 · 轻柔 |
| 宝宝亲亲音 | `4cc71d76ec84428296ec36558ed0108b` | 宝宝 · 亲亲 · 黏人 |
| 小笨蛋音 | `492dece5d6474fd5a8b7c4192c3bc004` | 小笨蛋 · 呆萌 · 可爱 |
| 清唱少女音 | `6ff61093340a4816b5f9af3929af0577` | 清唱 · 少女 · 清澈 |
| 委屈小鱼音 | `15ab1007616d4fa39981de1e30b0ce3e` | 委屈 · 小鱼 · 软萌 |
| 哭腔甜甜音 | `597a89c1512c493c8be2ae98fd542460` | 哭腔 · 甜甜 · 惹人怜 |
| 赖床音 | `53f773c0a6894361b77fccf2a64b2882` | 赖床 · 慵懒 · 奶音 |
| 夸夸彩虹屁音 | `b05e27316e75410f8db516014895116f` | 夸夸 · 彩虹屁 · 元气 |
| 凶巴巴关心音 | `47107b27b7d34d6aa1233ac1e84c6a4b` | 暴躁 · 关心 · 凶巴巴 |
| 奶茶少女音 | `ada8dd2bf1384c149479522590d5977c` | 少女 · 日常 · 软糯 |
| 陪我少女音 | `45b84da5430a4afba95a96285e99294e` | 少女 · 撒娇 · 声控 |
| 故事大叔音 | `7a13535240c54c8e9bf43972288dac44` | 解说 · 旁白 · 故事 |
| 沉稳男声 | `55e2df4f56fa45b19cf55abbff0e42c6` | 普法 · 科普 · 沉稳 |
| 傲娇挑衅音 | `7889dc3800704d918b43c57a10a23b75` | 傲娇 · 挑衅 · 撒娇 |
| 性感烟嗓音 | `38f32154be424f06813423fdfd4bec41` | 烟嗓 · 慵懒 · 性感 |
| 台湾嗲嗲音 | `7a7cc3fd0e424a8285f6a067252517b4` | 台湾腔 · 嗲 · 撒娇 |
| 台湾嗲妹音 | `c0cf86dc4c83479eaa11aecad3bcc74d` | 台湾腔 · 嗲 · 撒娇 |
| 治愈朗诵音 | `99d12f681661457095e08b6dd60344a5` | 朗诵 · 治愈 · 告白 |
| 气泡音男友 | `ce56e40bd5c942158e882e4e59aab72b` | 气泡音 · 贴耳 · 黏人 |

| 磁性低音炮 | `984bc2b0813d4dc0b35dceb7c1442e8b` | 磁性 · 低音炮 · 禁欲系 |
| 情感FM音 | `2be16882d7a9409ca743b94527610cc3` | 耳语 · 治愈 · 情感FM |
| 顿顿音 | `4bd221db42f44a448efc05cdc91cd3e0` | 清唱 · 治愈 · 浪漫 |
| 骚骚音 | `0961532c9a0647659346f5de0a0c0f37` | 电台 · 耳语 · 撒娇 |

## 隐私

- API Key 只保存在你浏览器 localStorage，生成时经本站服务端代理（`/api/tts`、`/api/tts-minimax`、`/api/tts-custom`）转发给对应服务商，不落盘、不记日志。
- 素材库音频只存在你浏览器 IndexedDB，不上传服务器。
- 导入的视频在浏览器本地解码提取声音。
- 转写全程在浏览器本地完成，音频不上传任何服务器；模型文件从 HuggingFace 下载后缓存在本机。

## 本地运行

```bash
npm install
npm run dev
```

## 部署到 Vercel

Fork 本仓库后在 Vercel 导入即可，无需环境变量（访客自带 Key）。或用 CLI：

```bash
npx vercel --prod
```

## 技术栈

Next.js App Router · React · Fish Audio / MiniMax / OpenAI 兼容 TTS API · TinyASR WebAssembly · IndexedDB

## 许可证

GPL-3.0-or-later，见 [LICENSE](LICENSE)。

转写引擎与中文模型来自 [TinyASR](https://github.com/dkaraush/tinyasr)（Telegram 开源，GPL-3.0-or-later），
模型托管于 [HuggingFace TelegramMessenger/TinyASR](https://huggingface.co/TelegramMessenger/TinyASR)，
本站 `public/tinyasr/` 下的 WASM 为其官方预编译文件。
