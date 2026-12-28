// 内置音色：Fish Audio unlist 模型，知道 reference_id 即可用自己的 Key 调用。
// 试听片段在 public/voices/ 下。
export const BUILTIN_VOICES = [
  { slug: "tianmei", name: "甜妹音", referenceId: "89bdbcdf251f4203a660b29e472350b0", tags: "甜妹 · 少女 · 软糯" },
  { slug: "tianmi", name: "甜蜜音", referenceId: "27ec6f0c39db4945847117b3eae63ad3", tags: "甜蜜 · 温柔 · 治愈" },
  { slug: "sajiao", name: "撒娇音", referenceId: "329301c6762c4cc38719e638a639a61f", tags: "撒娇 · 吃醋 · 娇嗔" },
  { slug: "yujie", name: "御姐音", referenceId: "bc0477c3296b44908482555e1eec7799", tags: "御姐 · 强势 · 撩人" },
  { slug: "batch2-1", name: "高冷女王音", referenceId: "516c448a137146c4aa028ca10152164e", tags: "高冷 · 女王 · 命令" },
  { slug: "batch2-2", name: "小狐狸音", referenceId: "daf388e8d1f94b09b2877e485921e60e", tags: "小狐狸 · 俏皮 · 勾人" },
  { slug: "batch2-3", name: "闹脾气音", referenceId: "33ffdd928db04ded8128677db2f23d79", tags: "闹脾气 · 委屈 · 娇蛮" },
  { slug: "batch2-4", name: "倒计时御姐音", referenceId: "6a1278dfbdb04b42a3ccb03eed5fd66c", tags: "御姐 · 倒计时 · 掌控" },
  { slug: "batch2-5", name: "摔倒求扶音", referenceId: "dc2a97e0c84c4125a89aef6bfc152888", tags: "柔弱 · 求扶 · 楚楚可怜" },
  { slug: "batch2-6", name: "羞羞老婆音", referenceId: "d36077ebeabb4b13b0f547f4a9d0960b", tags: "害羞 · 老婆 · 软甜" },
  { slug: "batch2-7", name: "晚安少女音", referenceId: "f0d813a88d3b4b28a191b16ccca6fbf1", tags: "晚安 · 少女 · 轻柔" },
  { slug: "batch2-8", name: "宝宝亲亲音", referenceId: "4cc71d76ec84428296ec36558ed0108b", tags: "宝宝 · 亲亲 · 黏人" },
  { slug: "batch2-9", name: "小笨蛋音", referenceId: "492dece5d6474fd5a8b7c4192c3bc004", tags: "小笨蛋 · 呆萌 · 可爱" },
  { slug: "batch2-10", name: "清唱少女音", referenceId: "6ff61093340a4816b5f9af3929af0577", tags: "清唱 · 少女 · 清澈" },
  { slug: "batch2-11", name: "委屈小鱼音", referenceId: "15ab1007616d4fa39981de1e30b0ce3e", tags: "委屈 · 小鱼 · 软萌" },
  { slug: "batch2-12", name: "哭腔甜甜音", referenceId: "597a89c1512c493c8be2ae98fd542460", tags: "哭腔 · 甜甜 · 惹人怜" },
  { slug: "batch2-13", name: "赖床音", referenceId: "53f773c0a6894361b77fccf2a64b2882", tags: "赖床 · 慵懒 · 奶音" },
  { slug: "batch2-14", name: "夸夸彩虹屁音", referenceId: "b05e27316e75410f8db516014895116f", tags: "夸夸 · 彩虹屁 · 元气" },
  { slug: "batch3-1", name: "凶巴巴关心音", referenceId: "47107b27b7d34d6aa1233ac1e84c6a4b", tags: "暴躁 · 关心 · 凶巴巴" },
  { slug: "batch3-2", name: "奶茶少女音", referenceId: "ada8dd2bf1384c149479522590d5977c", tags: "少女 · 日常 · 软糯" },
  { slug: "batch3-3", name: "陪我少女音", referenceId: "45b84da5430a4afba95a96285e99294e", tags: "少女 · 撒娇 · 声控" },
];

export const MODELS = [
  { id: "s3-pro-free", label: "s3-pro-free（免费）" },
  { id: "s2.1-pro", label: "s2.1-pro（付费）" },
  { id: "s2-pro", label: "s2-pro（付费）" },
  { id: "s1", label: "s1（付费）" },
];
