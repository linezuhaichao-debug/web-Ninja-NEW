'use strict';
// 新增或删除界面切图后运行 node tools/ui-assets.cjs。静态站点不能在运行时枚举目录。
const fs = require('node:fs');
const path = require('node:path');

function writeUiAssets() {
  const root = path.join(__dirname, '..');
  const ids = fs.readdirSync(path.join(root, 'assets/ui'))
    .filter(name => name.endsWith('.webp')).sort().map(name => name.slice(0, -5));
  const lines = ['// 由 node tools/ui-assets.cjs 从 assets/ui 生成。', 'const uiAssetIds = ['];
  for (let i = 0; i < ids.length; i += 6)
    lines.push('  ' + ids.slice(i, i + 6).map(id => JSON.stringify(id)).join(', ') + ',');
  fs.writeFileSync(path.join(root, 'ui/assetIds.js'), lines.join('\n') + '\n];\n');
}

if (require.main === module) writeUiAssets();
module.exports = writeUiAssets;
