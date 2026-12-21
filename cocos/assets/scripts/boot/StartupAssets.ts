import { assetManager, AssetManager, SpriteFrame } from 'cc';

/** @returns 由 Creator 根据平台解析的首页资源包。微信走普通分包，浏览器走本地 Bundle。 */
export function loadHome(): Promise<AssetManager.Bundle> {
    return new Promise((resolve, reject) => {
        assetManager.loadBundle('home', (error, bundle) => error ? reject(error) : resolve(bundle));
    });
}

/**
 * @param bundle 已加载的本地或微信分包。
 * @param name 图片相对路径，不含扩展名。
 * @returns 可直接交给 Sprite 的帧，失败时保留原错误供重试诊断。
 */
export function loadFrame(bundle: AssetManager.Bundle, name: string): Promise<SpriteFrame> {
    return new Promise((resolve, reject) => {
        bundle.load(name + '/spriteFrame', SpriteFrame, (error, asset) => error ? reject(error) : resolve(asset));
    });
}
