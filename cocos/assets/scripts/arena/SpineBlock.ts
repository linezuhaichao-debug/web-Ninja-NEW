const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** @param text 构建器生成的标准 Base64。@returns 原始块字节。微信端无需 atob 或 Node Buffer。 */
function bytes(text: string): Uint8Array {
    if (!text.length || text.length % 4 || text.length > 6000000) throw new Error('骨架编码长度错误');
    const end = text.length - (text.endsWith('==') ? 2 : text.endsWith('=') ? 1 : 0);
    const result = new Uint8Array(Math.floor(end * 6 / 8));
    let buffer = 0, bits = 0, written = 0;
    for (let i = 0; i < end; i++) {
        const code = alphabet.indexOf(text[i]);
        if (code < 0) throw new Error('骨架编码损坏');
        buffer = (buffer << 6) | code;
        bits += 6;
        if (bits >= 8) result[written++] = buffer >>> (bits -= 8);
    }
    return result;
}

/**
 * @param value Creator 编辑器原始骨架或构建产物的单个 LZ4 块。
 * @returns 还原的 JSON 对象，未压缩或已加载的骨架直接复用。解码失败交给原加载页重试。
 */
export function unpackSpine<T>(value: T): T {
    const payload = value as unknown as { ninjaLz4?: string; size: number };
    if (typeof payload?.ninjaLz4 !== 'string') return value;
    const size = payload.size;
    if (!Number.isInteger(size) || size <= 0 || size > 4194304) throw new Error('异常骨架大小');
    const src = bytes(payload.ninjaLz4), dest = new Uint8Array(size);
    let pos = 0, cursor = 0;
    /** @param n 标记内四位长度。@returns 计入连续 255 扩展字节后的长度。 */
    function length(n: number): number {
        if (n < 15) return n;
        let extra: number;
        do {
            if (pos >= src.length) throw new Error('骨架数据截断');
            extra = src[pos++];
            n += extra;
        } while (extra === 255);
        return n;
    }
    while (pos < src.length) {
        const token = src[pos++], raw = length(token >>> 4);
        if (pos + raw > src.length || cursor + raw > size) throw new Error('骨架文本越界');
        dest.set(src.subarray(pos, pos + raw), cursor);
        pos += raw;
        cursor += raw;
        if (pos === src.length) break;
        if (pos + 2 > src.length) throw new Error('骨架偏移截断');
        const delta = src[pos++] | (src[pos++] << 8);
        const stop = cursor + 4 + length(token & 15);
        if (!delta || delta > cursor || stop > size) throw new Error('骨架引用越界');
        // 允许重叠复制，例如短周期重复的时间键。
        for (; cursor < stop; cursor++) dest[cursor] = dest[cursor - delta];
    }
    if (cursor !== size) throw new Error('骨架内容不完整');
    let text = '';
    for (let i = 0; i < size; i += 4096) text += String.fromCharCode(...dest.subarray(i, i + 4096));
    return JSON.parse(text) as T;
}
