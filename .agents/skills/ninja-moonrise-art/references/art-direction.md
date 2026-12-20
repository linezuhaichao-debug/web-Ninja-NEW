# 晴岚月轮 · 素材对照表

[设计 Wiki](../../../../DesignWiki.html)可搜索原画、提示词、玩法和评审资料。以下按用途选读。同一角色在半身、全屏、动态收藏、实战的构图不同，先确定目标。

## 角色与通灵兽

- **详情与收藏**　[详情分层](../../../../ui/profile.js)的 `characterArt` 指定赤影、稻荷狐的静态原件。[动态立绘](../../../../motion.js)使用[前三人](../../../../assets/moonlegends.png)、[后三人](../../../../assets/moonwanderers.png)、[五兽](../../../../assets/moonspirits.png)。立绘忍者约 7～8 头身，战斗约 3～3.5 头身。至少保留两个剪影特征，脸部无遮挡。
- **忍者和敌人**　看[赤影](../../../../design/moonrise/akakage.png)、[其他五人](../../../../design/moonrise/five-forms.png)、[敌方](../../../../design/moonrise/raid.png)与[分件](../../../../design/moonrise/parts)。赤影保留高马尾、铜护目镜与朱红长巾，雪樱保留白发红花与折扇，岩藏保留双角和厚肩甲。按角色高 100 px 估算，外轮廓约 2 px，遮挡线约 1 px，待机前手与躯干尽量留 3 px。
- **通灵兽**　以[稻荷狐模板](../../../../design/moonrise/通灵兽模板.md)核对四足、铃铛与九尾。其余看[太鼓狸、雪狛](../../../../design/moonrise/shrine.png)和[蛙仙、镰鼬](../../../../design/moonrise/swamp.png)，查[通灵兽提示词](../../../../design/moonrise/通灵兽提示词.txt)。动态立绘按 8、9、10、11、7 排列，末格空。战斗取技能、觉醒两套分件，按体型定掌底、爪尖、尾根或武器挂点。
- **动作**　先看[角色设计与骨骼](../../../../design/moonrise/README.md)和[逐帧动作册](../../../../Moonrise.html)。对照[装配表](../../../../artwork/source.cjs)、[人形](../../../../combatRig.js)、[五兽](../../../../spiritRig.js)。实战时序取 [battle.js](../../../../battle.js) 的 `skillTiming(id)`、`awakeningTiming(id)`。横幅结束起算觉醒，六名忍者各有节奏。独立 Spine 事件可能与最终实战镜头不同。

## 图标、忍具与界面

- **Web**　从[实机对照](../../../../output/Moonrise-Review/index.html)定位，再核对 [ui](../../../../ui) 和 [WebP 切图](../../../../assets/ui)。[召集柜](../../../../ui/summon.css)保留蓝瓦、朱漆、弦月扣与红球摇杆。人物和稻荷狐用 `scene.duo`。倍率用勾号标记。图鉴用绘马，页签用切角，纸面承载信息，标题用毛笔楷书。字体和安全区看 [common.css](../../../../ui/common.css)。
- **设计稿与拆件**　看[召集](../../../../design/ui-review/05-moonrise/01-召集主页.png)、[战斗](../../../../design/ui-review/05-moonrise/08-战斗与觉醒.png)、[装配](../../../../design/ui-review/10-match/Proof/Original/05L.png)，查[原始提示词](../../../../design/ui-review/05-moonrise/绘图提示词.txt)。其余按[48 屏清单](../../../../design/ui-review/10-match/Proof/checklist.csv)找[单屏原稿](../../../../design/ui-review/10-match/Proof/Original)。Unity 试装查[资源清单](../../../../design/ui-review/10-match/index.csv)、[文字规范](../../../../design/ui-review/10-match/文字规范.md)与[接入说明](../../../../design/ui-review/10-match/Unity.md)，保留 ID、GUID、轴心和九切。
- **单件**　一个主体、一个辨识缺口、一个标志。看[忍具养成](../../../../design/ui-review/10-match/Proof/Original/06C.png)。布带画宽褶，漆甲叠压，钢材用雾蓝与石板蓝切面。道具缩至 64 px 看剪影，转盘符号缩至 24 px 看辨识度。保留透明外缘，动态文字与状态另做一层。
- **技能与卷印**　[技能映射](../../../../ui/abilities.js)按角色编号区分技能和觉醒，稻荷狐普通技使用 `detail.spiritfire`。[卷印](../../../../ui/battleSheets.js)先查 `tomeImages`，其余按秘卷 ID 取图。

## 场景与战斗特效

- **空间**　[固定侧视战场](../../../../ui/field.css)用古树框景，雾蓝拉开山谷与瀑布层次，桥面弱化接缝。按 `--bridge-line` 和 [battleView.js](../../../../battleView.js) 的 `spot` 对齐三路脚底。单出背景去掉人物和界面。[大世界地图](../../../../design/war-map/play/art/绘制说明.md)另按俯视原画检查地块、城楼、秘藏与标注留白。
- **层次**　[战斗底板](../../../../ui/battleDeck.js)保留三枚秘卷、一枚禁术、弧形查克拉槽、单行三格和释放顺序。敌方蓄力看脚下红圈，首领重击另有[文字提示](../../../../ui/battleCues.js)。[三种禁术](../../../../design/moonrise/禁术背景提示词.txt)共用[三列图集](../../../../assets/ui/forbidden.realms.webp)，[场景和题字](../../../../forbiddenStage.js)避开重击预警。
- **配色**　通用笔触查 [cinematics.js](../../../../cinematics.js) 的 `inkPalette`、`styleFor`。专属特效再对照[烈火斩](../../../../emberSlash.js)、[岩甲](../../../../stoneArmor.js)、[通灵兽演出](../../../../spirits/stage.js)或[秘卷](../../../../tomeEffects.js)各自的画笔。保留动作接触点和减少动态效果的静态读法。

## 提示词示例

以改绘 [手里剑吊牌图标](../../../../assets/ui/pool.icon.webp) 为例，先看原件与 01 主页。下段描述单件约束，生成时配合技能正文的通用画法。

> 只画一枚正视蓝钢四角手里剑。图一限定外轮廓、中心孔、角度和留边，图二仅参考光线与材质。四片刃面用石板蓝 #485C86 与雾蓝 #93B8CD 分出明暗，左上刃口挑一道收尖的纸白 #FFF2CF 反光，中心孔保持通透。按原件 128 × 126 px 交付透明 PNG。不要吊牌底板、挂绳、文字或场景。
