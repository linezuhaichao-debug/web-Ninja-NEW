'use strict';
// 当前战斗贴图按设计稿的真实关节与透视姿势打包。旧 combat.png 留给历史界面。
const { execFileSync } = require('node:child_process');
for (const script of ['export-poses.cjs', 'export-rigs.cjs'])
  execFileSync(process.execPath, [script], { cwd: __dirname, stdio: 'inherit' });
