# 转个忍者 09　Unity 美术接入

**已用 08 版的项目**可用 Delta 增量包，按原路径合并 Assets，保留各目录原有内容。新增 33 张 PNG、33 个对应的 .meta 和 Marks 文件夹的 .meta。另有四份旧按钮的 .meta 更新，清除了之前过大的九切边界，原 GUID 保持不变。不要直接删除旧文件夹。**新工程**使用 Unity 全量包，或使用 Complete 包里的 Unity/Assets。三种包任选其一。

## 按钮替换表

Unity 的 Image 选 Simple，勾选 Preserve Aspect。根据父节点的排版尺寸摆放，保持整张贴图的长宽比。不要继续沿用 08 版的 Sliced 设置。把文字放在单独的 TMP 子节点。按压只作用于图和字的共同父节点，交互热区保持原尺寸。旧工程若已有界面预制体，还要按下表替换对应 Sprite 引用。

| 使用位置 | 资源 ID | 参考尺寸 U |
| --- | --- | --- |
| 详情、升级、进阶、装配 | tab.four.idle、tab.four.active | 244 × 146、244 × 166，选中尖角向下 |
| 两栏页签 | art.idle、art.active | 宽 404，顶边对齐 |
| 养成、卸下、转移／替换 | mini.jade、mini.red、mini.sun | 216 × 116，居中另留 216 × 144 热区 |
| 胜利返回、挑战下一关 | art.jade、art.goldedge | 宽 396、587 |
| 败北返回、培养、再战 | mid.jade、mid.jade、finish.again | 宽 312、312、422 |
| 记录与返场结果 | art.ledger、art.pout、art.prizeframe、art.winners | 先铺纸框，再放角色、标题、记录和奖励 |
| 概率、补给、任务 | art.chance、art.welcome、art.summoncta | 共用长框。关闭键、连线示例、领取键另放 |
| 资料、设置、货币 | art.profilebox、art.walletbox、art.ruby、art.voucher | 独立标题文字、关闭键、图标及交互件 |

文件位于 Assets/MoonriseArt 及其子目录。index.csv 路径以完整包为准，单独的 Unity 包或增量包去掉路径开头 Unity/ 即可。增量包中索引列出合并后的全部资源。

## 排版和导入

- 宽度基准 1080 U。以左上角为起点，热区至少 144 U。图标按最大尺寸母稿等比缩放。Proof/hits.csv 和 Proof/layout.json 提供两种手机尺寸的位置。
- 长框只在中段空白纸面调高。Source/layout.js 的 parchment 函数按分段绘制，保留匾额、两侧饰件和底座比例。可在 Unity 分成上中下三个区域实现。固定装饰如月牙、绳结和框体合在一起，可交互的关闭、选择和领奖键独立。
- sprites.json 给出贴图尺寸、归一化轴心与九切边界。unityBorder 顺序为左、下、右、上，空数组代表整图绘制。导入设置为 Single、Full Rect、100 PPU、sRGB、Bilinear、Clamp、关闭 Mipmap、无压缩。
- Proof/key-ratios.csv 检查 17 张相关按钮和页签在 96 屏的实际绘制。Proof/unity-results.csv 是 Unity 2022.3.62f2 的导入和网格报告。交付为 Sprite 与排版示例，未制作 Prefab 或游戏业务脚本。
