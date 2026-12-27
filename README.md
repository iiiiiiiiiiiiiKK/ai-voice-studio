# AI Voice Studio — 开源 AI 配音工作台

内置 18 个 Fish Audio 克隆音色，填入你自己的 Fish API Key 即可生成语音、试听、导出。无需注册本站账号，Key 只存在你自己的浏览器里。

## 在线使用

在线网址：https://ai-voice-studio-one.vercel.app

打开网址 → Settings 填入 Fish API Key → Create 选音色、输入文本 → 生成。

还没有 Fish Key？到 [fish.audio](https://fish.audio) 注册，在 API 页面创建 Key。免费模型 `s3-pro-free` 不扣费。

## 功能

- **Create**：18 个内置音色 + 自定义 reference_id、模型选择（s3-pro-free 免费 / s2.1-pro 等付费）、语速、MP3/WAV 格式、多版本保留、波形试听、导出与系统分享
- **Voices**：音色卡片、试听、点「使用」加载到 Create、添加自己的 Fish reference_id（存浏览器本地）
- **Library**：生成与导入的音频存 IndexedDB，试听/导出/重命名/删除；导入本地音频，或从 MP4/MOV 视频提取声音（浏览器本地解码转 WAV PCM16，不上传）
- **Settings**：Fish Key 管理（localStorage）、连接测试、深浅主题、备份导出/导入（不含 Key）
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

## 隐私

- API Key 只保存在你浏览器 localStorage，生成时经本站服务端 `/api/tts` 转发给 Fish Audio，不落盘、不记日志。
- 素材库音频只存在你浏览器 IndexedDB，不上传服务器。
- 导入的视频在浏览器本地解码提取声音。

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

Next.js App Router · React · Fish Audio TTS API · IndexedDB

## 许可证

MIT
