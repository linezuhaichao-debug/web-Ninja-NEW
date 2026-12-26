import { assetManager, AssetManager, ImageAsset, sp, SpriteFrame, Texture2D } from 'cc';
import { unpackSpine } from './SpineBlock';
import { loadFrame } from '../boot/StartupAssets';

type Bundle = AssetManager.Bundle;
export type Rigs = Map<string, sp.SkeletonData> & {
    realms?: SpriteFrame;
    lotus?: SpriteFrame;
    elements?: SpriteFrame;
    sakura?: SpriteFrame;
    ember?: SpriteFrame;
};

/**
 * @param url 版本化的公开 HTTPS 图片直链，脚本不走远程。
 * @returns 真实引擎下载的原始图像。失败由玩家决定重试或使用随包版本。
 */
function download(url: string): Promise<ImageAsset> {
    return new Promise((resolve, reject) => {
        let ended = false;
        const timer = setTimeout(() => {
            ended = true;
            reject(new Error('场景下载超时'));
        }, 15000);
        assetManager.loadRemote<ImageAsset>(url, { ext: '.png', maxRetryCount: 0 }, (error, asset) => {
            clearTimeout(timer);
            // 请求超时后用户可能已退出，迟到的旧图不能覆盖新场景。
            if (ended) return;
            if (error) return reject(error);
            if (asset.width !== 945 || asset.height !== 1676) {
                assetManager.releaseAsset(asset);
                return reject(new Error('桥面图片尺寸不匹配'));
            }
            resolve(asset);
        });
    });
}

/** 演武场独占这些资源。离开时先销毁节点，再释放纹理，不触碰主场景与首页包。 */
export class ArenaAssets {
    private readonly loaded = new Map<string, Bundle>();
    private remote?: { frame: SpriteFrame; texture: Texture2D; image: ImageAsset };

    /** @param name 微信普通分包名。@returns 同一轮已有包可直接复用。 */
    private bundle(name: string): Promise<Bundle> {
        const previous = this.loaded.get(name);
        if (previous) return Promise.resolve(previous);
        return new Promise((resolve, reject) => assetManager.loadBundle(name, (error, bundle) => {
            if (error) return reject(error);
            this.loaded.set(name, bundle);
            resolve(bundle);
        }));
    }

    /** @param url 为空时走本地分包。@returns 已解码的战场背景。 */
    async background(url: string): Promise<SpriteFrame> {
        if (!url) return loadFrame(await this.bundle('scenery'), 'bridge');
        if (this.remote) return this.remote.frame;
        const image = await download(url);
        const texture = new Texture2D();
        texture.image = image;
        const frame = new SpriteFrame();
        frame.texture = texture;
        this.remote = { frame, texture, image };
        return frame;
    }

    /** @returns 由本场战斗托管的布景包。复用背景的加载结果，结束后连同控件纹理一起释放。 */
    scenery(): Promise<Bundle> {
        return this.bundle('scenery');
    }

    /** @param name 战斗或立绘资源组。@param cinematic 仅实战请求觉醒背景，演武场仍可单独验证远程桥图。
     * @returns 检查过纹理引用、可直接切换的骨架表。 */
    async skeletons(name: 'arena' | 'gallery', cinematic=false): Promise<Rigs> {
        const bundle = await this.bundle(name);
        const data = await new Promise<sp.SkeletonData[]>((resolve, reject) =>
            bundle.loadDir('', sp.SkeletonData, (err, assets) => err ? reject(err) : resolve(assets)));
        // 在首个 Skeleton 绑定之前还原，防止引擎缓存尚未解码的动作。
        for (const asset of data) {
            const restored = unpackSpine(asset.skeletonJson);
            if (restored !== asset.skeletonJson) asset.skeletonJson = restored;
        }
        const rigs: Rigs = new Map(data.map(asset => [asset.name, asset]));
        const shared = name === 'arena' ? ['combat-0', 'combat-1', 'combat-2', 'combat-12', 'awaken-0']
            : ['hero-0', 'hero-1', 'hero-2'];
        const sheet = rigs.get(shared[0])?.textures[0];
        if (!sheet || shared.some(key => rigs.get(key)?.textures[0] !== sheet)) throw new Error('共享图集异常');
        if (name === 'arena' && (!rigs.get('combat-8')?.textures[0] || !rigs.get('signs')?.textures[0])) {
            throw new Error('缺少狐火或手印图集');
        }
        if (cinematic) {
            const scene=await this.bundle('scenery');
            [rigs.realms,rigs.lotus,rigs.elements,rigs.sakura,rigs.ember]=await Promise.all([
              loadFrame(scene,'realms'),loadFrame(scene,'lotus'),loadFrame(scene,'elements'),loadFrame(scene,'sakura'),
              loadFrame(scene,'ember')
            ]);
        }
        return rigs;
    }

    /** @returns 无。调用方须先等待本轮加载结束以及旧节点销毁。 */
    release(): void {
        for (const bundle of this.loaded.values()) {
            bundle.releaseAll();
            assetManager.removeBundle(bundle);
        }
        this.loaded.clear();
        if (this.remote) {
            this.remote.frame.destroy();
            this.remote.texture.destroy();
            assetManager.releaseAsset(this.remote.image);
            this.remote = undefined;
        }
    }
}
