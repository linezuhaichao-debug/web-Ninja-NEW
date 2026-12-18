'use strict';

// 仅复用手册的目录与样例存档，游戏仍由自身的页面组件渲染。
const root = 'design/ui-review/10-match';
const pages = require('../../design/ui-review/10-match/screens.json');
const { history } = require('../../design/ui-review/10-match/spin-samples.json');
// 07 至 11 为关卡、布阵、战斗与结算，16L 为出战兽选择。
const ids = Object.keys(pages).filter(id => !/^(0[789]|1[01]|16L)/.test(id));
module.exports = { root, ids, history };
