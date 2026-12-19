'use strict';

// 仅复用手册的目录与样例存档，游戏仍由自身的页面组件渲染。
const root = 'design/ui-review/10-match';
const pages = require('../../design/ui-review/10-match/screens.json');
const { history } = require('../../design/ui-review/10-match/spin-samples.json');
// 仅排除关卡内的战斗、暂停与选卷。可按手册编号指定重拍的页面。
const subset = process.env.SCREENS?.split(',');
const ids = Object.keys(pages).filter(id => !/^(0[89]|10)/.test(id) && (!subset || subset.includes(id)));
if (!ids.length) throw Error('没有匹配的界面编号');
module.exports = { root, ids, history };
