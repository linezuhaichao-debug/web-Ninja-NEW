import { initial } from '../domain/Progress';
import type { Progress } from '../domain/Progress';
import { validate } from '../app/Validate';

export interface StoragePort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
export interface Snapshot {
  progress: Progress;
  lastAd: number;
  revision: number;
  returning: boolean;
  recovered: boolean;
}

export const LEGACY = 'ninjaWars.v2';
export const HEAD = LEGACY + '.active';
export const BACKUP = LEGACY + '.backup';
// 单块最多 24 万个 UTF-16 码元，含中文时 UTF-8 数据也小于 720 KB。
export const CHUNK = 240000;
interface Pointer { slot: 'a' | 'b'; rev: number; count: number; checksum: number }
interface Loaded { pointer?: Pointer; snapshot: Snapshot }

/** @param data 序列化文本。@returns 发现意外截断、错块和位翻转的本地校验值。 */
function checksum(data: string): number {
  let hash = 2166136261;
  for (let i = 0; i < data.length; i++) hash = Math.imul(hash ^ data.charCodeAt(i), 16777619);
  return hash >>> 0;
}

/** @param text 指针 JSON。@returns 合法指针，损坏时尝试上一版。 */
function parse(text: string | null): Pointer | undefined {
  if (!text) return;
  try {
    const p: Pointer = JSON.parse(text);
    if ((p.slot === 'a' || p.slot === 'b') && Number.isSafeInteger(p.rev) && p.rev > 0 &&
        Number.isSafeInteger(p.count) && p.count > 0 && p.count <= 128 && Number.isInteger(p.checksum)) return p;
  } catch { /* 用备用指针恢复。 */ }
}

/** @param slot 双缓冲槽。@param i 块序号。@returns 只属于本游戏的存储键。 */
function key(slot: string, i: number): string { return LEGACY + '.' + slot + '.' + i; }

/** 单写者同步存储。每次操作在新解出的副本上执行，只有最后一次指针切换提交永久进度。 */
export class SaveStore {
  private busy = false;
  /** @param storage 微信同步存储或预览环境的浏览器存储。 */
  constructor(private readonly storage: StoragePort) {}

  /** @param pointer 已提交的版本。@returns 完整校验后的独立数据。读取接口异常直接上抛，禁止回滚临时 I/O 错误。 */
  private load(pointer: Pointer): Snapshot | undefined {
    let data = '';
    for (let i = 0; i < pointer.count; i++) {
      const part = this.storage.getItem(key(pointer.slot, i));
      if (!part) return;
      data += part;
    }
    if (checksum(data) !== pointer.checksum) return;
    try {
      const { progress, lastAd, revision } = JSON.parse(data);
      if (pointer.rev !== revision || !Number.isSafeInteger(lastAd) || lastAd < 0) return;
      return { progress: validate(progress), lastAd, revision, returning: true, recovered: false };
    } catch { return; }
  }

  /** @returns 当前可用快照。存在已提交指针时，绝不以早期导入档或空档覆盖它。 */
  private current(): Loaded {
    const head = this.storage.getItem(HEAD);
    const pointer = parse(head);
    const snapshot = pointer && this.load(pointer);
    if (snapshot) return { pointer, snapshot };
    const backup = this.storage.getItem(BACKUP);
    const previous = parse(backup);
    const restored = previous && this.load(previous);
    if (restored) return { pointer: previous, snapshot: { ...restored, recovered: true } };
    if (head || backup) throw new Error('存档损坏，已保留原数据');
    const old = this.storage.getItem(LEGACY);
    return { snapshot: { progress: old ? validate(JSON.parse(old), true) : initial(),
      lastAd: 0, revision: 0, returning: !!old, recovered: false } };
  }

  /** @returns 独立副本。调用方修改返回值不会影响已存数据。 */
  read(): Snapshot { return this.current().snapshot; }

  /** @param name 存储键。@param value 文本。@returns 无。捕获静默拒写和截断。 */
  private write(name: string, value: string): void {
    this.storage.setItem(name, value);
    if (this.storage.getItem(name) !== value) throw new Error('进度回读不一致');
  }

  /** @param old 当前有效指针。@param next 下一版。@returns 无。新快照完全写入且回读无误后方可切换。 */
  private commit(old: Pointer | undefined, next: Snapshot): void {
    const revision = next.revision + 1;
    if (!Number.isSafeInteger(revision) || !Number.isSafeInteger(next.lastAd) || next.lastAd < 0) {
      throw new Error('存档编号无效');
    }
    const data = JSON.stringify({ revision, progress: validate(next.progress), lastAd: next.lastAd });
    const slot = old?.slot === 'a' ? 'b' : 'a';
    const count = Math.ceil(data.length / CHUNK);
    if (count > 128) throw new Error('进度超出本地容量');
    const target: Pointer = { slot, count, rev: revision, checksum: checksum(data) };
    if (old) this.write(BACKUP, JSON.stringify(old));
    for (let i = 0; i < count; i++) this.write(key(slot, i), data.slice(i * CHUNK, (i + 1) * CHUNK));
    if (!this.load(target)) throw new Error('新进度校验失败');
    this.write(HEAD, JSON.stringify(target));
    // 仅回收本槽旧快照缩短后多出的块，清理失败不影响已经完成的提交。
    try {
      for (let i = count; this.storage.getItem(key(slot, i)) && i < 128; i++) this.storage.removeItem(key(slot, i));
    } catch { /* 下次复用本槽时重试。 */ }
  }

  /**
   * @param revision 点击时看到的版本。@param change 只修改传入副本，false 表示拒绝。
   * @returns 版本过期、重入或无效操作返回 false。存储故障抛错，调用方刷新后重试。
   */
  update<T>(revision: number, change: (copy: Snapshot) => T | false): T | false {
    if (this.busy) return false;
    this.busy = true;
    try {
      const { pointer, snapshot } = this.current();
      if (snapshot.revision !== revision) return false;
      const result = change(snapshot);
      if (result !== false) this.commit(pointer, snapshot);
      return result;
    } finally { this.busy = false; }
  }
}
