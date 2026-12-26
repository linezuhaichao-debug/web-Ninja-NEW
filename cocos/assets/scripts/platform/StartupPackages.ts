import { assetManager, AssetManager } from 'cc';

type StartupName = 'home' | 'shrine';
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

const extension = '.ninja-startup';
let installed = false;

/**
 * @param api 微信小游戏接口。@param name 仅限项目的本地首页分包。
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
 * @param api 微信小游戏接口。@param name 首页分包。@param done Cocos 下载队列的完成回调。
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
        console.info('[启动分包]', name, phase, '配置就绪');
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
 * @param name 首页分包名称。@returns 已经完成引擎初始化的分包。
 * 仅改写带标记的首页请求。其他 Bundle、编辑器和 Web 保留原下载器，避免访问引擎私有队列。
 */
export function startupBundle(name: StartupName): Promise<AssetManager.Bundle> {
    const api = typeof wx === 'undefined' ? undefined : wx;
    const wechat = !!(api && typeof api.loadSubpackage === 'function' && typeof api.getFileSystemManager === 'function');
    if (wechat && api && !installed) {
        assetManager.downloader.register(extension, (url, _options, done) => download(api, url, done));
        assetManager.transformPipeline.append((task: AssetManager.Task) => {
            for (const item of task.input) {
                if (item.ext === 'bundle' && item.options.ninjaStartup &&
                    (item.url === 'home' || item.url === 'shrine')) item.ext = extension;
            }
            task.output = task.input;
        });
        installed = true;
    }
    return new Promise((resolve, reject) => {
        const options = wechat ? { ninjaStartup: true, maxRetryCount: 0 } : null;
        assetManager.loadBundle(name, options, (error, bundle) => error ? reject(error) : resolve(bundle));
    });
}
