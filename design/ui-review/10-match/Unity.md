# 10k.1 版 UI 资源接入

在完整工程资料内使用 Unity/Assets。独立 Unity 包、10k.1 增量包已把 Assets 放在压缩包根目录。保留 PNG 与相邻的 .meta 一起导入。增量包用于已导入 10 资源的项目，仅补入新增或有差异的文件，独立使用选完整 Unity 包。资源包不含可运行场景、预制体或业务脚本。

| 目录 | PNG | 用途 |
| --- | ---: | --- |
| MoonriseSummon | 40 | 净柜、独立吊牌、拉杆、转盘与导航 |
| MoonriseUI | 102 | 通用图标、状态和场景 |
| MoonriseArt | 301 | 角色、外框、纸面、装饰、按钮、页签等 |

[美术字与数字组合说明](组合说明.md) 列出波次、连击、觉醒、转动与属性图标的资源名和排版参数。连击数字和备用波次请同时查阅 combat.json 与 Proof/battle-variants.json。

## 导入和排版

数字字体在 Fonts/MoonriseNumerals-Bold.ttf，授权见 Fonts/OFL.txt。将 TTF 放入项目，创建 TMP 字体资产用于数字，中文另设回退。验收记录覆盖 PNG 和 UGUI 网格。字体排版以浏览器试装为准，尚未在 Unity 真机中验证。

[文字与间距](文字规范.md) 列出了动态标签排版、字体回退、货币栏尺寸和校验范围。10k.1 沿用 10j 的全部 PNG 与 GUID。转盘结果、记录的坐标和滚动规则见组合说明。Details 包含 117 张装配、通灵兽、强化、顶栏、关卡与战斗相关切图，可配合 10f 使用。导入后按 utility.json 和组合说明更新引用，detail.back 现在只含底图，箭头独立引用 mount.arrow。按 Proof/layout.json 中的 costs 读取示例原始整数。将拥有量、斜杠、消耗量分别着色，关闭逐项自动缩字。03C、03R、04C 和 06C 的排版和大数显示规则见文字规范。

- 本批使用 Single Sprite、Full Rect、100 PPU、sRGB、Clamp、Bilinear、关闭 Mipmap、无压缩。PNG 共 443 张，其中 RGBA 430 张。此配置用于验收，未针对移动端压缩率和显存做实机优化。
- 索引以 sprites.json 的 id、pack、category、file 定位文件。pivot 使用左下归一化坐标，unityBorder 顺序为左、下、右、上。共 23 张带边界数据。Proof/unity-results.csv 记录 443 张导入和 587 次不同尺寸的 UGUI 网格检查。
- 界面在宽度 1080 的逻辑画布上拼装，纵轴从上向下。缩放因子为设备宽度除以 1080。390 × 844 有 47 和 34 CSS 像素上下留白，360 × 640 按完整屏幕排布。不同设备使用实际安全区。底部操作贴安全区，背景延伸到屏幕边缘。
- Proof/layout.json 按宽度和界面编号保存记录。safe 为内容顶边与底边，hits 为控件名、左、上、宽、高。log 每条依次是层级、资源 ID、源矩形四值、目标矩形四值与二维变换矩阵 a b c d e f。letters 为排版抽查数据。日志用于查坐标，蒙版、文字、描边和颜色处理以 Source/layout.js、Source/summon.js 为准。

## 秘卷列表

在 Assets/MoonriseArt/Tomes 中，tome.paper 用 Sliced 模式，边界为 92、80、92、80 像素。卷名签采用 Simple，按原比例显示。三个页面使用同一套切图。卷名、效果、数值、箭头分别挂在条目下。详见组合说明。

## 关卡与战斗

[三屏拼装](Proof/journey.png) · [灰度检查](Proof/journey-gray.png) · [来源与提示词](Source/journey-prompts.json)

- road.scene1 至 road.scene6 在 Backdrop 目录。按参考图顺序横向铺满卡面，保留右侧主体。road.frame 与 road.focus 用 Sliced，四边各 42 px。road.paper 与关卡文字分开，随整行响应按压。
- road.ogre 为完整无字首领特写，使用统一比例居中裁切。不要再次叠加 scene.boss。赤鬼名签、标题与两处卷云分别使用 road.seal、road.brush 和 road.clouds。
- road.pill 使用 39、22、39、22 px 的 LBRT 九切。road.recoil、road.brace、road.rush 为单独敌兵动作图。能量槽底、填充、旋涡分别使用 road.charge、road.glow 和 road.energy。填充按宽度裁切。已用斜线与下一格三角标使用 road.spent 和 road.cursor。

## 防止整块拉伸

1. 按钮、图标、挂件和页签使用等比图。先按 Proof/control-sizes.csv 选择尺寸，文字独立居中。触控热区可以大于可见图。养成四页用 tab.four.active、tab.four.idle，激活态多出下方指针，按上沿定位。
2. 内层纸卡 trim.paper 使用 52 像素四边九切。强化进度、消耗和材料行共用 trim.inset，四边各 44 像素。血条与条目按索引保留四角。大框采用三段处理时，按宽度换算上下端高度，中段吸收余量。关卡包边沿竖向。旧命中框 mark.hit 仅作为备用。转盘中奖线由三格的中心坐标绘制。可从同屏日志中连续的三次源矩形取切线。整块外框使用 Simple 导入时，需要按这三段单独显示。
3. 角色卡面以遮罩裁切。吊牌挂绳、板面、图标、亮片共用挂点。杆座保持固定，臂随拉动投影，红球等比移动。柜体分段转接处以 Source/summon.js 的 band 与 hardware 为准。
4. 新增同类素材先复用现有最大规格，保留外轮廓、左上高光与暗侧厚度。检查两种屏高的默认、按压、禁用、空内容和最长标签状态。正文至少 14 CSS 像素，短标签至少 12，点击区域至少 44 × 44。
