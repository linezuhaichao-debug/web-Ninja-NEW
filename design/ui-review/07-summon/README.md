# 月下召集 · 07 召集界面分层试装

[离线预览](index.html)　·　[手机合成](Proof/phone-pair.png)　·　[净柜体](Unity/Assets/MoonriseSummon/Cabinet/cabinet.clean.png)　·　[拆件图板](Proof/parts.png)　·　[动作对照](Proof/states.png)　·　[切图坐标](index.csv)

直接用浏览器打开 index.html，按住任一吊牌或下拉红球，松手复位。下方按钮与滑条可以定格，勾选框控制分层显隐。默认手机图与定格图都从 40 个 PNG 合成。原画和补画只用于制作，预览不读取源柜体、整屏截图或任何外部网络资源。预览不含抽卡、概率、奖励、消耗和存档逻辑。

## Unity 交付

将 Unity/Assets 下的 MoonriseSummon 文件夹及同级 .meta 一起复制进目标项目 Assets。保留 .meta 中的 GUID 和枢轴。只有此目录需要导入。40 个 Sprite 全部按 Single、100 PPU、Full Rect、sRGB、Bilinear、Clamp 导入。只读、关闭 Mip Maps，默认无损，实际平台压缩另测。新包自带 15 张公共图，已有上一版 MoonriseUI 的项目可用同 ID 旧图代替 Shared，避免重复收录。

| 目录 | 数量 | 拆分方式 |
|---|---:|---|
| Cabinet | 2 | 干净柜体和独立灯笼。静态青瓦、月扣、柜脚、金匾保留在柜体 |
| Pendants | 8 | pool 左牌和 daily 右牌，各自有 plate 空牌、icon 图案、cord 绳扣、shine 按压高光 |
| Lever | 6 | socket 空滑槽、axle 滚筒、guard 轴套前片、stop 铆钉遮片、arm 金杆、ball 红球 |
| Screen | 9 | 格底、两种倍率键、选中勾、导航底台、资源栏、头像环、设置环和加号 |
| Shared | 15 | 山城、召集双人插画、头像、货币、设置、盘面与导航图标 |

## 对位和动作

- 设计画板为 1254 × 1254。index.csv 中 Cabinet、Pendants 和 Lever 的坐标以左上为原点，X 向右，Y 向下。Unity pivot 为左下原点的归一化值。还原原画板时，父级锚点取左上，子件 sizeDelta 取图宽高，anchoredPosition 用「锚点 X，负锚点 Y」。其余两目录按界面布局放置，0、0 表示局部图框起点。层级从小到大绘制，shine 默认关闭，百分比文字、倍率及余额独立排版。
- 每个吊牌占一个独立父节点。左绳挂点 (206,201)，右绳挂点 (1046,201)，绳孔 (177,316) 和 (1077,316)。从后向前为牌面、图案、绳扣、高光。按住时分别绕挂点摆动约 4.3°，牌面和图案围绕绳孔缩至 91.7%，下沉 6 U，绳长补偿位移。热区固定。左牌对应概率与记录，右牌对应补给与任务。
- 拉杆总成以 (1071,802) 为旋转中心。固定底槽在后，滚筒在槽上，杆在滚筒前、轴套后，球头置于杆前。前铆钉遮盖边缘。杆底图自身锚点 (1071,766) 与轴心有 36 px 偏移，安装在轴心父节点下。红球中心从 (1087,570) 到 (1097,954)。行程经过轴心时杆缩入球下，再向下伸出。球头只平移和等比缩放，不翻转高光。预览沿用原 Demo 的 45% 示意线，松手复位。关闭动效时直接回到初始位置。
- 参考宽 1080 U，按安全高 2100 U 分为长短档。为保留精修构图，柜体以 780 宽量尺中的 9、204、302、405、524、765 为分段线，换算成源图行号时乘以 1254/780。手机视图的切段映射、按压层级及拉杆投影见 Source/assemble.js，热区和两端坐标见 Proof/geometry.json。预览中的软阴影、发光、星点与文本为合成层。月扣和木框是固定装饰。

## 验证与再导出

- 在独立 Unity 2022.3.62f2 工程中核对 40 件图的尺寸、枢轴和 uGUI 网格。详见 Proof/unity-results.csv。浏览器验证了七组布局，并在 390 × 844、360 × 640 和桌面视口实际模拟按住、下拉、释放和隐藏，见 Proof/interaction.json。尚未做真机测试。交付范围为贴图、定位数据与试装页，没有制作 Unity 预制体。
- Source/cab.png 是 06 版输入，restore、blank、rail 是补画稿。独立切图通过 Source/split.cjs 的路径和遮罩导出，覆盖区域保留手绘高光。可见像素尽量沿用原图，补画处及切图边缘与旧稿有细微差异。
- 安装 Node、Chrome 和 playwright-core 后，在当前文件夹运行 node Source/split.cjs、node Source/proof.cjs、node Source/pack-preview.cjs。若改了图片尺寸或锚点，在单独的测试工程中按上述路径放置素材，将 sprites.json 放工程根目录、Source/MoonAudit.cs 放 Assets/Editor，再执行 MoonAudit.Run，取回 .meta 和 unity-results.csv。最后执行 node Source/check.cjs。测试脚本无需进入游戏工程。
