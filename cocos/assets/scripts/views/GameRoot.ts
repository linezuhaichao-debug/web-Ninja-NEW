import { director, Director, Node, SpriteFrame } from 'cc';
import { GameSession } from '../app/GameSession';
import { ArenaAssets } from '../arena/ArenaAssets';
import { action, gold, ink, jade, label, night, node, plate } from '../arena/Controls';
import { Rehearsal } from '../arena/Rehearsal';
import { Encounter } from '../combat-view/Encounter';
import { ids, names } from '../domain/Catalog';
import { gearGroups } from '../domain/Growth';
import type { Deployment } from '../platform/Deployment';
import { localDay, localStoragePort } from '../platform/LocalProgress';
import { RewardLedger } from '../platform/RewardLedger';
import { RewardedVideo } from '../platform/RewardedVideo';
import { SaveStore } from '../platform/SaveStore';
import { Artwork, icon } from './Artwork';
import { formation, journey } from './Journey';
import { bounds, panel, shade, short, tap, textAt } from './Layout';
import type { Page } from './Layout';
import { summon } from './Summon';
import { Wallet } from './Wallet';

/** 常驻会话维护页面切换、广告和战斗分包生命周期。 */
export class GameRoot {
  private readonly session = new GameSession(new SaveStore(localStoragePort()), Math.random, localDay);
  private readonly video: RewardedVideo;
  private readonly demo: Rehearsal;
  private page?: Page;
  private board?: ReturnType<typeof summon>;
  private wallet?: Wallet;
  private encounter?: Encounter;
  private assets?: ArenaAssets;
  private loading = false;
  private multiple = 0;
  private hidden = false;
  private tab = 2;

  /** @param canvas 常驻画布。@param art 已加载的 UI。@param config 当前构建的服务参数。 */
  constructor(private readonly canvas: Node, private readonly art: Artwork, private readonly config: Deployment) {
    this.video = new RewardedVideo(new RewardLedger(this.session.store), () => {
      this.wallet?.refresh(); this.demo?.refresh();
    }, config.adUnitId);
    this.demo = new Rehearsal(canvas, config, () => this.navigate(2), this.session, this.video);
  }

  /** @param tab 页面编号。@param next 由战报跳转的关卡。@returns 无。读档失败只允许重试。 */
  navigate(tab: number, next?: number): void {
    if (this.loading || this.board?.locked() || this.wallet) return;
    this.tab = tab;
    if (this.page) { this.page.root.active = false; this.page.root.destroy(); }
    this.board = undefined;
    const root = node(this.canvas, 'Game');
    let snapshot;
    try { snapshot = this.session.read(); }
    catch {
      label(root, 'Error', '进度读取失败，已保留原数据', 40, 19);
      action(root, 'Retry', '重试读档', 0, -40, 184, () => { root.destroy(); this.navigate(tab); }, true);
      this.page = undefined;
      return;
    }
    if (!this.multiple) this.multiple = snapshot.returning || snapshot.progress.tickets < 5 ? 1 : 5;
    const p: Page = {
      root, art: this.art, session: this.session, s: snapshot.progress, revision: snapshot.revision, tab, ...bounds(),
      navigate: i => this.navigate(i), toast: message => this.toast(message),
      wallet: () => {
        if (this.wallet || this.board?.locked()) return;
        this.wallet = new Wallet(root, this.session, this.video, () => {
          this.wallet = undefined; this.navigate(this.tab);
        });
      },
      confirm: order => {
        try {
          if (!this.session.submit(p.revision, order)) { this.toast('条件不足或进度已变更'); return false; }
          this.reload(p);
          return true;
        } catch { this.toast('保存失败，请检查存储后重试'); return false; }
      },
      training: () => { root.active = false; this.demo.open(); },
      fight: index => this.enter(p, index, this.config.bridgeUrl),
    };
    this.page = p;
    this.art.pic(root, ['collection', 'collection', 'summon', 'bag', 'stage-01'][tab], 0, 0, p.width, p.height);
    if (tab !== 2) plate(root, 'Wash', p.width, p.height, 0, shade);
    if (tab === 2) this.board = summon(p, this.multiple, n => { this.multiple = n; }, () => {
      this.reload(p); this.header(p);
    });
    else if (tab === 4) journey(p);
    else this.inventory(p);
    this.dock(p);
    this.header(p);
    if (next != null) formation(p, next);
    if (snapshot.recovered) this.toast('已恢复上次有效存档');
  }

  /** @param p 页面。@returns 无。读取已提交版本，供下一次确认使用。 */
  private reload(p: Page): void {
    const state = this.session.read();
    p.s = state.progress;
    p.revision = state.revision;
  }

  /** @param p 页面。@returns 无。顶栏每项货币都能进入钱包。 */
  private header(p: Page): void {
    p.root.getChildByName('Header')?.destroy();
    const bar = node(p.root, 'Header', 0, p.top - (p.tab === 2 && p.height > 760 ? 62 : 32));
    plate(bar, 'Rim', 345, 36, 0, gold, 17);
    plate(bar, 'Ink', 341, 32, 0, ink, 16);
    const avatar = tap(bar, 'Profile', -161, 0, 53, 55, () => this.settings(p));
    this.art.pic(avatar, 'hud.avatar', 0, 0, 54, 54);
    this.art.pic(avatar, 'avatar', 0, 0, 44, 44);
    ['coin', 'ruby', 'ticket'].forEach((name, i) => {
      const target = tap(bar, name, (i - 1) * 90, 0, 89, 50, p.wallet);
      this.art.pic(target, 'money.' + name, -32, 0, 22, 22);
      textAt(target, 'Amount', short([p.s.gold, p.s.rubies, p.s.tickets][i]), 0, 0, 15);
      this.art.pic(target, 'hud.plus', 31, 0, 16, 16);
    });
    const settings = tap(bar, 'Settings', 165, 0, 50, 50, () => this.settings(p));
    this.art.pic(settings, 'hud.settings', 0, 0, 42, 42);
    this.art.pic(settings, 'glyph.gear', 0, 0, 28, 28);
  }

  /** @param p 页面。@returns 无。五个入口与 Web 保持相同顺序。 */
  private dock(p: Page): void {
    const y = p.bottom + (p.top - p.bottom > 760 ? 69 : 49);
    const dock = node(p.root, 'Dock', 0, y);
    this.art.pic(dock, 'nav.plinth', 0, 0, p.width + 12, 114);
    ['忍者', '通灵兽', '转盘', '背包', '战斗'].forEach((name, i) => {
      const btn = tap(dock, 'Tab' + i, (i - 2) * 77, 0, 76, 92, () => p.navigate(i));
      const size = i === p.tab ? 62 : 49;
      this.art.pic(btn, ['symbol.ninja', 'nav.fox', 'nav.summon', 'nav.bag', 'nav.battle'][i],
        0, 14 + (i === p.tab ? 6 : 0), size, size);
      plate(btn, 'Caption', 68, 28, -24, ink, 12);
      label(btn, 'Title', name, -24, 17, i === p.tab ? gold : undefined);
    });
  }

  /** @param p 页面。@returns 无。资料、声音与已解锁的演武场。 */
  private settings(p: Page): void {
    if (this.board?.locked()) return;
    const { body, dismiss } = panel(p.root, 'Settings', '个人资料', 380);
    label(body, 'Record', '召集 ' + p.s.count + ' 盘    获胜 ' + p.s.wins + ' 次', 82, 17);
    label(body, 'Stage', '已通关 ' + p.s.cleared + ' / 6 关', 41, 17, jade);
    action(body, 'Sound', p.s.sound ? '音效 · 开' : '音效 · 关', 0, -23, 192, () => {
      if (p.confirm({ type: 'sound' })) { dismiss(); this.settings(p); }
    });
    action(body, 'Training', '演武场', 0, -108, 198, () => { dismiss(); p.training(); }, true);
  }

  /** @param p 页面。@returns 无。按图鉴编号或实例键列出拥有状态。 */
  private inventory(p: Page): void {
    const bag = p.tab === 3;
    const grouped = gearGroups(p.s);
    const pool = bag ? grouped.equipped.concat(grouped.idle) : ids[p.tab];
    label(p.root, 'Title', ['忍者图鉴', '通灵兽图鉴', '', '忍具背包'][p.tab], p.top - 99, 23, gold);
    pool.slice(0, 9).forEach((key, i) => {
      const id = bag ? p.s.equips[key].kind : key;
      const y = p.top - 177 - Math.floor(i / 3) * 119;
      const x = (i % 3 - 1) * 116;
      this.art.pic(p.root, icon(id), x, y, 83, 83);
      const owned = bag || p.s.roster[id] || p.s.pets[id];
      textAt(p.root, 'Label' + i, names[id] + (owned ? '' : ' · 未得'), x, y - 53, 14);
    });
  }

  /** @param message 未入账原因等即时反馈。@returns 无。 */
  private toast(message: string): void {
    const toast = plate(this.canvas, 'Toast', 370, 50, 79, ink, 18);
    label(toast, 'Message', message, 0, 15, gold);
    setTimeout(() => { if (toast.isValid) toast.destroy(); }, 1800);
  }

  /** @param p 出战页面。@param index 关卡序号。@param url 场景地址。@returns 无。全部资源可用后才创建战斗时钟。 */
  private async enter(p: Page, index: number, url: string): Promise<void> {
    if (this.loading || this.encounter) return;
    this.loading = true;
    const assets = this.assets = new ArenaAssets();
    const wait = plate(p.root, 'Loading', 420, 1400, 0, ink);
    wait.on(Node.EventType.TOUCH_START, () => {});
    const status = label(wait, 'Status', '正在前往战场…', 57);
    try {
      const bridge = await assets.background(url);
      const rigs = await assets.skeletons('arena');
      if (this.assets !== assets) return;
      const raid = this.session.start(index);
      if (!raid) throw new Error('关卡不可用');
      const root = node(this.canvas, 'Battle');
      this.encounter = new Encounter({ ...p, root }, raid, rigs, bridge, (tab, next) => {
        this.session.leave();
        this.encounter = undefined;
        root.active = false;
        root.destroy();
        this.assets = undefined;
        director.once(Director.EVENT_AFTER_DRAW, () => assets.release());
        this.navigate(tab, next);
      });
      p.root.active = false;
      wait.destroy();
    } catch (e) {
      console.warn('战场加载失败', e);
      this.session.leave();
      this.canvas.getChildByName('Battle')?.destroy();
      assets.release();
      this.assets = undefined;
      status.string = '加载失败，请检查资源与网络';
      const retry = (src: string) => { wait.destroy(); this.enter(p, index, src); };
      action(wait, 'Retry', '重试', 78, -15, 142, () => retry(url), true);
      action(wait, 'Back', '返回', -78, -15, 142, () => wait.destroy());
      if (url) action(wait, 'Local', '使用本地分包', 0, -88, 197, () => retry(''));
    } finally { this.loading = false; }
  }

  /** @param dt 本帧秒数。@returns 无。 */
  tick(dt: number): void { if (!this.hidden) { this.board?.tick(dt); this.encounter?.tick(dt); } }
  /** @param value 前后台状态。@returns 无。隐藏时取消手势并暂停战斗。 */
  hide(value: boolean): void {
    this.hidden = value;
    if (value) { this.board?.cancel(); this.encounter?.hide(); this.video.leave(); }
  }
  /** @returns 无。释放监听和分包。 */
  dispose(): void { this.video.dispose(); this.demo.dispose(); this.assets?.release(); this.assets = undefined; }
}
