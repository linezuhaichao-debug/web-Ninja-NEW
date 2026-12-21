'use strict';
const fs = require('node:fs');
const path = require('node:path');

/**
 * 从入口读取图标路径，让离线版和 Pages 首屏都能直接使用同一张 PNG。
 * @param {string} html 项目根目录的入口源码。
 * @returns {string} 已内嵌标签页和主屏幕图标的 HTML。
 */
module.exports = function embedIcons(html) {
  return html.replace(/(<link rel="(?:icon|apple-touch-icon)"[^>]* href=")([^"]+\.png)"/g, (_, start, file) => {
    const data = fs.readFileSync(path.resolve(__dirname, '..', file), 'base64');
    return start + 'data:image/png;base64,' + data + '"';
  });
};
