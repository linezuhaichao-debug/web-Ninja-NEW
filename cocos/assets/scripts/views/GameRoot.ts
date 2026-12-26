import { assetManager, AudioClip, AudioSource, Color, director, Director, Node } from 'cc';
import { GameSession } from '../app/GameSession';
import { ArenaAssets } from '../arena/ArenaAssets';
import { alignCaption, action, ink, label, node, plate } from '../arena/Controls';
import { Rehearsal } from '../arena/Rehearsal';
import { Encounter } from '../combat-view/Encounter';
import { collection } from './Collection';
import { inventory } from './Bag';
import { profile } from './Supplies';
import { growthHints } from '../domain/Growth';
import type { Deployment } from '../platform/Deployment';
import { localDay, localStoragePort } from '../platform/LocalProgress';
import { RewardLedger } from '../platform/RewardLedger';
import { RewardedVideo } from '../platform/RewardedVideo';
import { SaveStore } from '../platform/SaveStore';
import { Artwork } from './Artwork';
import { formation, journey } from './Journey';
import { compactBox, dockHeight, dot, part, sheet, key, brown } from './Skin';
import { bounds, short, tap, textAt } from './Layout';
import type { Page } from './Layout';
import { summon } from './Summon';
import { Currency } from './Currency';

/** 常驻会话维护页面切换、广告和战斗分包生命周期。 */
export class GameRoot {
  private readonly session = new GameSession(new SaveStore(localStoragePort()), Math.random, localDay);
  private readonly video: RewardedVideo;
  private readonly demo: Rehearsal;
  private page?: Page;
  private board?: ReturnType<typeof summon>;
  private wallet?: Currency;
  private encounter?: Encounter;
  private assets?: ArenaAssets;
  private loading = false;
  private multiple = 0;
  private hidden = false;
  private readonly audio: AudioSource;
  private readonly tones = new Map<string, AudioClip>();

  /** @param canvas 常驻画布。@param art 已加载的 UI。@param config 当前构建的服务参数。 */
  constructor(private readonly canvas: Node, private readonly art: Artwork, private readonly config: Deployment) {
    this.audio = canvas.getComponent(AudioSource) || canvas.addComponent(AudioSource);
    assetManager.getBundle('shrine')?.loadDir('audio', AudioClip, (error, clips) => {
      if (!error) for (const clip of clips) this.tones.set(clip.name, clip);
    });
    this.video = new RewardedVideo(new RewardLedger(this.session.store), () => {
      this.wallet?.refresh(); this.demo?.refresh();
    }, config.adUnitId);
    this.demo = new Rehearsal(canvas, config, () => this.navigate(2), this.session, this.video);
  }

  /** @param tab 页面编号。@param next 由战报跳转的关卡。@returns 无。读档失败只允许重试。 */
  navigate(tab: number, next?: number): void {
    if (this.loading || this.board?.locked() || this.wallet) return;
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
      sound: i => {
        const clip = this.tones.get('tone' + i);
        if (p.s.sound && clip && this.audio.isValid) this.audio.playOneShot(clip);
      },
      root, art: this.art, session: this.session, s: snapshot.progress, revision: snapshot.revision, tab, ...bounds(),
      navigate: i => { p.sound(0); this.navigate(i); }, toast: message => this.toast(message),
      wallet: (currency = 1) => {
        if (this.wallet || this.board?.locked()) return;
        this.wallet = new Currency(p, this.video, () => {
          this.wallet = undefined;
          if (currency === 1) { this.reload(p); this.header(p); }
        }, currency);
      },
      confirm: order => {
        try {
          if (!this.session.submit(p.revision, order)) { this.toast('条件不足或进度已变更'); return false; }
          this.reload(p);
          // 保持弹窗位于顶层，避免更新后的顶栏挡住纸页，或关闭后仍显示旧余额。
          this.header(p);
          p.sound(order.type === 'sound' || order.type === 'equip' ? 3 : 1);
          return true;
        } catch { this.toast('保存失败，请检查存储后重试'); return false; }
      },
      training: () => { root.active = false; this.demo.open(); },
      fight: index => this.enter(p, index, this.config.bridgeUrl),
    };
    this.page = p;
    const scene = ['collection','scene.spirits','scene.home','bag','scene.chapters'][tab];
    const rect = this.art.get(scene).rect;
    const scale = Math.max(p.width / rect.width, p.height / rect.height);
    this.art.pic(root, scene, 0, 0, rect.width * scale, rect.height * scale);
    if (tab === 2) this.board = summon(p, this.multiple, n => { this.multiple = n; }, () => {
      this.reload(p); this.header(p); this.dock(p);
    });
    else if (tab === 4) journey(p);
    else if (tab === 3) inventory(p);
    else collection(p);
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
    const previous = p.root.getChildByName('Header');
    const index = previous?.getSiblingIndex();
    if (previous) { previous.active = false; previous.destroy(); }
    const bar = node(p.root, 'Header', 0, p.top - 31.5);
    if (index != null) bar.setSiblingIndex(index);
    const hud=compactBox(p,'hud');
    part(p, bar, 'hud', hud?-390/180:-2,hud?31.5-(hud[1]+hud[3]/2)*390/360:0);
    tap(bar, 'Profile', -164.48, 0, 57.43, 63.18, () => { if (!this.board?.locked()) profile(p); });
    ['coin', 'ruby', 'ticket'].forEach((name, i) => {
      const target = tap(bar, name, [-84.05,12.65,99.58][i], 0, [103.7,89.7,84.3][i], 63.18,
        () => { if (!this.board?.locked()) p.wallet(i); });
      const value = short([p.s.gold, p.s.rubies, p.s.tickets][i]);
      alignCaption(textAt(target, 'Amount', value, [4.1,4.1,1.9][i], 0, value.length > [5,3,3][i] ? 12 : 15.1, Color.WHITE), true);
    });
    tap(bar, 'Settings', 167.57, 0, 51.97, 63.18, () => this.settings(p));
  }

  /** @param p 页面。@returns 无。对齐 HTML 导航的图标和名签，红点始终从养成状态派生。 */
  private dock(p: Page): void {
    const h = dockHeight(p);
    const y = p.bottom + h / 2;
    p.root.getChildByName('Dock')?.destroy();
    const hints = growthHints(p.s);
    const dots = [hints.heroes.size, hints.pets.size, 0, hints.gear.size, 0];
    const dock = node(p.root, 'Dock', 0, y);
    const extent = p.height / 2 + p.bottom;
    const short=compactBox(p,'plinth');
    // 透明底板实测范围包括底部留白。沿用 CSS 底部偏移，仅随安全区加长贴图下沿。
    const baseH=short?short[3]*390/360:p.art.boxes.plinth[3]-(844-810);
    part(p,dock,'plinth',0,(baseH-h-extent)/2,390,baseH+extent);
    dots.forEach((show, i) => {
      const x = (i - 2) * 78;
      const btn = tap(dock, 'Tab' + i, x, 0, 78, h, () => p.navigate(i));
      const id = 'tab' + i + Number(p.tab === i);
      const [left,top,w,dh] = compactBox(p,id)||p.art.boxes[id];
      const unit=short?390/360:1;
      const bottom=short?640:810;
      part(p,btn,id,(left+w/2)*unit-195-x,(bottom-top-dh/2)*unit-h/2,w*unit,dh*unit);
      if (show) dot(p, btn, 21, h * 0.23);
    });
  }

  /** @param p 页面。@returns 无。全屏状态变化后保留设置页，诊断演武场仅由测试夹具直接开启。 */
  private settings(p: Page): void {
    if (this.board?.locked()) return;
    const { body, dismiss } = sheet(p, p.root, 'Settings', 'settings');
    const sound = tap(body, 'Sound', 75.65, 38.3, 117, 49, () => {
      if (p.confirm({ type: 'sound' })) { dismiss(); this.settings(p); }
    });
    part(p,sound,p.s.sound?'audioOn':'audioOff',0,0);
    const web = typeof document !== 'undefined' && typeof document.documentElement !== 'undefined';
    const toggle = () => {
      if (!web || !document.fullscreenEnabled) return p.toast('浏览器不支持全屏');
      const req = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
      req.then(() => { dismiss(); this.settings(p); }, () => p.toast('浏览器不支持全屏'));
    };
    if (web && document.fullscreenElement) key(p,body,'Full','退出全屏',75.65,-46.8,117,52,toggle,'mid.sky');
    else part(p,tap(body,'Full',75.65,-46.8,117,53,toggle),'full',0,0);
    textAt(body,'Hint',web?'进度自动保存在本机当前浏览器。':'进度自动保存在本机。',0,-126,15,brown);
  }

  /** @param message 未入账原因等即时反馈。@returns 无。 */
  private toast(message: string): void {
    this.canvas.getChildByName('Toast')?.destroy();
    const toast = node(this.canvas, 'Toast', 0, 200);
    setTimeout(() => { if (toast.isValid) toast.destroy(); }, 2050);
    if (message === '抽卡券不足') {
      const { top, bottom } = bounds();
      toast.setPosition(-1, (top+bottom)/2-76);
      this.art.pic(toast,'ui.shortage',0,0,335,138);
      return;
    }
    if (/^(强化|升星)成功/.test(message)) {
      const { top, bottom } = bounds();
      toast.setPosition(0,top-Math.max(25,(top-bottom-this.art.boxes.train[3])/4));
      this.art.pic(toast,'fx.toast.ink',0,0,305,50);
      this.art.pic(toast,'status.check',-107,0,34,34);
      textAt(toast,'Message',message,20,0,28,new Color(255,209,100));
      return;
    }
    const { top, bottom } = bounds();
    toast.setPosition(0, top-(top-bottom)*.09);
    const length = Math.min(374, 70 + message.length*21);
    this.art.pic(toast, 'fx.toast.ink', 0, 0, length, message.length>14 ? 87 : 58);
    textAt(toast, 'Message', message, 0, 1, 20, new Color(255,202,71), 305);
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
      const rigs = await assets.skeletons('arena', true);
      if (this.assets !== assets) return;
      const art = await p.art.forBattle(await assets.scenery());
      if (this.assets !== assets) return;
      const raid = this.session.start(index);
      if (!raid) throw new Error('关卡不可用');
      const root = node(this.canvas, 'Battle');
      this.encounter = new Encounter({ ...p, root, art }, raid, rigs, bridge, (tab, next, retry) => {
        this.session.leave();
        this.encounter = undefined;
        root.active = false;
        root.destroy();
        this.assets = undefined;
        this.navigate(tab, retry ? undefined : next);
        const destination = this.page;
        // 旧战场的纹理要保留到本帧结束。若提前重开，两个会话会同时使用即将被释放的分包。
        director.once(Director.EVENT_AFTER_DRAW, () => {
          assets.release();
          if (retry && next != null && destination === this.page && destination?.root.isValid) {
            destination.fight(next);
          }
        });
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
