import { sys } from 'cc';
import type { StoragePort } from './SaveStore';

interface WeChatStorage {
  getStorageSync(key: string): unknown;
  setStorageSync(key: string, value: string): void;
  removeStorageSync(key: string): void;
}
declare const wx: WeChatStorage | undefined;

/** @returns 微信使用同步存储，Web 预览通过 Creator 的本地存储实现同一接口。 */
export function localStoragePort(): StoragePort {
  if (typeof wx === 'undefined' || !wx?.getStorageSync) return sys.localStorage;
  const api = wx;
  return {
    getItem(key) {
      const value = api.getStorageSync(key);
      if (value == null || value === '') return null;
      if (typeof value !== 'string') throw new Error('进度不是文本');
      return value;
    },
    setItem: (k, v) => api.setStorageSync(k, v),
    removeItem: k => api.removeStorageSync(k),
  };
}

/** @returns 设备本地日历日，避免 UTC 跨日以及缺少语言包时的地区格式差异。 */
export function localDay(): string {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => n < 10 ? '0' + n : String(n)).join('-');
}
