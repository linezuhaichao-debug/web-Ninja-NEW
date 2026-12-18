# 忍战 · 月下召集　10k.1 召集结果与转盘记录

先打开 [原稿对比册](compare.html)。左侧是 05 版原稿对应的一栏，右侧是独立资源排出的手机画面。方向键切屏，点图放大。“只看安全区”默认开启，390 × 844 去掉上下 47 和 34 像素，显示 390 × 763。关闭后可看全屏。360 × 640 保留整屏。两侧等宽，按各自比例显示。

[分层试装](index.html) 可隐藏单种 PNG、文字、浮层，查看按压、热区、灰度和转盘净台。召集页可以分别按两块吊牌或下拉红球。试装仅用于检查构图和资源状态。未修改游戏功能、数值或动作时序。

## 10k.1 召集结果与转盘记录

[试滑奖励](index.html#12L) · [八线全中 80 抽](index.html?spin=1#12L) · [回看记录](index.html#12R) · [原稿与试装](compare.html#12L)

- 12L 的消耗说明、完整九宫格、连线名和奖励共用一个纵向滚动区域。按住任意一处上下拖动，或用鼠标滚轮。顶部标题与底部按钮保持固定。横、竖、斜共用同一线宽。12C 同样显示完整未命中盘面。
- 12R 可连续滚动最近 60 盘。点记录看该盘的逐线抽取明细，返回时保留滚动位置。记录卡最多放四种图标，超出时在第四格显示剩余种数。13L 采用同一套格子坐标举例。
- [整块内容滑动前后](Proof/spin-overview.png) · [八种方向](Proof/spin-directions.png) · [容量测试](Proof/spin-capacity.png) · [检查结果](Proof/spin-check.json)。试装数据由仓库 game.js 中的 draw 生成，包含指定盘面的边界样例。没有读取玩家存档，也没有改变游戏功能。
- [逐屏对比](compare.html#12R) 在 12L、12R 的右侧嵌入可滑动试装。静态 PNG 和 JPG 展示初始位置，更多状态请打开分层试装选择盘面。

## 10j 战果与秘卷空状态

- [胜利与败北](Proof/results.png) · [铁壁与尚未习得](Proof/empty-book.png) · [双尺寸检查](Proof/recap-check.json)
- 11L、11R 共用月牙关卡牌、两行战绩和底板。战果美术字、墨底和人物分层。战绩保留正体数字。胜利页显示四格奖励，各自有图标、名称与数量。败北页的剩余生命按同一比例控制进度和数字。
- 10R 白狐与摊开的卷册共用一张插画，墨底、中文、左右引线和按钮分别拼装。09R 原稿中铁壁右侧留白，此版补入可单独隐藏的盾纹，便于与其余三行统一。

## 10i 秘卷与禁术

- [三页并排试装](Proof/tomes.png) · [本局秘卷原稿对照](Proof/Pairs/09R.jpg) · [普通秘卷原稿对照](Proof/Pairs/10L.jpg) · [禁术原稿对照](Proof/Pairs/10C.jpg)
- 09R、10L、10C 共用卷名签、底纸、图标和效果说明。09R 直接打开时展示四卷。从 10C 点击底部按钮查看当时已学的 [余烬与铁壁](Proof/tomes-two.png)。10L 尚未选择，点击后显示 10R。点击继续战斗返回原来的选择页面。
- Demo 第 3 波结束后从禁术中选一卷。10C 保留原稿红金标题，三项仍使用普通秘卷的列表样式。核对源为 battle.js 的 scrollBook、FORBIDDEN_WAVE 和 draft。未改变战斗规则。
- [共用条目检查](Proof/tomes-check.json) 核对两种屏宽下的条目边界、图层、数值颜色与入口对应的已学数量。

## 10h 战斗说明、调整阵容与数字

- [09C 战斗说明](Proof/Pairs/09C.jpg) 用 27 种切图重组暂停页。09L 和 09C 共用关卡底牌、选中页签和普通页签。三组图示独立排布，文字、头像和特效可分开隐藏。
- [07R 阵容局部](Proof/formation.png) 中选中勾、出战角色和站位同步显示。可从 07C 的前三个头像进入相应站位。
- [数字对照](Proof/numbers.png) 使用 [直立粗体子集](Fonts/MoonriseNumerals-Bold.ttf)，前端离线内嵌。重新生成子集时执行 `python Source/number-font.py 路径/NotoSansSC-VF.ttf`。使用已有 TTF 时可跳过。
- [字体与阵容检查](Proof/numbers-check.json) 核对两种屏宽下 96 个视图中的常规数字、36 组角色和站位组合、两套战斗说明图示。

## 10g 关卡、出战与战斗

[三屏拼装](Proof/journey.png) · [关卡列表](Proof/Pairs/07L.jpg) · [出战小队](Proof/Pairs/07C.jpg) · [战斗三态](Proof/action.png) · [灰度检查](Proof/journey-gray.png)

- 07L 货币栏下方直接列六关。左侧米白笔刷承载四字关卡名，右侧显示寺院、渡船、鸟居、长廊或城楼。场景不含字、状态、外框，已通关、当前、未解锁使用不同图形。
- 07C 卷首墨底、赤鬼朱签、队伍和奖励两组云纹、战力笔刷、金剑与文字分别绘制。特写中的赤鬼和简洁蓝天共用一张插画。
- 08L、08C、08R 重新安排队伍、敌人和出招位置。保留独立波次与连击字，恢复顶部金剑、前排警示环、轮次标志和能量分段。战场是静态演示，没有改变游戏时序。
- 原始设计稿是合成图。使用内置 image_gen 参考 07L、07C、08C 重绘了无字关卡横景、首领特写、伏兵姿态与正面头像。构图按原稿校对，局部细节存在差异。[提示词](Source/journey-prompts.json) 和 [切图脚本](Source/journey.cjs) 可追溯来源。在工程中使用各张独立 PNG。

## 10g 通用顶栏与忍具

- [原稿、10f 与 10h 顶栏](Proof/utility.png) · [控件引用](utility.json)。返回与放大统一使用 utilityHeader。通灵兽和忍具装配共用纯图标档，忍者详情保留带文字档，立绘浏览保留全屏图标。
- [选择武器](Proof/compare-05C.png) · [转移忍具](Proof/compare-05R.png)。武器列表的红色强化值与名称分开。转移页独立放置折扇、金边名牌、头像、朱红箭头和笔刷提示。
- [忍具养成](Proof/compare-06C.png) · [确认强化](Proof/compare-06R.png) · [切换选中材料](index.html#06R)。标题居中，强化值单独排版，进度和材料分框，材料数量右对齐。确认页复用两段短墨底，保留两行材料的角标、数量和选中勾。
- [专项检查](Proof/assembly-check.json) 覆盖两种屏宽、普通与按下状态、遮罩背后的按钮、转移页间距、武器强化字色和两种材料选择。Proof/change-05C.png、change-05R.png、change-06C.png、change-06R.png 可对照 10f。

## 通灵兽与装配

- [通灵兽对比](Proof/spirit.png) 与 [长星列](Proof/star-length.png)。已获得通灵兽的当前星级在脚下居中，进阶用数字。未获得时，锁定章、威力、技能和按钮分别留出间距。
- [星级试装](index.html#04C) 可切换不同长度。当前通灵兽最高 8 阶，9 和 12 是压力测试。切换仅检查排版，威力、材料及游戏数值不随样例改变。
- [忍具装配对比](Proof/equipment.png) 与 [分层试装](index.html#05L)。返回、放大、武器槽和护具槽可分别检查按下状态。名称和属性数值保留动态文字。
- [检查记录](Proof/polish-check.json) 包含星级排版、锁定页间距、常态和按下态的资源边界。

## 10e 道具数量与消耗

[四屏对比](Proof/costs.png) · [六种用量示例](Proof/cost-states.png) · [切换消耗预览](index.html#03C)。03C、03R、04C、06C 共用一套用量排版。03C、03R 与 04C 名称和数量靠左，06C 名称靠左、数量靠右。拥有量不足时为红色，足够时为绿色，分隔线与消耗量用黑色。分层试装右侧可查看完整数量，手机上在画面下方查看。

## 10d 忍者等级

[升级对比](Proof/level.png) · [原稿与实装](compare.html#03C) · [独立图层](index.html#03C)。详情、升级、进阶共用放大的等级签。升级页的金色双上箭头与双剑、红心对齐，首行显示当前等级和下一级。两种屏幕的列对齐检查见 Proof/type-check.json 的 levelCheck。

## 10c 文字和间距

[前后对比](Proof/typography.png) · [文字规范](文字规范.md)。动态标题、姓名、按钮改用系统楷体。货币栏统一分配数值宽度，角色顶部重复姓名已经去掉。系统字库不同，浏览器里的实时文字会有差异。

## 10b 养成与战斗

- [养成对照](Proof/characters.png) 使用装配页的双剑和红心。通灵兽选中签高于普通签，三星进四星。出战和进阶按钮从宽 744 改为 676。
- [开波](index.html#08L) 可选择第一至第四波或首领战。[连击](index.html#08C) 输入 0 至 9 的任意一至四位组合。[觉醒](index.html#08R) 支持切换三种转动消耗。三个界面都可按住转动键检查文字与数量位置。
- [美术字](Proof/type.png) · [战斗试装](Proof/action.png) · [组合说明](组合说明.md) · [参数](combat.json)

## 对照资料

- [逐屏核对表](Proof/checklist.csv) 按 01 至 17 记录 48 个页面的原稿来源、分栏、改动和对应大图。
- [并排对比](Proof/Pairs) 和 [原稿分栏](Proof/Original) 仅用于校对。01 单幅，11 左右双幅，其他原板左中右各一幅。
- [390 长屏](Proof/390) 和 [360 短屏](Proof/360) 是 2 倍像素 PNG，分别为 780 × 1688、720 × 1280。
- [背包装配与出战](Proof/focus.png) · [通灵兽和忍具](Proof/detail.png) · [关卡与战斗](Proof/battle.png) · [记录和资源](Proof/extras.png)
- [养成页签](Proof/growth.png) · [净台和转动键](Proof/layers.png) · [状态检查](Proof/states.png) · [精修切图索引](Proof/atlas.png)

## 变更与保留

| 范围 | 本版处理 |
| --- | --- |
| 01、12、13 | 保留 07 净柜及独立活动件和 09 记录、概率底板。修正倍率键、未连线格底、连线路径、印刷标记与柜顶比例。 |
| 02 至 06 | 图鉴近景、背包双层货架、白焰和赤影、装配区、忍具选择与强化独立制作。沿用四枚养成页签和小尺寸操作键。 |
| 07 至 11 | 关卡条、出战卷轴、换人窗、木桥战场、转动底座、暂停屋檐和两种秘卷框分开。保留胜负页操作键。 |
| 14 至 17 | 修正开关、资源双键、选择绘马与缺券提示。更新加载立绘、白焰立绘、满级披风和状态章。 |

原稿用来校对构图、层级和形制。角色姿势、技能图标、笔刷字、纹样及局部示例数字与原稿仍有差异。图鉴和列表会根据屏高裁切插画或调整行距。比较时应在真实手机尺寸下看，不按像素重叠评分。

## 检查与复现

- [资源清单](index.csv) 包含 443 张 PNG。沿用 10j 的全部切图。默认画面合计引用 328 种，其余为按下、开关或备用。40 张召集原始切图按字节核对。
- [控件尺寸](Proof/control-sizes.csv) 记录常用按钮、页签的实际显示尺寸。每个列出的底图最多三档。宽度基准为 1080，尺寸与导出像素分开。
- [绘制比例](Proof/key-ratios.csv) 区分完整图、分段端部、九切角和可变中段。比例检查不评价画风、图标语义或文字字形。柜体保留分段适配，满屏背景与头像允许裁切。
- [热区](Proof/hits.csv) 记录 96 张画面的 528 个区域。检查范围为安全区域、互不相交与最短边 144 设计单位，在 360 宽时为 48 CSS 像素。
- [Unity 接入说明](Unity.md) 和 [导入记录](Proof/unity-results.csv) 记录切图、轴心、边框与 UGUI 网格检查。此处手机界面由浏览器拼装，未做 Unity 场景和真机验收。

直接打开 HTML 无需开发环境。要重新导出时，在本目录使用原仓库的 Node、Chrome 和 .test 下的 playwright-core。Source/Base/refit.json 冻结 09 资源索引，Source/match-prompts.json 与 Source/detail-prompts.json 记录两轮参考与美术提示。以下命令按顺序运行。重做原稿对照时还需要同级 05-moonrise 文件夹。

```powershell
node Source/match.cjs
node Source/spins.cjs
node Source/proof.cjs
node Source/ratios.cjs
node Source/build.cjs
node Source/check.cjs
node Source/boards.cjs
node Source/review.cjs
node Source/gallery-check.cjs
node Source/combat-check.cjs
node Source/type-check.cjs
node Source/cost-check.cjs
node Source/polish-check.cjs
node Source/assembly-check.cjs
node Source/detail-boards.cjs
node Source/journey-check.cjs
node Source/numbers-check.cjs
node Source/restore-boards.cjs
node Source/tomes-check.cjs
node Source/recap-check.cjs
node Source/spin-check.cjs
& ./Source/audit.ps1
python Source/pack.py
```

Source/audit.ps1 使用本机 Unity 2022.3.62f2 创建隔离检查工程。打包使用同级 07-summon 和 output 里的 NinjaWars-Moonrise-10-Unity.zip 作基线。项目级检查在仓库根目录执行 `node test-art.cjs`。
