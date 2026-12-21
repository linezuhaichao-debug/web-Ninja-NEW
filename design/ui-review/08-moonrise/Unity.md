# 转个忍者　08 Unity 美术包

把 Assets 下的 MoonriseArt、MoonriseSummon、MoonriseUI 目录与同名 .meta 一起放入项目 Assets。若已有 07 或第一轮 UI 包，请沿用同路径同 GUID 资源，避免重复复制。资源清单 index.csv 的路径以完整验收包为准，单独 Unity 包去掉路径开头的 Unity/ 即可定位。

共 191 张 PNG。MoonriseArt 提供本轮 49 张精修件，MoonriseSummon 保留 07 的 40 张原切图，MoonriseUI 复用 102 张图标、状态和场景资源。主按钮、转动键、槽框、页签和出战标记都不带可变文字。需由项目分别挂接文字、计次、交互、选中和禁用状态。

- sprites.json 记录原图像素和 Unity 轴心，九切顺序为左、下、右、上。类别和文件名对应 Assets/{pack}/{category}/{file}。
- Proof/screen-list.csv 记录默认画面用图。Proof/hits.csv 和 Proof/layout.json 以 1080 U 宽、左上角为原点。短屏检查 360 × 640，全面屏检查 390 × 844，后者预留顶部 47、底部 34 CSS 像素。热区最小 144 U。
- Proof/unity-results.csv 为 Unity 2022.3.62f2 导入检查结果。每张 Sprite 保留 100 PPU、Full Rect、sRGB 和无压缩设置。游戏端图集与平台压缩需另行配置。
- 当前为美术资源包，不包含 Prefab 或业务逻辑。完整包另含两档拼装图、本地预览和切图母稿。
