'use strict';
// 太鼓狸与蛙仙共用两节手臂的求解方式。先定动作要到达的拳心，再从腕肘换算回局部轨道。
const contractMotion = (() => {
  const rad = Math.PI / 180;
  const turn = ([x, y], degrees) => {
    const a = degrees * rad;
    return [x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)];
  };
  const diff = ([x,y], [u,v]) => [x - u, y - v];
  const position = (parts, name) => parts[name].slice(1, 3);
  const facing = ([x, y]) => Math.atan2(-y, x) / rad;

  /**
   * @param {object} parts 关节装配 @param {string} key 肩或髋
   * @param {number[]} body 当前节拍的躯干姿势
   * @returns {number[]} 关节随躯干俯仰移动后的世界位置，向右和向上为正
   */
  function socket(parts, key, [, pitch, dx = 0, dy = 0]) {
    const center = position(parts, 'body');
    const [x, y] = turn(diff(position(parts, key), center), pitch);
    return [x + center[0] + dx, y + center[1] + dy];
  }

  /**
   * @param {object} kit 全部关节与局部轨道 @param {string} side 远近后腿的后缀
   * @param {number[]} lift 每拍大腿的离地方向，空项锁定脚底
   * @returns {void} 支撑期让膝盖朝向原落点，在脚踝吸收下蹲余量。腾空时允许足尖下垂。
   */
  function feet({ tracks, parts, parents }, side, lift) {
    const thigh = 'leg' + side, foot = 'foot' + side;
    parents[foot] = thigh;
    const ankle = position(parts, foot);
    const base = diff(ankle, position(parts, thigh));
    tracks[thigh] = [];
    tracks[foot] = [];
    for (const [i, body] of tracks.body.entries()) {
      const reach = diff(ankle, socket(parts, thigh, body));
      const angle = lift[i] ?? facing(reach) - facing(base);
      // 支撑时髋在外袍内滑动，踝留在原地。不能把整段伸长量都留给脚背。
      const correction = lift[i] == null ? diff(reach, turn(base, angle)) : [0,0];
      const [hx, hy] = turn(correction, -body[1]);
      const [x, y] = turn(correction, -angle);
      tracks[thigh].push([body[0], angle - body[1], hx * .68, hy * .68]);
      const toe = lift[i] == null ? 0 : angle * .5 + (side ? 8 : -8);
      tracks[foot].push([body[0], toe - angle, x * .32, y * .32]);
    }
  }

  /**
   * 同一轴上的武器、拳心与腕骨各自旋转。两臂长度取自原件的肩肘标记，过伸时保留实际臂长。
   * @param {object} kit 绑定姿势与本招节拍 @param {string} side 远侧为 Far
   * @param {string} palm 握拳、结印或张掌 @param {string|null} prop 槌或葫芦
   * @param {number} bend 选取肘在内或在外的解
   * @param {number[][]} targets 每个节拍的世界拳心、掌角、武器角和可选的肘弯朝向
   * @returns {void} 烘焙角度连续的四段父子轨道，避免抬臂越过正上方时翻转
   */
  function reach({ tracks, parts, parents }, side, palm, prop, bend, targets) {
    const arm = 'arm' + side, fore = 'fore' + side;
    parents[fore] = arm;
    parents[palm] = fore;
    if (prop) parents[prop] = palm;
    const a = Math.hypot(...diff(position(parts, arm), position(parts, fore)));
    const b = Math.hypot(...diff(position(parts, palm), position(parts, fore)));
    for (const [i, pose] of tracks.body.entries()) {
      const [x, y, hand, tool, elbow = bend] = targets[i];
      const vector = diff([x,y], socket(parts, arm, pose));
      const d = Math.max(.01, Math.hypot(...vector));
      const angle = (u, v) => Math.acos(Math.max(-1, Math.min(1, (u*u + d*d - v*v)/(2*u*d)))) / rad;
      const ray = facing(vector);
      const upper = ray + elbow * angle(a,b), lower = ray - elbow * angle(b,a);
      const emit = (key, r) => {
        const list = tracks[key] ??= [];
        const last = list.at(-1)?.[1] ?? 0;
        list.push([pose[0], r + Math.round((last - r) / 360) * 360]);
      };
      emit(arm, upper - pose[1]);
      emit(fore, lower - upper);
      emit(palm, hand - lower);
      if (prop) emit(prop, tool - hand);
    }
  }

  /**
   * @param {object} kit 太鼓狸的击鼓节拍 @param {boolean} far 远手落在右半鼓皮
   * @returns {number[]} 由鼓皮和槌球半径反推击鼓时的拳心，普通技远手留在上方
   */
  function strike({ big, parts }, far) {
    const [, drumX, , , h] = parts.drum;
    const [, , , w, length] = parts.stick;
    const tilt = far ? 176 : 96;
    const span = length * (.605 - (big ? .218 : .136));
    const x = drumX + (far ? 1 : -1) * (big ? 12 : 9);
    const y = h * .866 * .97 + w * .37;
    // 落槌时从侧展转到正前，手肘落在肩与鼓面下方，避免反折回耳朵旁。
    return [x - span * Math.sin(tilt * rad), y - span * Math.cos(tilt * rad), far ? -19 : -7, tilt, 1];
  }

  /**
   * @param {object} kit 分件与父骨表
   * @returns {void} 主槌先扬、再落、回弹，觉醒时两槌合击。五面背鼓由中间向外依次应声。
   */
  function drum(kit) {
    const { big, tracks, parents, pins, pose } = kit;
    Object.assign(parents, { drum: 'root', ribbon: 'head', halo: 'root' });
    const ball = big ? .218 : .136;
    Object.assign(pins, { mallet: ['stick', .5, ball], other: ['stickFar', .5, ball], skin: ['drum', .5, .134] });
    pose('body', 0, [3,-1,-1], [5,-2,-2.35], [-2,-2,.7], big ? [-11,-3,17] : [-8,-2,3],
      big ? [-13,-2,27] : [-6,-1,5], big ? [-3,2,19] : [1,2,4], big ? [9,5,7] : [6,4,-1],
      big ? [10,5,6] : [7,4,-2], [4,2,-2], [-4,-1,1], 1, 0);
    pose('head', -2, 2, 6, -1, -6, -10, [-4,-3,3], [1,-4,5], [4,-3,4], -4, -7, 2, -2);
    pose('tail', 2, 7, 15, 4, -14, -8, 6, 20, 23, 9, -12, -4, 2);
    pose('drum', 0, 0, 0, 0, -1, -1, 0, [0,0,0,.97], [0,0,0,.956], [0,0,0,1.035], -1, 0, 0);
    feet(kit, '', big ? {4:24,5:43,6:38,7:22,8:12} : {});
    feet(kit, 'Far', big ? {4:-16,5:-32,6:-28,7:-9,8:-5} : {});
    // 上举时金槌向两侧分开，肘先落在胸侧再带腕下击，起手和回弹都避开眼睛。
    const high = big ? 22 : 0;
    reach(kit, '', 'hand', 'stick', -1, [
      [-38,58,-45,-19],[-41,56,-55,-24],[-46,54,-66,-37],[-48,62,-68,-44],
      [-46,73+high*.60,-51,-24],[-39,81+high,-57,-11],[-34,65+high*.63,-43,-2],
      strike(kit,false),[4,big?59:48,-12,89,1],[-33,61,-31,0],[-34,68,-42,-11],[-40,55,-49,-26],[-38,58,-45,-19],
    ]);
    reach(kit, 'Far', 'handFar', 'stickFar', 1, [
      [37,57,-42,24],[36,54,-38,24],[36,51,-31,34],[41,63,-33,20],
      [39,71+high*.6,-41,14],[34,74+high*.78,-44,9],[43,70+high*.43,-28,big?70:28],
      big ? strike(kit,true) : [44,63,-18,32],big ? [46,77,-16,151] : [43,62,-22,29],
      [43,64,-23,53],[38,64,-35,17],[38,54,-38,25],[37,57,-42,24],
    ]);
    if (!big) return;
    pose('ribbon', 2, 8, 15, 1, -21, -13, 14, 33, 28, -3, -15, 6, 2);
    tracks.halo = [[0,-29,0,-47,.3,0],[.374,-29,0,-47,.3,0],[.8,-6,0,0,.96,.92],
      [1.13,4,0,3],[1.31,0,0,0,1.07],[1.436,3,0,0,1.1,.85],[1.736,17,0,6,.92,0],[2,-29,0,-47,.3,0]];
    for (const [i,key] of ['echoL','echoLeft','echo','echoRight','echoR'].entries()) {
      const d = Math.abs(i - 2) * .061, tilt = (i - 2) * 11;
      parents[key] = 'root';
      pins[key+'Center'] = [key,.5,.38];
      tracks[key] = [[0,tilt,0,-42,.28,0],[.42+d,tilt,0,-42,.28,0],[.72+d,0,0,7,1.09],
        [1.04,0,0,0,.96],[1.274+d*.26,0,0,0,.89],[1.355+d*.26,-tilt*.38,0,4,1.18],
        [1.51+d*.23,0],[1.737-d*.31,tilt,0,-21,.69,0],[2,tilt,0,-42,.28,0]];
    }
  }


  /**
   * @param {object} kit 施法姿势与附件
   * @returns {void} 普通技双掌会合，觉醒莲台托身、抬腕举壶、倾注水流，散去前先收回瓶口
   */
  function rain(kit) {
    const { big, tracks, parents, pins, pose } = kit;
    Object.assign(parents, { hat: 'head', lotus: 'root', bud: 'root', budFar: 'root' });
    pose('body', 0, [2,-1,-1], [4,-1,-2.55], [-3,-2,1], big ? [-7,-3,14] : [-5,-2,6],
      big ? [-8,-2,30] : [-3,-1,10], big ? [-5,0,41] : [0,1,8], big ? [2,3,38] : [1,2,5],
      big ? [4,4,37] : [2,2,4], big ? [2,3,33] : [1,0,2], big ? [-3,0,15] : [1,0,-1], [2,-1,-1], 0);
    // 头已随躯干转动，笠沿只在额头处轻微滞后，避免仰头时三层角度同向累加。
    pose('head', 0, 1, 2, 2, 2, 1, 2, 1, 1, 0, 1, 1, 0);
    pose('hat', 0, -.8, -1, 1, 1.2, 1.8, .8, -.7, -1.2, -.6, 1, -.4, 0);
    feet(kit, '', big ? {4:14,5:19,6:23,7:19,8:19,9:16,10:12} : {4:11,5:18,6:16,7:9,8:7});
    feet(kit, 'Far', big ? {4:-11,5:-17,6:-18,7:-18,8:-17,9:-14,10:-11} : {4:-8,5:-16,6:-11,7:-6,8:-5});
    if (!big) {
      pose('gourd', 0, -7, -18, 14, 21, 15, 2, -12, -15, -8, 11, -4, 0);
      reach(kit, '', 'hand', null, 1, [
        [-6,30,9],[-8,29,7],[-11,26,2],[-10,29,3],[-7,35,4],[-4,38,7],
        [-3,36,10],[-2,33,11],[-2,32,11],[-3,30,10],[-4,29,10],[-7,29,6],[-6,30,9],
      ]);
      reach(kit, 'Far', 'handFar', null, -1, [
        [14,30,-9],[15,29,-7],[16,26,-2],[15,29,-3],[13,35,-4],[11,38,-7],
        [10,36,-10],[10,33,-11],[10,32,-11],[10,30,-10],[12,29,-10],[14,29,-6],[14,30,-9],
      ]);
      pins.sign = ['hand',.77,.06];
      pins.signFar = ['handFar',.77,.06];
      return;
    }
    pose('ribbon', -22, -24, -25, -32, -33, -28, -23, -18, -16, -25, -32, -25, -22);
    reach(kit, '', 'palm', null, -1, [
      [-43,45,-4],[-42,44,-7],[-43,41,-8],[-44,45,-13],[-46,60,-14],[-47,75,-13],
      [-45,86,-9],[-42,82,-6],[-41,81,-6],[-43,77,-8],[-45,59,-13],[-43,44,-9],[-43,45,-4],
    ]);
    reach(kit, 'Far', 'grip', 'flask', 1, [
      [45,25,-3,7],[46,23,-3,4],[46,22,-4,1],[47,29,-5,2],[45,49,-9,8],[44,72,-12,30],
      [46,83,-6,65],[50,80,6,116],[51,78,9,123],[50,74,6,109],[47,53,-6,42],[46,23,-5,8],[45,25,-3,7],
    ]);
    pins.spout = ['flask',.416,.063];
    pins.base = ['flask',.393,.91];
    pins.sign = ['palm',.37,.07];
    tracks.lotus = [[0,-7,0,-6,.31,0],[.355,-7,0,-6,.31,0],[.685,0,0,6,.67,.9],
      [1.055,1,0,37],[1.24,0,0,40],[1.31,0,0,36,1.04],[1.51,-1,0,30],[1.69,0,0,9,.87,.84],
      [1.8,2,0,0,.64,0],[2,-7,0,-6,.31,0]];
    for (const side of ['', 'Far']) {
      const direction = side ? 1 : -1, d = side ? .064 : 0;
      tracks['bud' + side] = [[0,-19*direction,-28*direction,-10,.3,0],[.56+d,-19*direction,-28*direction,-10,.3,0],
        [1+d,-12*direction,0,22,.84],[1.24,6*direction,-5*direction,27],[1.41,4*direction,-4*direction,23],
        [1.58,0,0,13,.78,.91],[1.71+d,-14*direction,-21*direction,-7,.47,0],[2,-19*direction,-28*direction,-10,.3,0]];
    }
  }

  /**
   * @param {Function} write 某一兽的姿态函数
   * @returns {Function} 输出父子骨、局部轨道、挂点与战斗命中时刻
   */
  function motion(write) {
    return (big, parts) => {
      const times = big ? [0,.18,.395,.53,.748,1.018,1.175,1.31,1.38,1.503,1.68,1.835,2]
        : [0,.117,.23,.31,.398,.48,.54,.6,.68,.79,.948,1.10,1.28];
      const tracks = {};
      const kit = {
        big, parts, tracks, parents: { body: 'root' }, pins: {},
        hit: times[7], bounds: { x: -116, y: -28, width: 260, height: 228 },
        /** @param {string} name 局部骨骼名 @param {...(number|number[])} rows 角度或完整姿势 @returns {void} */
        pose(name, ...rows) {
          if (rows.length !== times.length) throw Error('节拍数不符 ' + name);
          tracks[name] = times.map((t, i) => [t].concat(rows[i]));
        },
      };
      write(kit);
      return kit;
    };
  }
  return { 7: motion(drum), 10: motion(rain) };
})();
if (typeof module !== 'undefined') module.exports = contractMotion;
