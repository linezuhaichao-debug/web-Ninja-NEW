'use strict';
// 前摇和落点由战场决定，四肢、鼓槌、狐尾、葫芦和双镰直接采样导出的同一套骨架。
const spiritAtlas = new Image();
spiritAtlas.src = 'assets/beasts.png';
const beasts = new Map([7, 8, 9, 10, 11].map((id) => [id, createPuppet(id, spiritAtlas)]));
