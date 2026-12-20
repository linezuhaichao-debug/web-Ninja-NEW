# 忍战 · 月下召集　手机 UI 美术资源包 01

[打开离线目录](index.html)　·　[弹窗复用](index.html#Dialogs)　·　[资源清单](Manifest/index.csv)

「弹窗复用」按用途展示 Web 游戏的浮层实机。点击可查看共用底图的其他弹窗。全屏详情、战报和短提示见逐屏索引。更新游戏弹窗后，在仓库根目录运行 `node tools/ui-review/dialogs.cjs` 重拍，再运行 `node design/ui-kit/src/catalog.cjs` 和 `node tools/wiki/build.cjs`。截图与底图对应关系放在 `Proof/Dialogs/`。早期拼装样张和复用示意仍保留在 `Proof/`。

本批交付 163 张独立 PNG。预览采用真实导出的控件，人物动作示意取自项目已有战斗骨骼。保留手机竖屏、正面九格召集、侧视战斗和单排三格。没有替换 Demo 的资源、界面或逻辑。没有制作场景、预制体、运行脚本或 TMP 字库。表中的 48 屏编号用于追溯用途，拼装样张只覆盖代表页面。

| 目录 | 件数 | 用途 |
|---|---:|---|
| [Common](Proof/Common.png) | 24 | 主按钮、切角操作、纯文字页签、圆钮、开关、HUD、标题、双底板、月扣和穗子 |
| [Icons](Proof/Icons.png) | 71 | 头像、技能、盘面、货币、导航、忍具、工具和状态标志 |
| [Special](Proof/Special.png) | 44 | 召集柜、战斗台、倍率和转动键、卡框、进度槽、预警与觉醒分层 |
| [Scenes](Proof/Scenes.png) | 24 | 7 张全屏空景、6 张关卡横幅、11 张透明插画与前景 |

## 交给 Unity

1. 解压后仅将 Unity/Assets 下的 MoonriseUI 文件夹和同级 MoonriseUI.meta 复制进项目 Assets。保留全部 .meta，升级时按原路径覆盖同 ID。源图、SVG、检验脚本和预览都在 Assets 之外。
2. 在 Unity 2022.3.62f2 的独立工程导入。Single、100 PPU、sRGB、Full Rect、Bilinear、Clamp、关闭 Mip Maps 和读写。以无损导入作对照，最大边上限 4096。大背景按需加载，避免整套常驻。建议小图集关闭旋转和紧密重排，间隔 4 px，九切不裁边。设备压缩和图集打包留给目标工程实测。
3. 参考竖屏画布 1080 × 1920，Canvas Scaler 用 Scale With Screen Size，Match 取 0。以实际安全宽高排版。顶底热区留在安全区内，背景和非交互装饰允许延伸。短标签 36 U、正文 42 U 起，交互热区至少 144 × 144 U。到设备上再核对 44 pt / 48 dp，避免相邻热区叠压。图案、状态、文字分层，功能文案用 TMP，唯一题字特例是 scene.logo。
4. 42 张九切片用 Image / Sliced 并填充中心。美术切线按左上右下，Unity Border 按左下右上。其他图标使用 Simple 并保持比例。Manifest/index.csv 可按参考屏、ID、规格和来源筛选。Manifest/sprites.json 记录逐件锚点、文字边距、档位、哈希。Manifest/parts.json 将原规范中的组合项拆成独立子件，保留父项映射。
5. 主按钮 M、L 两档，行内操作 S、M、L 三档。文字页签四栏用 240 × 156、双栏用 432 × 144。详情、升级、进阶、装配共用 btn.tab.idle、btn.tab.active 和独立 btn.tab.point。选中态用金底深字和下尖，不添加图标。常规按下反馈可使用相同母版轻微压暗，禁用用 locked 或另叠锁。纸底 panel.dialog.paper 的切线四边均为 54 px，标题、月扣、穗子、关闭键和操作按钮分开布置。

## 拼装及编号

- 召集按 01。由后向前使用 bg.summon、scene.duo、slot.cabinet、scene.eaves、deco.crest、deco.moon。青瓦另有可编辑的 slot.roof 方案，二选一。柜体从源图顶部 100 到 751 px 之间适配盘面高度，下层单独适配倍率和消耗区。九格由 slot.cell.paper 重用，顺序为狐面 / 手里剑 / 忍者，忍者 / 星 / 狐面，手里剑 / 忍者 / 手里剑。连线和勾独立。球头、握杆、滑槽分层。导航从左到右复用 symbol.ninja、nav.fox、nav.summon、nav.bag、nav.battle。
- 战斗按 08。远景 bg.river 叠 scene.bridge，桥面落在可见战场约 56% 高处，桥板下段补到控制台后。桥面是唯一刻意延伸到画布侧边的透明件。完整日景 bg.field 适合静态底图，与分层方案二选一。结算用日景或 bg.dusk 再叠 scene.victory 或 scene.defeat。战斗底台按安全高 2100 U 分成 648 / 780 两档。每格独立套 slot.battle.frame，当前叠三角，已用叠斜线。血条填充以遮罩控制可见长度。预警用红条、叹号和文字，灰度样张见 Proof/gray360.png 和 gray390.png。
- 关卡 01–06 顺序是月下山道、枫林古寺、迷雾渡口、赤焰山门、幽影回廊、天守之巅。全屏底图复用山城，横幅按 1024 × 256 裁入关卡框。载入复用山城、屋檐，另叠飞跃人物、标志和进度条。收藏、背包、详情分别用 bg.collection、bg.bag 和 bg.profile。
- face.00–11 顺序为赤影、雪樱、岩藏、夜蝶、雷牙、空山、赤鬼、炎虎、白焰、霜狼、青岚、金羽。技能按角色 ID 命名，原图集的技能格 6–10 对应 08、09、10、11、07。skill.arcane 是保留图案。头像和满版技能保留彩底，透明圆角，外框另叠。
- item.12–22 依次是风魔手里剑、赤胴甲、翠竹扇、鸣雷刀、幽月双镰、天焰凤枪、青枫披风、霜华兜、鬼面护腕、金凰战甲、修行卷轴。item.jade 是备用勾玉，无存档 ID。货币、符号和导航复用 badges 原图。常规透明图标四边至少留 5%，头像、满版技能和定位框体使用独立规则。

## 画质与复验边界

全屏空景的原图为 841 × 1870，按中心铺满方式裁切放大至 1440 × 3360。部分图标也由原图集采样到规范尺寸。导出规格不等于原生细节。详见清单的来源列，原始文件尺寸指整张图集或原图。源包保留 22 张插画原图与绘图提示词，87 份可编辑 SVG，PNG 插画为单层原稿。局部高光、材料色和插画存在扩展色，界面以 art.js 的色板为基础。

- 首批 24 件在 Unity 内运行 59 次网格检查后才扩展。全批 163 件经过 341 次 uGUI 网格检查，并核对导入尺寸、锚点、边界和唯一 GUID。记录在 Proof/phase1.csv 与 Proof/unity-results.csv。
- 独立静态拼装稿在 Chromium 中验证 4 个页面 × 8 种屏幕和安全区组合。Proof/layout.json 记录 248 个样张热区与边界。该记录用于复核布局，不能替代 Unity 真机触控、字体、显存和压缩验证。Demo 另跑 test-art、test-workshop 和 test-field，覆盖原工程。
- 美术源包解压后保留目录结构。使用 Node、Chrome、playwright-core、Python 和 Pillow，在 design/ui-kit 中执行 node src/build.cjs full、python src/check.py、node src/proof.cjs、node src/proof.cjs mobile、node src/catalog.cjs。新增 ID 时需先在独立 Unity 工程内导入，复制 src/MoonAudit.cs 到临时工程 Assets/Editor，放置 Manifest/sprites.json 到工程根，执行 MoonAudit.Run，再回收 .meta 和 unity-results.csv。不要在正式工程直接运行审查脚本，它会设置导入参数。
