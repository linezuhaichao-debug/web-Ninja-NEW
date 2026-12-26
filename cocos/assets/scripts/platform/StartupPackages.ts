import { assetManager, AssetManager } from 'cc';

const localNames = ['home', 'shrine', 'arena', 'gallery', 'scenery'] as const;
type LocalName = typeof localNames[number];
type Result = (error: Error | null, data?: object) => void;
interface PackageApi {
    loadSubpackage(options: {
        name: string;
        success(): void;
        fail(reason: { errMsg?: string }): void;
    }): unknown;
    getFileSystemManager(): { readFileSync(file: string, encoding: 'utf8'): string };
}
declare const wx: PackageApi | undefined;

declare const System: {
    registerRegistry?: Record<string, unknown>;
    get?(id: string): unknown;
} | undefined;

const extension = '.ninja-local';
let installed = false;

/**
 * @param name Creator 本地分包名。@returns 入口和依赖均已注册或已完成实例化。
 * 3.8.8 的 SystemJS 实例化时会清掉注册表里的记录，二次加载需兼查模块缓存。
 * 缺失时不能用 import 试探，首次失败会被缓存，导致后续重试仍然失败。
 */
function entriesReady(name: string): boolean {
    const loader = typeof System === 'undefined' ? undefined : System;
    const ready = (id: string) => !!(loader?.registerRegistry?.[id] || loader?.get?.(id));
    return ready('virtual:///prerequisite-imports/' + name) && ready('chunks:///_virtual/' + name);
}

/**
 * @param api 微信小游戏接口。@param name 仅限项目的本地分包。
 * @returns 已验证包名的 Creator 配置。当前构建关闭了文件名哈希，目录由 game.json 声明。
 * 配置只有几 KB，直接读取以免文件回调丢失。图片和字体仍由引擎异步加载。
 */
function config(api: PackageApi, name: string): object {
    const base = 'subpackages/' + name + '/';
    const data = JSON.parse(api.getFileSystemManager().readFileSync(base + 'config.json', 'utf8'));
    if (data?.name !== name || !data.paths || !Array.isArray(data.uuids)) throw new Error(name + ' 分包配置无效');
    data.base = base;
    return data;
}

/**
 * @param api 微信小游戏接口。@param name 本地分包。@param done Cocos 下载队列的完成回调。
 * @returns 无。原生回调丢失时先探测已就绪的本地配置，否则明确结束这次下载。
 * 仅在下载器内结束请求，才能让后续重试重新调用 wx.loadSubpackage。迟到回调不能二次结算。
 */
function download(api: PackageApi, name: string, done: Result): void {
    let finished = false;
    const finish: Result = (error, data) => {
        if (finished) return;
        finished = true;
        clearTimeout(probe);
        clearTimeout(deadline);
        if (error) console.warn('[启动分包]', name, error.message);
        done(error, data);
    };
    // 某些热重编译中分包已落盘但没有收到 success。探测失败保留原下载，直到它结束或超时。
    const read = (phase: 'success' | 'probe' | 'timeout') => {
        if (finished) return;
        let data: object;
        try {
            data = config(api, name);
        } catch (error) {
            if (phase !== 'probe') finish(new Error(name + ' ' + phase + ' 读取分包配置失败 ' + String(error)));
            return;
        }
        if (!entriesReady(name)) {
            if (phase !== 'probe') finish(new Error(name + ' ' + phase + ' 分包模块尚未注册'));
            return;
        }
        console.info('[启动分包]', name, phase, '配置与模块就绪');
        finish(null, data);
    };
    const probe = setTimeout(() => read('probe'), 4000);
    const deadline = setTimeout(() => read('timeout'), 16000);
    try {
        console.info('[启动分包]', name, '请求');
        api.loadSubpackage({
            name,
            success: () => read('success'),
            fail: reason => finish(new Error(reason?.errMsg || name + ' 下载失败')),
        });
    } catch (error) {
        finish(new Error(name + ' 分包请求异常 ' + String(error)));
    }
}

/**
 * @param name 本地分包名称。@returns 已经完成引擎初始化的分包。
 * 仅改写带标记的本地分包请求。其他 Bundle、编辑器和 Web 保留原下载器，避免访问引擎私有队列。
 */
export function loadLocalBundle(name: LocalName): Promise<AssetManager.Bundle> {
    const api = typeof wx === 'undefined' ? undefined : wx;
    const wechat = !!(api && typeof api.loadSubpackage === 'function' && typeof api.getFileSystemManager === 'function');
    if (wechat && api && !installed) {
        assetManager.downloader.register(extension, (url, _options, done) => download(api, url, done));
        assetManager.transformPipeline.append((task: AssetManager.Task) => {
            for (const item of task.input) {
                if (item.ext === 'bundle' && item.options.ninjaLocal &&
                    localNames.includes(item.url as LocalName)) item.ext = extension;
            }
            task.output = task.input;
        });
        installed = true;
    }
    return new Promise((resolve, reject) => {
        const options = wechat ? { ninjaLocal: true, maxRetryCount: 0 } : null;
        assetManager.loadBundle(name, options, (error, bundle) => error ? reject(error) : resolve(bundle));
    });
}
