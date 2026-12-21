/** 图鉴数据按原编号索引。赤鬼和夜叉不进入可抽取池，宠物 7 的排列保持在最后。 */
export const heroes: [string, string, string, string, number, number][] = [
  ['赤影', '强攻', '焰雨阵', '火焰苦无攻击一行敌人，造成攻击力 200% 的伤害。', 43, 168],
  ['雪樱', '治疗', '樱吹雪', '为全队每人恢复相当于雪樱攻击力 125% 的生命。', 29, 166],
  ['岩藏', '守护', '不动阵', '对一行敌人造成攻击力 100% 的伤害。全队减伤 65%，持续 3 秒。', 26, 265],
  ['夜蝶', '奇袭', '蝶毒', '使一行敌人受到的伤害提高 45%，持续 4 秒，并对其造成攻击力 140% 的伤害。', 36, 174],
  ['雷牙', '爆发', '落雷', '对一行敌人造成攻击力 180% 的伤害。目标生命不高于一半时提高至 280%。', 46, 143],
  ['空山', '辅助', '明镜', '全队攻击提高 35%，持续 4 秒，并对一行敌人造成攻击力 100% 的伤害。', 31, 195],
];
export const pets: [string, string, string, number][] = [
  ['太鼓狸', '火鼓', '敲响太鼓，火浪对一行敌人造成威力 100% 的伤害。', 180],
  ['稻荷狐', '狐火', '摇响金铃，狐火对一行敌人造成威力 100% 的伤害。', 105],
  ['雪狛', '冰封', '对一行敌人造成威力 100% 的伤害，并冰封 3 秒。', 48],
  ['蛙仙', '灵雨', '唤来药雨，为全队每人恢复相当于蛙仙威力 100% 的生命。', 64],
  ['镰鼬', '风切', '双镰对一行敌人造成威力 100% 的伤害，获得 35 点查克拉。', 82],
];
export const gear: [string, string, number][] = [
  ['风魔手里剑', '武器', 9],
  ['赤胴甲', '护具', 45],
  ['翠竹扇', '武器', 12],
  ['鸣雷刀', '武器', 16],
  ['幽月双镰', '武器', 21],
  ['天焰凤枪', '武器', 28],
  ['青枫披风', '护具', 60],
  ['霜华兜', '护具', 80],
  ['鬼面护腕', '护具', 105],
  ['金凰战甲', '护具', 140],
];
// Keep the original inventory keys and pet IDs 8–11. Bosses aren't saved.
/** @param id 通灵兽图鉴编号。@returns 名称、招式、说明和基础威力。 */
export const petInfo = (id: number) => pets[id - 7];
export const scrollId = 12 + gear.length;
export const nightBoss = scrollId + 1;
export const stoneId = nightBoss + 1;
export const ids = [
  [0, 1, 2, 3, 4, 5],
  [8, 9, 10, 11, 7],
  [12, 13, 14, 18, 15, 19, 16, 20, 17, 21],
];
export const names = [
  ...heroes.map((h) => h[0]),
  '赤鬼',
  ...pets.map((p) => p[0]),
  ...gear.map((g) => g[0]),
  '修行卷轴',
  '夜叉',
  '强化石',
];
export const chapter = ['月下山道', '枫林古寺', '迷雾渡口', '赤焰山门', '幽影回廊', '天守之巅'];
export const stages = chapter.map((name, i) => ({
  name,

  atk: [42, 60, 78, 96, 114, 126][i],
  boss: i % 2 ? nightBoss : 6,
}));
// 忍者星级与通灵兽阶级共用上限，保留存档原有的 star 和 rank 字段。
export const maxCharacterStars = 8;
export const maxGearStars = 5;
export const maxGearLevel = 12;
// Each winning line determines one category, including a line of three wilds.
export const WILD = 3;
export const symbolOdds = [32, 32, 32, 4];
export const qualityNames = ['白', '绿', '蓝', '紫', '橙'];
export const qualityOdds = [54, 24, 12, 8, 2];
// Tier by catalog ID, never by the key of an inventory copy.
export const quality = [
  0,
  1,
  0,
  2,
  3,
  4, // heroes
  null,
  4,
  0,
  1,
  2,
  3, // boss and five contracts
  0,
  0,
  1,
  2,
  3,
  4,
  1,
  2,
  3,
  4, // gear
];
export const itemOdds = ids.map((pool) =>
  pool.map((id) => {
    const tier = quality[id]!;
    return qualityOdds[tier] / pool.filter((other) => quality[other] === tier).length;
  }),
);
