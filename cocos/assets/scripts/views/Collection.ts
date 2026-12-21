import { director, Director, Mask, Node, sp, UITransform } from 'cc';
import { actor } from '../arena/Squad';
import { ArenaAssets } from '../arena/ArenaAssets';
import { action, gold, ink, jade, label, node, paper, plate } from '../arena/Controls';
import { heroes, ids, names, petInfo, quality } from '../domain/Catalog';
import { skillFactor } from '../domain/battle/Damage';
import { finisher, slotSkill } from '../domain/battle/Reels';
import { equippedItem, gearSlots, gearValue, growthHints, improvement, petValue, stats } from '../domain/Growth';
import { icon, skill } from './Artwork';
import { equip } from './Forge';
import { panel, tap, textAt, tiers, wine } from './Layout';
import type { Page } from './Layout';


/** 觉醒附加效果按角色编号查找，治疗倍率为普通治疗的 3.4 倍。 */
const finisherExtras: Record<number, string> = {
  1: '为全队每人恢复相当于雪樱攻击力 425% 的生命。',
  2: '全队减伤 65%，持续 5 秒。',
  3: '全体敌人受到的伤害提高 45%，持续 6 秒，本次攻击也生效。',
  4: '对生命不高于一半的目标，伤害提高至攻击力的 560%。',
  5: '全队攻击提高 35%，持续 6 秒，本次攻击也生效。',
  9: '冰封全体敌人 4.5 秒。',
  10: '为全队每人恢复相当于蛙仙威力 340% 的生命。',
  11: '获得 55 点查克拉。',
};

/**
 * @param {number} id 角色编号。@param {boolean} big 是否查看觉醒技。
 * @returns {string} 图鉴与战斗暂停页共用的基础效果，不计入本局秘卷和临时增益。
 */
function abilityEffect(id: number, big: boolean) {
  if (!big) return id < 6 ? heroes[id][3] : petInfo(id)[2];
  const stat = id < 6 ? '攻击力' : '威力';
  const rate = Math.round(100 * skillFactor(id, true));
  return `对全体敌人造成${stat} ${rate}% 的伤害。${finisherExtras[id] || ''}`;

}

/** @param p 图鉴页。@param id 角色号。@returns 无，进入完整详情时独立管理立绘分包和各层返回。 */
function detail(p: Page, id: number): void {
  const { art, root, width, height, top, bottom } = p;
  const pet = id >= 7;
  const owned = !!(p.s.roster[id] || p.s.pets[id]);
  const layer = plate(root, 'Profile', width, height, 0, ink);
  layer.on(Node.EventType.TOUCH_START, () => {});
  art.pic(layer, 'profile', 0, 0, width, height);
  const res = new ArenaAssets();
  const stage = node(layer, 'Portrait');
  const controls = node(layer, 'Controls');
  let loading = false, closed = false, full = false;
  let figure: sp.Skeleton | undefined;
  const position = () => {
    const available = top - bottom - (full ? 75 : 365);
    const scale = Math.min(pet ? 0.76 : 0.81, (available + (full ? 0 : 42)) / (pet ? 512 : 1024));
    stage.setScale(scale, scale, 1);
    stage.setPosition(0, full ? (top + bottom) / 2 - (pet ? 256 : 512) * scale : bottom + 277);
  };
  position();
  const load = async () => {
    if (loading || closed) return;
    loading = true;
    try {
      const rigs = await res.skeletons('gallery');
      if (closed) return;
      figure = actor(stage, rigs.get('hero-' + id)!, 'Rig', 0, 0, 1);
      figure.setAnimation(0, 'idle', true);
    } catch {
      if (!closed) {
        const retry = action(layer, 'Retry', '重新加载立绘', 0, top - 139, 193, () => {
          retry.node.parent!.destroy(); load();
        });
      }
    } finally {
      loading = false;
      if (closed) res.release();
    }
  };
  load();
  const focus = () => {
    if (!figure) return;
    figure.setAnimation(0, 'focus', false);
    figure.addAnimation(0, 'idle', true);
  };
  tap(layer, 'Pose', 0, top - 174, 300, 196, focus);
  const zoom = () => {
    full = !full;
    controls.active = !full;
    position();
    enlarge.string = full ? '收起' : '全屏';
    focus();
  };
  action(layer, 'Back', '‹ 返回', -141, top - 33, 91, () => {
    if (full) return zoom();
    if (closed) return;
    closed = true;
    p.navigate(p.tab);
    if (!loading) director.once(Director.EVENT_AFTER_DRAW, () => res.release());
  });
  const enlarge = action(layer, 'Zoom', '全屏', 144, top - 33, 85, zoom);
  let sheet: Node | undefined;
  const render = (mode = 0) => {
    sheet?.destroy();
    const box = sheet = plate(controls, 'Info', 367, 302, bottom + 157, ink, 20);
    const h = p.s.roster[id], beast = p.s.pets[id];
    const level = !owned ? '未获得' : pet ? beast.rank + ' 阶' : 'Lv.' + h.lv + '   ★' + h.star;
    const cap = plate(box, 'Caption', 282, 47, 147, wine, 14);
    label(cap, 'Name', names[id] + '   ' + level, 0, 21, paper);
    const tabs = pet ? ['详情', '进阶', '出战'] : ['详情', '升级', '进阶', '装配'];
    tabs.forEach((name, i) => {
      const n = pet ? 110 : 88;
      action(box, 'Tab' + i, name, (i - (tabs.length - 1) / 2) * n, -114, n - 6, () => {
        if (i > 0 && !owned) return p.toast('请先通过召集获得角色');
        if (pet && i === 2) {
          if (p.s.pet === id) return p.toast('已在出战小队中');
          if (p.confirm({ type: 'deploy', id, slot: 3 })) { render(); p.toast(names[id] + '已出战'); }
          return;
        }
        render(i);
      }, mode === i);
    });
    if (mode === 0) {
      const line = !owned ? '在召集转盘中获得' : pet ? '威力 ' + petValue(p.s, id) + (p.s.pet === id ? '   出战中' : '') :
        heroes[id][1] + '    攻击 ' + stats(p.s, id).atk + '    生命 ' + stats(p.s, id).hp;
      label(box, 'Stats', line, 83, 20, gold);
      for (const big of [false, true]) {
        const tile = tap(box, big ? 'Awaken' : 'Skill', big ? 85 : -85, -9, 161, 120, () => {
          const info = panel(layer, 'Ability', big ? finisher(id) : slotSkill(id), 320);
          art.pic(info.body, skill(id, big), 0, 45, 75, 75);
          textAt(info.body, 'Text', abilityEffect(id, big), 0, -65, 16, paper, 314);
        });
        art.pic(tile, skill(id, big), 0, 16, 74, 74);
        label(tile, 'Title', (big ? '觉醒 · ' : '技能 · ') + (big ? finisher(id) : slotSkill(id)), -43, 16);
      }
    } else if (mode === 3) {
      gearSlots.forEach(({ type, stat }, slot) => {
        const key = equippedItem(p.s, id, slot);
        const tile = tap(box, 'Slot' + slot, slot ? 84 : -84, 18, 150, 161, () =>
          equip(p, layer, id, slot, () => render(3)));
        if (key != null) art.pic(tile, icon(p.s.equips[key].kind), 0, 35, 79, 79);
        label(tile, 'Name', key == null ? type + ' · 空位' : names[p.s.equips[key].kind], -26, 17, gold);
        label(tile, 'Stat', key == null ? '点击装配' : stat + ' +' + gearValue(p.s, key), -56, 16);
      });
    } else {
      const star = mode === 2;
      const q = improvement(p.s, id, star);
      label(box, 'Cost', q.material + '   ' + q.have + ' / ' + q.cost, 89, 19, gold);
      label(box, 'Gold', '铜钱   ' + p.s.gold + ' / ' + q.gold, 53);
      label(box, 'Hint', q.missing || '材料充足', 15, 16, jade);
      action(box, 'Grow', q.title, 0, -38, 191, () => {
        if (q.missing) return p.toast(q.missing);
        if (p.confirm({ type: 'grow', id, star })) { focus(); render(mode); p.toast(q.title + '成功'); }
      }, !q.missing);
    }
  };
  render();
}

/** @param p 忍者或通灵兽页。@returns 无。按图鉴顺序展示已拥有、未获得、队伍和养成提示。 */
export function collection(p: Page): void {
  const pool = ids[p.tab];
  const hints = growthHints(p.s);
  const count = pool.filter(id => p.s.roster[id] || p.s.pets[id]).length;
  const top = p.top - 128;
  const row = Math.min(177, (top - p.bottom - 96) / 3);
  const heading = plate(p.root, 'Heading', 233, 49, top + 36, ink, 20);
  label(heading, 'Title', (p.tab ? '通灵兽  ' : '忍者  ') + count + '/' + pool.length, 0, 22, gold);
  pool.forEach((id, i) => {
    const x = i % 2 ? 92 : -92;
    const y = top - row * (Math.floor(i / 2) + 0.5);
    const h = row - 12;
    const item = tap(p.root, 'Character' + id, x, y, 175, h, () => detail(p, id));
    plate(item, 'Frame', 175, h, 0, gold, 16);
    const inside = node(item, 'Crop');
    inside.getComponent(UITransform)!.setContentSize(166, h - 8);
    inside.addComponent(Mask).type = Mask.Type.GRAPHICS_RECT;
    const face = p.art.pic(inside, icon(id), 0, -9, 166, 166);
    const hero = p.s.roster[id], beast = p.s.pets[id];
    const level = hero ? 'Lv.' + hero.lv + '  ★' + hero.star : beast ? beast.rank + ' 阶' : '未获得';
    face.grayscale = !hero && !beast;
    plate(item, 'Caption', 170, 31, (30 - h) / 2 + 4, ink, 8);
    label(item, 'Name', names[id] + '  ' + level, (30 - h) / 2 + 4, 16, tiers[quality[id]!]);
    if (p.s.team.includes(id) || p.s.pet === id) {
      const tag = plate(item, 'Team', 59, 27, 0, wine, 9);
      tag.setPosition(57, h / 2 - 12); label(tag, 'TeamLabel', '出战', 0, 15);
    }
    if (hints.heroes.has(id) || hints.pets.has(id)) {
      const dot = plate(item, 'Hint', 23, 23, 0, wine, 11);
      dot.setPosition(-70, h / 2 - 13); label(dot, 'Ready', '!', 0, 16, gold);
    }
  });
}
