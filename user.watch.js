// user.watch.js v1.3.3
// 影片目录 + 点播：目录来自你自己的服务，点播走云端转存。
// 服务地址不在文件里写死，装好后在模块设置里的“服务地址”自己填一次
// （你的 Worker 地址）；填好打开一次列表，地址就记住了，详情页直接用。
// v1.3.3（2026-12-02）：
//  - 回滚 v1.3.2 的占位流卡：真机证实 Rex 的资源区不渲染 url:"" 的流卡，
//    没下过的片还是显示“暂无可用资源”，占位卡等于没加。按用户的话，修不
//    好的就恢复成以前那版：loadResource 非 ready 恢复 v1.3.1 的 throw。
//    模特分区 type:"url" 的修法和简介里的实时状态保留——这两处真机证实
//    能用，不是一回事。占位流卡函数整个删掉。
//  - loadResource 的 cacheDuration 从 60 秒改成 10 秒：Purple Helper
//    18:22:36 打开页就开始转存、3 秒就下完了，但页面已经按“下载中”加载
//    完、Rex 又缓存了 60 秒，重进还显示旧状态。改成 10 秒后重进就是新的，
//    下完重进就有播放键。
// v1.3.2（2026-12-02）：
//  - 模特分区条目 type 由 "person" 改成 "url"：17:41 真机实测，点 Milla
//    进的是 Rex 自带人物页（只用条目自身的标题/简介/头像渲染），根本不调
//    loadDetail，还会调 loadResource 传 "model:milla"（守卫正确拒绝，
//    所以人物页上显示“未加载到相关资源”）。人物页是音乐模块的功能，
//    视频模块没有这个入口。改成 url 卡后点下去明确走 loadDetail，
//    loadModelPage 回 albumList+childItems——做法和官方音乐 demo 的
//    albumList 卡一模一样（demo:albums:coast 那张卡）。
//    团队（peoples）那一行改不了：指南里 peoples 只有 {id,title,avatar,
//    role}，点下去同样是 Rex 自带人物页，模块够不着；和“团队”标题改不
//    了是一回事。模特作品入口改走“模特”分区。
//  - loadResource 非 ready 不再 throw，返回一条占位流卡（抄 Catpaw：
//    全部线路失败时不抛错，返回带原因+下一步的卡片；url 留空 ""，
//    是 Catpaw 已解密文件里的原样做法）。没下过的片打开详情页时转存
//    其实已经开始了，以前界面上只显示 Rex 自带的“未加载到相关资源”，
//    现在显示“正在转存 · 约 2–5 分钟后可播”。
//    （v1.3.3 已回滚：真机证实 Rex 不渲染空 url 的流卡，占位卡没用。）
//  - 详情页简介里的转存提示改成 peek 到的实时状态，不再写静态假话：
//    以前写“点播放开始转存”——没 ready 时根本没有播放键可点，转存是
//    打开详情页时 Rex 调 loadResource 触发的。现在按 peek 状态写实话。
// v1.3.1（2026-12-02）：
//  - loadResource 只认自家编号（w:）：Rex 开详情页会问遍所有已装流模块，
//    别家链接进来直接拒，不问 Worker、不触发任何下载。抄 comet-lite v1.1.2。
//  - 修点模特点进错页：peoples 项补 link: "model:<slug>"；loadDetail 再兜底
//    裸模特名（不含 : 和 / 的裸词先按模特名查目录，查到就按模特页回）。
//    （v1.3.2 订正：这两招在真机上都没用——peoples 点下去不走 loadDetail；
//    真正的修法是模特分区条目改 type:"url"。link 和裸词兜底留着，无害。）
//    “团队”栏标题是 Rex 固定的（指南里只有 genreTitle，没有 peoples 标题
//    字段），模块改不了。
// v1.4.3（2026-12-03）：回退。v1.4.2 的模特名标签实测不行（他说“不行，
//   回退吧”）。回到干净状态（分类只有 tags，没有卡、没有入口、没有模特
//   名标签），功能上等于 v1.4.1，版本号按规矩进到 1.4.3。以后看她全部作
//   品就搜名字（手动搜是通的）。Worker v1.3.7 的搜索补全留着（搜 Milla
//   现在出 30 部不是 15 部，是好的；他要是不要再说）。
// v1.4.2（2026-12-03）：分类最前面加一张模特名标签（她的名字本身就是一个
//   “分类”）。他说做（12:42）。点她的名字会打开这个标签的影片列表 = 她
//   全部作品——顺着 Rex 的分类导航机制来：点分类是按这个分类筛片。之前
//   v1.4.0 的入口失败，是因为 "model:toree" 不是任何影片的分类，Rex
//   找不到就退回全部影片；这次标签是她的名字，Rex 按名字搜片就能出她
//   的作品（Worker v1.3.7 把搜索补全，点名字才能出全部，不止索引搜到
//   的那几部）。标签放最前面，一进来就能点；没有模特的片不加。
// v1.4.1（2026-12-03）：撤掉 v1.4.0 的分类入口。他实测点了“<模特> 的全部
//   作品”不行（12:36）。注意：他原话是“恢复成1.3.8版本”，但 1.3.8 里有那张
//   坏掉的「查看全部」卡（相关行点进去变视频详情页，就是他之前让我删掉的
//   那张），所以不能直接恢复 1.3.8——这里是把分类入口删掉，回到没有卡、
//   没有入口的干净状态（功能上等于 v1.3.9），版本号按规矩进到 1.4.1。
//   分类入口和相关行卡都已证明在 Rex 里走不通：分类点进去也不认
//   albumList（或根本不调模块）。以后看她全部作品就搜名字。
// v1.4.0（2026-12-03）：分类最前面加一张“<模特> 的全部作品”（他问能不能
//   加到分类里）。点它走 loadDetail("model:<slug>") 回她的全部作品页。
//   这条路跟 v1.3.8 的 relatedItems 卡不一样：分类导航是列表语境，Rex
//   点分类是去打开一个列表页，所以 albumList 有机会正常渲染成列表；
//   相关行那张卡失败，是因为 Rex 不接受从相关行点进来的 albumList，硬
//   把它渲染成了一部视频的详情页。能不能成要真机验（指南没写清点分类时
//   Rex 怎么调模块，只写了流派查询优先取 link、缺省取 id，所以 id 和
//   link 都写成 model:<slug>，不管 Rex 传哪个都能进 loadModelPage）。
//   没有 tags 时也照样加（分类栏只有这一张也行）。
// v1.3.9（2026-12-03）：撤掉 v1.3.8 的“查看全部”卡。他实测点了卡，进的是
//   一部视频的详情页（标题是模特名 Milla，内容是她第一部作品 Sexy Angel，
//   13:20），不是她的作品列表。根因：Rex 不接受从 relatedItems 点进来的
//   albumList——loadDetail 回的 albumList（标题=模特名，封面=第一部作品
//   的封面）被 Rex 硬渲染成了一部视频的详情页。relatedItems 里只能放视频，
//   放列表入口这条路在 Rex 里走不通（跟“团队”头像不走模块、相关行头右边
//   没法加按钮一样，都是 Rex 自己的行为）。卡撤掉，相似作品回到只放她别的
//   作品（最多 9 部）。Worker v1.3.6 的 avatar 字段留着，无害，以后用得上。
// v1.3.8（2026-12-03）：详情页「相似作品」最前面加一张“查看全部”卡（他说
//   放前面，一进来就能点）。点它走 loadDetail("model:<slug>")，回她的全部
//   作品页（albumList），绕开点「团队」头像不走模块的那个老问题。封面用她
//   的头像（Worker v1.3.6 起 /catalog?model= 回 avatar），副标题写共 N 部。
//   卡本身是 type:"url"，不是人物卡，不会再被渲染成“暂无评分”。
// v1.3.7（2026-12-03）：删掉「影片」和「模特」两个分区，只剩最新更新 +
//   评分最高。他说删了写真后影片和最新重复了（目录全是影片，films 的过滤
//   等于没过滤），模特栏也可以删；详情页里的「团队」模特显示不动，头像
//   照样显示，点头像一样进她的作品页。
// v1.3.6（2026-12-03）：列表和详情的副标题都改回完整日期（带年份），他说
//   “下面显示也都加上年份吧”——之前 v1.3.0 为防截断把日期缩成 MM-DD，现在
//   改回“模特 · YYYY-MM-DD”。缩日期的那个函数删掉，不再用。
// v1.3.5（2026-12-03）：三个影片分区都加年份筛选（period），跟 spade 一样。
// v1.3.0（2026-12-02）：详情只看，点播放才下载。
//  - loadDetail 再也不调无 peek 的 /stream：只调 /scene + /stream?peek=1
//    （只读，只查库）。ready 才挂 videoUrl；没 ready 就不挂、不在简介前
//    面挂状态卡，简介只放官网 description，影片另加一行静态提示“点播放
//    开始转存，约 2–5 分钟后可播”。播放只走 loadResource（调写路径 /stream）。
//  - 详情 UI：模特不再放进 relatedItems（Rex 会把它渲染成“暂无评分”），
//    改放 peoples；tags 做成 genreItems（原样全上，不过滤）；subtitle 改成
//    “模特 · MM-DD · 时长 · 类型”，日期不写年份；description 不再拼状态卡；
//    评分不填（/scene 给的是 0–1 小数如 0.9669，量纲没法证实是 10 分制，
//    不瞎填 9.7）；backdropPaths 只用 /scene 给的 stills（写真 8 张实测
//    直链，影片没有就不加，不编地址）。
//  - 列表 toItem：subtitle 缩短成“模特 · MM-DD”防截断；description 不再
//    复制 subtitle，改放类型（“影片 · 19:17”或“写真 · 107 张”）。
// v1.2.1（2026-12-02）：
//  - 写真不触发下载：/stream 对 gallery 只查库（库里有花絮视频就直接播），
//    没有就不搜磁力、不往 PikPak 里加，回 NO_VIDEO；详情页也不再给写真
//    挂“正在转存”的状态卡。影片不受影响。
// v1.2.0（2026-12-02）：
//  - 模特作品页改走官网模特页：/catalog?model=<slug> 现在返回该模特的
//    全部作品（官网每条记录自带真实模特 id，不受最近 100 期窗口限制）。
//    Mila Azul 在站里叫 Milla，她有 74 部（2016–2024）。
//  - 新增“模特”分区：官网 654 人目录（人气排序，头像 + 国家 + 年份），
//    点人进她的全部作品页。
//  - 诊断卡多报一行模特索引数。
//  - 4 个分区拆成 4 个独立的列表模块（最新更新 / 评分最高 / 影片 / 写真），
//    各有自己的 functionName，底层共用一个 loadSection。不要把分区做成
//    enumeration 参数，客户端不会把下拉显示成单独的栏。
//  - 目录按官网实际有的分：最新、评分最高、影片、写真；没有最多观看、
//    最多收藏排序，不编。翻页由服务端在索引里切，第 2 页和第 1 页不同。
//  - 详情页直接给 videoUrl 才是播放键：打开详情页时查 /stream，好了就把
//    直链挂成 videoUrl，点就播；还没好就把状态写进简介，重新打开本页时再查。
//    注意：打开详情页会触发新片的转存（和第一次点播放是一回事），库里已有的
//    片打开就是 ready，一点就播。
//  - 播放地址每次都挂新鲜时间戳：直链是签名的、约 2 天过期，播放器会把
//    解析后的直链缓存下来第二天接着用，过期就显示失效。地址每次都不一样，
//    播放器每次都重新走 /playback 拿新鲜直链，不会用旧的。
//  - 存储 API 是 Widget.storage.get/set，不是 getItem/setItem（后者不存在）。

var WidgetMetadata = {
  id: "user.watch",
  title: "Watch",
  version: "1.4.4",
  requiredVersion: "0.0.7",
  description: "影片目录 + 点播",
  globalParams: [
    { name: "serviceBase", title: "服务地址（Worker 地址）", type: "input", value: "" },
  ],
  modules: [
    {
      id: "latest", title: "最新更新", functionName: "loadLatest", cacheDuration: 21600,
      params: [
        { name: "page", title: "页码", type: "page" },
        { name: "period", title: "年份", type: "enumeration", value: "latest", enumOptions: [
          { title: "最新", value: "latest" },
          { title: "2026", value: "2026" },
          { title: "2025", value: "2025" },
          { title: "2024", value: "2024" },
          { title: "2023", value: "2023" },
          { title: "2022", value: "2022" },
          { title: "2021", value: "2021" },
          { title: "2020", value: "2020" },
        ] },
      ],
    },
    {
      id: "top_rated", title: "评分最高", functionName: "loadTopRated", cacheDuration: 86400,
      params: [
        { name: "page", title: "页码", type: "page" },
        { name: "period", title: "年份", type: "enumeration", value: "latest", enumOptions: [
          { title: "最新", value: "latest" },
          { title: "2026", value: "2026" },
          { title: "2025", value: "2025" },
          { title: "2024", value: "2024" },
          { title: "2023", value: "2023" },
          { title: "2022", value: "2022" },
          { title: "2021", value: "2021" },
          { title: "2020", value: "2020" },
        ] },
      ],
    },
    { id: "loadResource", title: "播放资源", functionName: "loadResource", type: "stream", cacheDuration: 10 },
  ],
  search: {
    id: "search", title: "搜索", functionName: "search",
    params: [
      { name: "keyword", title: "关键词", type: "input", value: "" },
      { name: "page", title: "页码", type: "page" },
    ],
  },
};

function base(params) {
  var b = String((params && params.serviceBase) || "").trim().replace(/\/+$/, "");
  if (!b) throw new Error("先在模块设置里填服务地址（你的 Worker 地址）");
  if (!/^https?:\/\//.test(b)) throw new Error("服务地址要以 http:// 或 https:// 开头");
  return b;
}
// 播放地址每次都挂个新鲜时间戳：直链是签名的、约 2 天过期，播放器
// 会把解析后的直链缓存下来第二天接着用，过期就显示失效。地址每次都不一样，
// 播放器就认成新地址、重新走 /playback 拿新鲜直链，不会用旧的。
function freshPlayUrl(u) {
  u = String(u || "");
  if (!u) return u;
  var sep = u.indexOf("?") >= 0 ? "&" : "?";
  return u + sep + "t=" + Date.now();
}
// 类型文案：影片 → "影片 · 19:17"，写真 → "写真 · 107 张"。
// /catalog 给的 duration 影片是 "19:17"，写真是 "107 张"；/scene 给的
// duration 写真是 "107 张照片"，这里把多余的“照片”去掉，统一成“107 张”。
function kindLabel(c) {
  var kind = String(c.kind || "");
  var dur = String(c.duration || "").replace(/张照片$/, "张");
  if (kind === "movie") return "影片" + (dur ? " · " + dur : "");
  if (kind === "gallery") return "写真" + (dur ? " · " + dur : "");
  return dur;
}
function toItem(c) {
  // v1.3.6：subtitle 改回完整日期“模特 · YYYY-MM-DD”（他说下面显示也要加
  // 年份）；v1.3.0 曾缩成 MM-DD 防截断，现已恢复。description 放类型。
  var sub = (c.modelName || c.model || "") + (c.date ? " · " + c.date : "");
  return {
    id: c.id, type: "url", link: c.url || c.id,
    title: c.title || "",
    subtitle: sub, description: kindLabel(c),
    posterPath: c.poster || "",
    releaseDate: c.date || "",
  };
}
async function getJson(url) {
  var r = await Widget.http.get(url);
  var d = r && r.data;
  if (typeof d === "string") {
    try { d = JSON.parse(d); } catch (e) { throw new Error("服务返回的不是 JSON"); }
  }
  if (!d || typeof d !== "object") throw new Error("服务返回为空");
  if (d.ok === false) throw new Error(d.error || "服务报错");
  return d;
}

// 2 个分区共用一个加载器，只换 section；各模块的 functionName 不同，
// 客户端才会把它们当成 2 个单独的行显示。
// v1.3.7：只剩最新和评分最高两个分区（影片、模特已删）。
// v1.3.5：三个影片分区都加了年份筛选（period，latest 或 YYYY），跟 spade 一样；
// 模特目录是人不是片，不加。
async function loadSection(params, section) {
  var b = base(params);
  try { Widget.storage.set("serviceBase", b); } catch (e) {}
  var page = parseInt(params.page || "1", 10);
  if (isNaN(page) || page < 1) page = 1;
  var period = String(params.period || "latest");
  var url = b + "/catalog?section=" + encodeURIComponent(section) + "&period=" + encodeURIComponent(period) + "&page=" + page;
  var d = await getJson(url);
  if (!Array.isArray(d.items)) throw new Error("服务没给目录");
  if (!d.items.length) throw new Error("这一分区下暂无内容");
  return d.items.map(toItem);
}

async function loadLatest(params) {
  return loadSection(params, "latest");
}

async function loadTopRated(params) {
  return loadSection(params, "top");
}

// 失败占位卡（v1.1.0，抄 Catpaw 的做法）：/stream 没给流的时候，
// 不留空白“未加载到相关资源”，而是在简介最前面写清状态 + 下一步。
// 旧服务没给 code/message/nextStep 时用本地文案兜底。
function statusCard(s) {
  var message = s.message;
  var nextStep = s.nextStep;
  if (!message) {
    if (s.status === "downloading") message = "正在转存云端。";
    else if (s.status === "not_found") message = "没找到这部的磁力。";
    else if (s.status === "error") message = "服务出错了。";
  }
  if (!nextStep) {
    if (s.status === "downloading") nextStep = "约 2–5 分钟后重新打开本页就播。";
    else if (s.status === "not_found") nextStep = "可以换个标题再搜，或等种子出现。";
    else if (s.status === "error") nextStep = "稍后再点一次。";
  }
  return "状态：" + (message || "未知状态。") + "\n下一步：" + (nextStep || "稍后再点一次。");
}

// 详情页简介里的转存提示（v1.3.2）：按 peek 到的实时状态写实话，不写静态假话。
// 以前写“点播放开始转存”——没 ready 时根本没有播放键可点，转存是打开详情页时
// Rex 调 loadResource 触发的。downloading / not_started 都按这个实际行为写。
function detailHint(s) {
  var st = String((s && s.status) || "");
  if (st === "downloading") {
    return "状态：正在转存云端。\n下一步：约 2–5 分钟后点播放就播。";
  }
  if (s && (s.code === "NO_MAGNET" || s.code === "PIKPAK_STUB" || s.code === "MAGNET_READY")) {
    return statusCard(s);
  }
  if (st === "not_started") {
    return "状态：还没转存。\n下一步：点播放开始转存，缓存命中秒播，未缓存约 2–5 分钟。";
  }
  return statusCard(s);
}

// 诊断卡（v1.1.0）：把 /health 的 JSON 翻译成一眼能看懂的卡片。
function diagCard(h) {
  var pik = h.pikpak === "ok" ? "正常"
    : h.pikpak === "auth_failed" ? "已失效（打开 /oauth/start 重新授权）" : "异常";
  var libCount = (h.lib && typeof h.lib.count === "number") ? h.lib.count + " 部" : "未知";
  var upd = "";
  if (h.lib && h.lib.updatedAt) {
    var d = new Date(h.lib.updatedAt);
    upd = "（更新于 " + d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0")
      + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") + "）";
  }
  var posters = (typeof h.posters === "number") ? h.posters + " 张" : "未知";
  var models = (h.models && typeof h.models.count === "number") ? h.models.count + " 人" : "未知";
  var lines = "版本：" + (h.version || "?")
    + "\nPikPak 登录：" + pik
    + "\n库索引：" + libCount + upd
    + "\n封面索引：" + posters
    + "\n模特索引：" + models;
  return {
    id: "diag:health", type: "url", link: "diag:health",
    title: "服务状态" + (h.pikpak === "ok" ? " · 正常" : " · 有问题"),
    subtitle: "PikPak 登录" + (h.pikpak === "ok" ? "正常" : "已失效") + " · 库 " + libCount,
    description: lines, posterPath: "", releaseDate: "",
  };
}

async function search(params) {
  var b = base(params);
  try { Widget.storage.set("serviceBase", b); } catch (e) {}
  var kw = String(params.keyword || "").trim();
  if (!kw) return [];
  // 魔法词：搜“检测”不搜片，直接出健康卡。
  if (kw === "检测" || kw === "诊断" || kw === "访问检测") {
    var h = await getJson(b + "/health");
    return [diagCard(h)];
  }
  var page = parseInt(params.page || "1", 10);
  if (isNaN(page) || page < 1) page = 1;
  var url = b + "/search?q=" + encodeURIComponent(kw) + "&page=" + page;
  var d = await getJson(url);
  if (!Array.isArray(d.items)) throw new Error("服务没给搜索结果");
  if (!d.items.length) throw new Error("没搜到“" + kw + "”（试试只搜模特名或片名的一部分）");
  return d.items.map(toItem);
}

async function loadDetail(link) {
  // loadDetail 只收到 link 字符串；服务地址从模块设置里读不到，这里先从缓存里取
  // （打开一次列表时存的）；取不到就提示先打开列表。
  var b = Widget.storage.get("serviceBase") || "";
  if (!b) throw new Error("先打开一次最新更新列表（服务地址存在模块设置里），再点详情");
  b = b.replace(/\/+$/, "");
  // 诊断卡点进来：直接显示健康卡，不走 /scene。
  if (link === "diag:health") {
    var h = await getJson(b + "/health");
    return diagCard(h);
  }
  // 模特作品页：link 形如 model:<slug> 或 model:<slug>:<页码>，点详情页的模特卡进来。
  if (link.indexOf("model:") === 0) {
    return await loadModelPage(b, link);
  }
  // 裸模特名兜底：Rex 点 peoples 时可能只传裸 slug/名字（不带 model: 前缀）；
  // 这种链接没有 w: 前缀，/scene 只会回骨架。先按模特名查一次目录，查到
  // 作品就按模特页回；查不到再走 /scene（行为与原来一致）。只有不含 : 和 /
  // 的非空裸词才走这里，正常 w: 链接和 model: 链接不受影响。
  var bare = String(link || "").trim();
  if (bare && bare.indexOf(":") < 0 && bare.indexOf("/") < 0) {
    try {
      var mTry = await getJson(b + "/catalog?model=" + encodeURIComponent(bare.toLowerCase()) + "&page=1");
      if (mTry && Array.isArray(mTry.items) && mTry.items.length) {
        return await loadModelPage(b, "model:" + bare.toLowerCase());
      }
    } catch (e) { /* 查不到就继续走 /scene */ }
  }
  var d = await getJson(b + "/scene?u=" + encodeURIComponent(link));
  var isFilm = String(d.kind || "") === "movie";
  var dur = String(d.duration || "").replace(/张照片$/, "张");
  var item = {
    id: d.id || link, type: "url", link: d.url || link,
    title: d.title || "",
    subtitle: (d.modelName || d.model || "")
      + (d.date ? " · " + d.date : "")
      + (dur ? " · " + dur : "")
      + (isFilm ? " · 影片" : " · 写真"),
    description: d.description || "",
    posterPath: d.poster || "",
    backdropPath: d.poster || "",
    releaseDate: d.date || "",
  };
  // tags 做成 genreItems（原样全上，不过滤）；没有 tags 就不填。
  // v1.4.3：v1.4.2 的模特名标签已撤掉（点它回首页，不行），这里回到只有 tags。
  if (Array.isArray(d.tags) && d.tags.length) {
    item.genreItems = d.tags.map(function (t) {
      return { id: String(t), title: String(t) };
    });
  }
  // 剧照组：只用 /scene 给的 stills（写真 8 张实测直链）；影片没有 stills
  // 就不加 backdropPaths，不编地址。backdropPath 仍用封面。
  if (Array.isArray(d.stills) && d.stills.length) {
    item.backdropPaths = d.stills.slice(0, 8);
  }
  // 模特放 peoples，不放 relatedItems——放 relatedItems 会被 Rex 渲染成
  // “暂无评分”的人物卡，作品数被盖住（截图证据）。avatar 用封面。
  var mSlug0 = String(d.model || "").trim().toLowerCase();
  if (mSlug0) {
    item.peoples = [{
      id: "model:" + mSlug0, link: "model:" + mSlug0,
      title: d.modelName || d.model || mSlug0,
      avatar: d.poster || "", role: "模特",
    }];
  }
  // v1.3.0 详情只看不下：只调只读 peek 看这部在云端好了没，绝不调无 peek 的
  // /stream（那会触发新片转存）。ready 才挂 videoUrl；没 ready 就不挂，
  // 影片在简介末尾加一行 peek 到的实时状态（v1.3.2：不写“点播放开始转存”，
  // 没 ready 时根本没有播放键，转存是打开本页时 Rex 调 loadResource 触发的）。
  // peek 查不到也不影响详情页本身（try 包住，什么都不写）。
  try {
    var s = await getJson(b + "/stream?u=" + encodeURIComponent(link) + "&peek=1");
    if (s.status === "ready" && Array.isArray(s.streams) && s.streams.length) {
      var u = String(s.streams[0].url || "");
      if (u.charAt(0) === "/") u = b + u;
      item.videoUrl = freshPlayUrl(u);
      if (s.streams[0].name) item.subtitle = item.subtitle + " · " + s.streams[0].name;
    } else if (isFilm && s.status) {
      item.description = (item.description ? item.description + "\n" : "")
        + detailHint(s);
    }
  } catch (e) { /* peek 查不到不影响详情页，播放时再由 loadResource 查 */ }
  // 相似作品：只放她别的作品（最多 9 部）。v1.3.8 的“查看全部”卡已撤掉
  // （v1.3.9）：Rex 不接受从 relatedItems 点进来的 albumList，会把它硬
  // 渲染成一部视频的详情页，所以相关行里放列表入口走不通。
  try {
    var mSlug = String(d.model || "").trim().toLowerCase();
    if (mSlug) {
      var mCat = await getJson(b + "/catalog?model=" + encodeURIComponent(mSlug) + "&page=1");
      if (mCat && Array.isArray(mCat.items) && mCat.items.length) {
        var rel = [];
        for (var ri = 0; ri < mCat.items.length && rel.length < 9; ri++) {
          var rc = mCat.items[ri];
          if (String(rc.url || rc.id || "") === String(d.url || link)) continue;
          rel.push(toItem(rc));
        }
        if (rel.length) item.relatedItems = rel;
      }
    }
  } catch (e) { /* 相似作品失败不影响详情页 */ }
  return item;
}

// 模特作品页（v1.1.1，详情页的模特卡点进来）：返回一个作品列表页，20 部一页，
// 多了在末尾挂一个“下一页”接着翻。link 形如 model:<slug> 或 model:<slug>:<页码>。
async function loadModelPage(b, link) {
  var parts = String(link).split(":");
  var slug = (parts[1] || "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
  var page = parseInt(parts[2] || "1", 10);
  if (!slug) throw new Error("模特不存在");
  if (isNaN(page) || page < 1) page = 1;
  var d = await getJson(b + "/catalog?model=" + encodeURIComponent(slug) + "&page=" + page);
  if (!Array.isArray(d.items) || !d.items.length) throw new Error("这个模特还没有作品");
  var mName = d.modelName || (d.items[0] && (d.items[0].modelName || d.items[0].model)) || slug;
  var total = d.total || d.items.length;
  var pages = Math.max(1, Math.ceil(total / 20));
  var kids = d.items.map(toItem);
  if (page < pages) {
    kids.push({
      id: "model:" + slug + ":" + (page + 1), type: "url",
      link: "model:" + slug + ":" + (page + 1),
      title: "下一页 ›", subtitle: "第 " + (page + 1) + " 页 / 共 " + pages + " 页",
      posterPath: "", releaseDate: "",
    });
  }
  return {
    id: "model:" + slug, type: "url", mediaType: "albumList", link: link,
    title: mName,
    subtitle: "共 " + total + " 部" + (pages > 1 ? " · 第 " + page + " / " + pages + " 页" : ""),
    posterPath: (d.items[0] && d.items[0].poster) || "",
    releaseDate: "",
    childItems: kids,
  };
}

async function loadResource(params) {
  var b = base(params);
  var link = String(params.link || params.id || "");
  if (!link) throw new Error("没有影片地址");
  // 只认自家编号：Rex 开详情页会问遍所有已装流模块，别家链接进来直接拒，
  // 不问 Worker、不触发任何下载。2026-12-02 串台：X 曾拿 w: 链接去问 X
  // Worker 并下了 I'm Filming Myself For You；修法抄 comet-lite v1.1.2。
  if (link.indexOf("w:") !== 0) throw new Error("这部不是 Watch 的影片，Watch 找不到流");
  // 把服务地址记下来给 loadDetail 用（它收不到 params）
  try { Widget.storage.set("serviceBase", b); } catch (e) {}
  var url = b + "/stream?u=" + encodeURIComponent(link);
  var d = await getJson(url);
  if (d.status === "ready" && Array.isArray(d.streams) && d.streams.length) {
    return d.streams.map(function (s) {
      var u = String(s.url || "");
      if (u.charAt(0) === "/") u = b + u;
      return {
        name: s.name || "云端",
        url: freshPlayUrl(u),
        description: s.description || "",
        behaviorHints: s.behaviorHints || {},
      };
    });
  }
  // 非 ready 恢复 v1.3.1 的 throw（v1.3.2 的占位流卡已回滚：Rex 不渲染
  // url:"" 的流卡，没下过的片还是显示“暂无可用资源”，占位卡等于没加）。
  if (d.status) throw new Error(statusCard(d));
  throw new Error("服务没给出流。");
}
