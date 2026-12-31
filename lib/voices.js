// 内置音色：Fish Audio unlist 模型，知道 reference_id 即可用自己的 Key 调用。
// 试听片段在 public/voices/ 下，头像 avatars/，主推大图 heroes/。
// cats 为筛选分类，stats 为 [甜度, 适配度, 治愈感]。
export const BUILTIN_VOICES = [
  { slug: "tianmei", name: "甜妹音", focal: "28% 30%", referenceId: "89bdbcdf251f4203a660b29e472350b0", tags: "甜妹 · 少女 · 软糯", cats: ["少女","撒娇","治愈"], intro: "甜度拉满的少女音，软糯清亮，像草莓奶糖化在嘴里。适合甜宠剧情、日常撒娇和元气短视频。", stats: [98,92,90] },
  { slug: "tianmi", name: "甜蜜音", focal: "55% 25%", referenceId: "27ec6f0c39db4945847117b3eae63ad3", tags: "甜蜜 · 温柔 · 治愈", cats: ["治愈","日常","哄睡"], intro: "温柔甜蜜的治愈音，像热茶慢慢暖到心里。适合晚安陪伴、情感旁白和治愈系vlog。", stats: [92,90,97] },
  { slug: "sajiao", name: "撒娇音", focal: "38% 28%", referenceId: "329301c6762c4cc38719e638a639a61f", tags: "撒娇 · 吃醋 · 娇嗔", cats: ["撒娇","少女","搞笑"], intro: "娇嗔又吃醋的撒娇音，尾音轻轻上扬，听得人心软。适合情侣日常、吃醋小剧场和互动整活。", stats: [95,88,82] },
  { slug: "yujie", name: "御姐音", focal: "58% 28%", referenceId: "bc0477c3296b44908482555e1eec7799", tags: "御姐 · 强势 · 撩人", cats: ["御姐","日常"], intro: "强势撩人的御姐音，气场全开又带一点慵懒。适合女王剧情、时尚旁白和气场短视频。", stats: [72,90,76] },
  { slug: "batch2-1", name: "高冷女王音", focal: "57% 30%", referenceId: "516c448a137146c4aa028ca10152164e", tags: "高冷 · 女王 · 命令", cats: ["御姐"], intro: "高冷女王音，清冷疏离，一开口就是命令。适合女王人设、反派登场和高冷反差剧情。", stats: [55,86,62] },
  { slug: "batch2-2", name: "小狐狸音", focal: "40% 30%", referenceId: "daf388e8d1f94b09b2877e485921e60e", tags: "小狐狸 · 俏皮 · 勾人", cats: ["撒娇","搞笑","少女"], intro: "俏皮勾人的小狐狸音，机灵又带点坏笑。适合狐妖人设、撩人台词和趣味剧情。", stats: [88,89,78] },
  { slug: "batch2-3", name: "闹脾气音", focal: "38% 38%", referenceId: "33ffdd928db04ded8128677db2f23d79", tags: "闹脾气 · 委屈 · 娇蛮", cats: ["搞笑","撒娇"], intro: "娇蛮闹脾气的委屈音，生气都像在撒娇。适合吵架小剧场、日常斗嘴和搞笑配音。", stats: [84,85,70] },
  { slug: "batch2-4", name: "倒计时御姐音", focal: "58% 32%", referenceId: "6a1278dfbdb04b42a3ccb03eed5fd66c", tags: "御姐 · 倒计时 · 掌控", cats: ["御姐"], intro: "掌控感十足的倒计时御姐音，冷静又有压迫感。适合倒计时台词、指令剧情和强势旁白。", stats: [60,84,66] },
  { slug: "batch2-5", name: "摔倒求扶音", focal: "42% 38%", referenceId: "dc2a97e0c84c4125a89aef6bfc152888", tags: "柔弱 · 求扶 · 楚楚可怜", cats: ["撒娇","治愈"], intro: "楚楚可怜的柔弱音，轻轻一求就让人心软。适合求助剧情、柔弱人设和心疼向短视频。", stats: [90,82,85] },
  { slug: "batch2-6", name: "羞羞老婆音", focal: "42% 35%", referenceId: "d36077ebeabb4b13b0f547f4a9d0960b", tags: "害羞 · 老婆 · 软甜", cats: ["撒娇","少女","治愈"], intro: "害羞软甜的老婆音，脸红心跳都藏在声音里。适合甜宠日常、害羞台词和陪伴向内容。", stats: [96,88,90] },
  { slug: "batch2-7", name: "晚安少女音", focal: "58% 42%", referenceId: "f0d813a88d3b4b28a191b16ccca6fbf1", tags: "晚安 · 少女 · 轻柔", cats: ["哄睡","少女","治愈"], intro: "轻柔的晚安少女音，像夜里的一盏小灯。适合哄睡故事、晚安电台和睡前陪伴。", stats: [90,93,98] },
  { slug: "batch2-8", name: "宝宝亲亲音", focal: "38% 38%", referenceId: "4cc71d76ec84428296ec36558ed0108b", tags: "宝宝 · 亲亲 · 黏人", cats: ["撒娇","少女","搞笑"], intro: "黏人宝宝亲亲音，奶乎乎的，亲亲抱抱举高高。适合卖萌日常、亲亲台词和可爱整活。", stats: [99,86,88] },
  { slug: "batch2-9", name: "小笨蛋音", focal: "42% 40%", referenceId: "492dece5d6474fd5a8b7c4192c3bc004", tags: "小笨蛋 · 呆萌 · 可爱", cats: ["搞笑","少女","日常"], intro: "呆萌小笨蛋音，反应慢半拍，可爱得没脾气。适合搞笑日常、呆萌人设和趣味配音。", stats: [93,87,84] },
  { slug: "batch2-10", name: "清唱少女音", focal: "45% 38%", referenceId: "6ff61093340a4816b5f9af3929af0577", tags: "清唱 · 少女 · 清澈", cats: ["少女","治愈","日常"], intro: "清澈的清唱少女音，干净透亮，像清晨的风。适合清唱片段、音乐短视频和清新旁白。", stats: [89,90,94] },
  { slug: "batch2-11", name: "委屈小鱼音", focal: "62% 42%", referenceId: "15ab1007616d4fa39981de1e30b0ce3e", tags: "委屈 · 小鱼 · 软萌", cats: ["治愈","撒娇"], intro: "委屈软萌的小鱼音，眼泪汪汪惹人疼。适合委屈剧情、安慰向内容和软萌人设。", stats: [91,83,92] },
  { slug: "batch2-12", name: "哭腔甜甜音", focal: "38% 42%", referenceId: "597a89c1512c493c8be2ae98fd542460", tags: "哭腔 · 甜甜 · 惹人怜", cats: ["治愈","撒娇"], intro: "哭腔甜甜音，哽咽里带着甜，听得人心疼。适合虐心剧情、哭腔台词和情感短视频。", stats: [94,84,89] },
  { slug: "batch2-13", name: "赖床音", focal: "50% 45%", referenceId: "53f773c0a6894361b77fccf2a64b2882", tags: "赖床 · 慵懒 · 奶音", cats: ["哄睡","日常","搞笑"], intro: "慵懒奶音的赖床音，迷迷糊糊不想起床。适合赖床日常、晨间vlog和慵懒陪伴。", stats: [92,88,91] },
  { slug: "batch2-14", name: "夸夸彩虹屁音", focal: "62% 40%", referenceId: "b05e27316e75410f8db516014895116f", tags: "夸夸 · 彩虹屁 · 元气", cats: ["搞笑","日常","治愈"], intro: "元气满满的夸夸彩虹屁音，夸人夸到心花怒放。适合夸夸视频、鼓励打气和欢乐整活。", stats: [90,91,95] },
  { slug: "batch3-1", name: "凶巴巴关心音", focal: "30% 38%", referenceId: "47107b27b7d34d6aa1233ac1e84c6a4b", tags: "暴躁 · 关心 · 凶巴巴", cats: ["搞笑","日常","治愈"], intro: "凶巴巴关心音，嘴上凶你，心里全是惦记。适合关心剧情、反差萌日常和暖心短视频。", stats: [78,90,93] },
  { slug: "batch3-2", name: "奶茶少女音", focal: "62% 40%", referenceId: "ada8dd2bf1384c149479522590d5977c", tags: "少女 · 日常 · 软糯", cats: ["少女","日常","治愈"], intro: "你自带治愈感的甜，声音圆润清亮，像刚喝完一杯珍珠奶茶，温柔又好亲近，适合陪伴、日常vlog和治愈系短视频。", stats: [96,95,97] },
  { slug: "batch3-3", name: "陪我少女音", focal: "38% 42%", referenceId: "45b84da5430a4afba95a96285e99294e", tags: "少女 · 撒娇 · 声控", cats: ["少女","撒娇","治愈"], intro: "黏人陪我少女音，软软地求陪伴，声控直接沦陷。适合陪伴日常、撒娇台词和睡前聊天。", stats: [97,90,94] },
  { slug: "batch3-4", name: "故事大叔音", focal: "68% 30%", referenceId: "7a13535240c54c8e9bf43972288dac44", tags: "解说 · 旁白 · 故事", cats: ["解说","日常"], intro: "低沉磁性的故事大叔音，站里第一个男声，一开口就是悬念。适合影视解说、故事旁白和悬疑叙事。", stats: [45,94,72] },
  { slug: "batch3-5", name: "沉稳男声", focal: "70% 30%", referenceId: "55e2df4f56fa45b19cf55abbff0e42c6", tags: "普法 · 科普 · 沉稳", cats: ["解说","日常"], intro: "沉稳克制的专业男声，咬字清晰、带权威感，一开口就让人信服。适合普法讲解、新闻评论和知识科普旁白。", stats: [40,95,70] },
  { slug: "batch3-7", name: "傲娇挑衅音", focal: "68% 24%", referenceId: "7889dc3800704d918b43c57a10a23b75", tags: "傲娇 · 挑衅 · 撒娇", cats: ["撒娇","少女","搞笑"], intro: "得意傲娇的挑衅音，越生气她越开心，哄不好就睡沙发。适合吃醋小剧场、情侣日常和声控整活。", stats: [92,88,74] },
  { slug: "batch3-10", name: "性感烟嗓音", focal: "62% 25%", referenceId: "38f32154be424f06813423fdfd4bec41", tags: "烟嗓 · 慵懒 · 性感", cats: ["御姐","日常","哄睡"], intro: "沙哑慵懒的性感烟嗓，不夹不嗲，自带深夜电台感。适合慵懒报备、御姐日常和深夜陪伴旁白。", stats: [70,90,88] },
  { slug: "batch3-8", name: "台湾嗲嗲音", focal: "68% 30%", referenceId: "7a7cc3fd0e424a8285f6a067252517b4", tags: "台湾腔 · 嗲 · 撒娇", cats: ["撒娇","少女","搞笑"], intro: "台湾腔嗲嗲音，生气都像撒娇，凶不起来全是反差萌。适合情侣日常、台湾腔整活和声控短视频。", stats: [94,87,80] },
  { slug: "batch3-9", name: "台湾嗲妹音", focal: "68% 28%", referenceId: "c0cf86dc4c83479eaa11aecad3bcc74d", tags: "台湾腔 · 嗲 · 撒娇", cats: ["撒娇","少女","日常"], intro: "台湾嗲妹音，假生气真撒娇，抱怨里带委屈，尾音轻轻上扬。适合日常撒娇、逛街小剧场和陪伴向内容。", stats: [95,88,84] },
  { slug: "batch3-13", name: "治愈朗诵音", focal: "72% 28%", referenceId: "99d12f681661457095e08b6dd60344a5", tags: "朗诵 · 治愈 · 告白", cats: ["治愈","哄睡","日常"], intro: "深情克制的治愈朗诵音，咬字清晰、停顿讲究，情绪层层递进。适合情感朗诵、深情告白、书信独白和晚安电台。", stats: [82,92,98] },
  { slug: "batch3-12", name: "气泡音男友", focal: "62% 30%", referenceId: "ce56e40bd5c942158e882e4e59aab72b", tags: "气泡音 · 贴耳 · 黏人", cats: ["撒娇","日常","哄睡"], intro: "贴耳低语的气泡音男友，气息重、颗粒感强，黏人又撒娇，像凑在耳边说话。适合贴耳低语、黏人日常和声控短视频。", stats: [88,85,90] },
  { slug: "batch3-11", name: "磁性低音炮", focal: "68% 25%", referenceId: "984bc2b0813d4dc0b35dceb7c1442e8b", tags: "磁性 · 低音炮 · 禁欲系", cats: ["日常","哄睡","治愈"], intro: "低沉磁性的禁欲系低音炮，站里最低的一把男声，语速慢、停顿讲究。适合深夜电台、成熟男友音和情感旁白。", stats: [55,92,85] },
  { slug: "batch3-14", name: "情感FM音", focal: "40% 32%", referenceId: "2be16882d7a9409ca743b94527610cc3", tags: "耳语 · 治愈 · 情感FM", cats: ["治愈","哄睡","日常"], intro: "气息感满满的情感FM音，贴麦耳语、温柔治愈，带一点遗憾的伤感。适合情感电台、晚安陪伴和伤感文案旁白。", stats: [88,90,97] },
  { slug: "batch3-15", name: "顿顿音", focal: "71% 32%", referenceId: "4bd221db42f44a448efc05cdc91cd3e0", tags: "清唱 · 治愈 · 浪漫", cats: ["治愈","哄睡","日常"], intro: "清亮柔和的顿顿音，无声卡清唱的干净底色，气息细腻、浪漫治愈。适合晚安哄睡、治愈陪伴和浪漫旁白。", stats: [90,88,96] },
];

export const MODELS = [
  { id: "s3-pro-free", label: "s3-pro-free（免费）" },
  { id: "s2.1-pro", label: "s2.1-pro（付费）" },
  { id: "s2-pro", label: "s2-pro（付费）" },
  { id: "s1", label: "s1（付费）" },
];
