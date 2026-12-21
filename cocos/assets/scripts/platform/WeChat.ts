import { sys, view } from 'cc';

interface MiniGame {
    getNetworkType(options: {
        success(result: { networkType: string }): void;
        fail(): void;
    }): void;
    getMenuButtonBoundingClientRect?(): { bottom: number };
    getWindowInfo?(): { windowHeight: number };
}

declare const wx: MiniGame | undefined;

/** @returns 微信胶囊和原生安全区对应的上下留白，单位为 Canvas 逻辑像素。 */
export function safeInsets(): { top: number; bottom: number } {
    const height = view.getVisibleSize().height;
    const safe = sys.getSafeAreaRect(false);
    let top = Math.max(0, height - safe.yMax);
    if (typeof wx !== 'undefined') {
        const windowHeight = wx.getWindowInfo?.().windowHeight;
        const capsule = wx.getMenuButtonBoundingClientRect?.();
        if (windowHeight && capsule && capsule.bottom > 0 && capsule.bottom < windowHeight / 3) {
            top = Math.max(top, capsule.bottom * height / windowHeight);
        }
    }
    return { top, bottom: Math.max(0, safe.yMin) };
}

/**
 * @returns 仅在明确断网时返回 true。未知状态继续尝试真实加载，以加载结果为准。
 */
export function isOffline(): Promise<boolean> {
    if (typeof wx === 'undefined' || !wx.getNetworkType) {
        return Promise.resolve(typeof navigator !== 'undefined' && navigator.onLine === false);
    }
    return new Promise(resolve => {
        const timeout = setTimeout(() => resolve(false), 1500);
        const finish = (offline: boolean) => {
            clearTimeout(timeout);
            resolve(offline);
        };
        wx!.getNetworkType({
            success: result => finish(result.networkType === 'none'),
            fail: () => finish(false),
        });
    });
}
