import { JsonAsset, resources } from 'cc';

export interface Deployment { bridgeUrl: string; adUnitId: string }

/** @returns 构建器注入的公开资源地址和广告位。编辑器直接打开时也能走本地资源。 */
export function readDeployment(): Promise<Deployment> {
    const local = { bridgeUrl: '', adUnitId: '' };
    if (!resources.getInfoWithPath('deployment', JsonAsset)) return Promise.resolve(local);
    return new Promise(resolve => resources.load('deployment', JsonAsset, (error, asset) => {
        resolve(error ? local : { ...local, ...asset.json });
    }));
}
