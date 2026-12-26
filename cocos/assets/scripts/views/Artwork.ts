import { assetManager, AssetManager, JsonAsset, Node, Rect, Sprite, SpriteFrame, Texture2D, TTFFont, UITransform } from 'cc';
import { node, useNumerals } from '../arena/Controls';
import { loadFrame } from '../boot/StartupAssets';

export const symbolKeys = ['symbol.ninja', 'symbol.fox', 'symbol.blade', 'symbol.star'];
const named: Record<number, string> = {
  0: 'v10.head0', 1: 'v10.head1', 2: 'v10.head2', 3: 'v10.head3', 4: 'face.04', 5: 'face.05',
  6: 'face.06', 7: 'head7', 8: 'v10.beast0', 9: 'v10.beast1', 10: 'head10', 11: 'head11',
  12: 'v10.shuriken', 14: 'v10.fanleaf', 18: 'v10.bloomcloak',
};
const tome: Record<string, string> = {
  fire: 'art.fire', bolt: 'art.bolt', guard: 'art.ice', sun: 'art.lotus', moon: 'art.luna', star: 'art.demon',
};
/** @param id 图鉴编号。@returns 原版头像或物品切图。 */
export const icon = (id: number) => named[id] || 'item.' + id;
/** @param key 卷印编号。@returns 已获得卷印图标或空槽。 */
export const seal = (key?: string) => key ? tome[key] || 'tome.' + key : 'skill.scroll';
/** @param id 施法者。@param big 是否觉醒。@returns 技能图标。 */
export const skill = (id: number, big = false) => big ? 'awaken.' + id : id === 8 ? 'detail.spiritfire' : 'skill.' + id;

/** 主界面和战斗共享的切图只创建一组帧，角色 Spine 由独立分包管理。 */
export class Artwork {
  private readonly frames = new Map<string, SpriteFrame>();

  /** @param bg 随启动包加载的召集背景。@returns 图集内容可显示后再开放首页输入。 */
  async load(bg: SpriteFrame): Promise<void> {
    this.frames.set('summon', bg);
    const bundle = await new Promise<AssetManager.Bundle>((resolve, reject) =>
      assetManager.loadBundle('shrine', (err, b) => err ? reject(err) : resolve(b)));
    const font = new Promise<void>(resolve => {
      bundle.load('MoonDigits',TTFFont,(err,face)=>{
        // 不支持本地字体加载的基础库仍然可以进入游戏。
        useNumerals(!err && typeof face?._nativeAsset==='string' ? face._nativeAsset : '');
        resolve();
      });
    });
    await Promise.all([font,...['cells','skin','parts','details','compact'].map(key=>this.loadSheets(bundle,key))]);
    await Promise.all(['collection', 'bag', 'profile', 'river', 'stage-01', 'sun', 'moon', 'star'].map(async id => {
      this.frames.set(id, await loadFrame(bundle, id));
    }));
  }

  readonly boxes: Record<string, number[]> = {};
  readonly compact: Record<string, number[]> = {};

  /**
   * @param bundle 本局拥有的战场分包。
   * @returns 本局专用索引。首页纹理和切片仅借用引用，退出战斗后不会在首页残留失效的战场纹理。
   */
  async forBattle(bundle: AssetManager.Bundle): Promise<Artwork> {
    const art = new Artwork();
    this.frames.forEach((frame, id) => art.frames.set(id,frame));
    Object.assign(art.boxes,this.boxes);
    Object.assign(art.compact,this.compact);
    const [banner] = await Promise.all([loadFrame(bundle,'banner'), art.loadSheets(bundle,'panels')]);
    art.frames.set('art.strip',banner);
    return art;
  }

  /** @param bundle 公共 UI 包。@param key 索引名。@returns 从共享页创建矩形引用，无额外纹理拷贝。 */
  private async loadSheets(bundle: AssetManager.Bundle, key: string): Promise<void> {
    const index = await new Promise<JsonAsset>((resolve, reject) =>
      bundle.load(key, JsonAsset, (err, data) => err ? reject(err) : resolve(data)));
    if (index.json!.compact) Object.assign(this.compact,index.json!.compact);
    if (index.json!.bounds) Object.assign(this.boxes, index.json!.bounds);
    const { cells, count } = index.json as { cells: Record<string, number[]>; count: number };
    const pages = await Promise.all(Array.from({ length: count }, (_, i) =>
      new Promise<Texture2D>((resolve, reject) => bundle.load((key === 'cells' ? 'sheet' : key) + i + '/texture', Texture2D,
        (err, texture) => err ? reject(err) : resolve(texture)))));
    for (const [name, [page, x, y, w, h]] of Object.entries(cells)) {
      const frame = new SpriteFrame();
      frame.texture = pages[page];
      frame.rect = new Rect(x, y, w, h);
      this.frames.set(name, frame);
    }
  }

  /** @param id 界面控件名。@param compact 是否使用短屏尺寸。@returns 当前图集是否有供一倍屏直接使用的原尺寸控件。 */
  hasStandard(id: string, compact = false): boolean { return this.frames.has((compact ? 'native.' : 'normal.') + id); }

  /** @param key 切图标识。@returns 已载入帧，缺少依赖时报告具体标识。 */
  get(key: string): SpriteFrame {
    const frame = this.frames.get(key);
    if (!frame) throw new Error('缺少切图 ' + key);
    return frame;
  }

  /** @param parent 父节点。@param key 切图。@param x 横坐标。@param y 纵坐标。@param w 宽。@param h 高，默认等比。@returns 可切换的精灵。 */
  pic(parent: Node, key: string, x: number, y: number, w: number, h?: number): Sprite {
    const el = node(parent, key, x, y);
    const sp = el.addComponent(Sprite);
    const frame = this.get(key);
    sp.sizeMode = Sprite.SizeMode.CUSTOM;
    sp.trim = true;
    sp.spriteFrame = frame;
    el.getComponent(UITransform)!.setContentSize(w, h ?? w * frame.rect.height / frame.rect.width);
    return sp;
  }
}
