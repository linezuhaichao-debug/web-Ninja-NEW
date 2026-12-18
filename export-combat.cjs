'use strict';
// 按完整透明原件与关节表生成战斗纹理。旧 combat.png 留给历史界面。
const { execFileSync } = require('node:child_process');
for (const script of ['export-poses.cjs', 'export-rigs.cjs'])
  execFileSync(process.execPath, [script], { cwd: __dirname, stdio: 'inherit' });
