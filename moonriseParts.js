'use strict';
/**
 * 逐件检查动作册正在使用的真实纹理。隐藏只作用在当前预览的绘制阶段。
 * @param {object} images 战斗图集
 * @param {Function} paint 以当前时间重绘
 * @returns {{hidden:Set, open:boolean, bones:boolean, select:Function}} 拆件面板状态和切换动作的入口
 */
function inspectParts(images, paint) {
  const details = document.querySelector('#parts');
  const list = document.querySelector('#pieces');
  const hidden = new Set();
  const skeleton = document.querySelector('#skeleton');
  const legend = document.querySelector('#boneKey');
  const labels = {
    blossom: '樱印',
    ridge: '岩柱',
    ridgeL: '左岩柱',
    ridgeR: '右岩柱',
    wingLow: '下蝶翼',
    drumL: '左雷鼓',
    drumR: '右雷鼓',
    mirror: '主镜',
    mirrorL: '左镜',
    mirrorR: '右镜',
    burst: '碎岩',
    butterfly: '幻蝶',
    head: '头部',
    neck: '颈部',
    body: '躯干',
    skirt: '长裙',
    arm: '上臂',
    hand: '前臂',
    offArm: '副手上臂',
    offHand: '副手前臂',
    edge: '武器',
    leg: '大腿',
    foot: '小腿',
    backLeg: '后腿',
    backFoot: '后小腿',
    shin: '小腿',
    backShin: '后小腿',
    belt: '腰带与下摆',
    offGrip: '副手拳',
    streamer: '后飘带',
    sparkLow: '下方火星',
    cloud: '换装火云',
    lock: '后发',
    sash: '飘带',
    legFar: '远侧后腿',
    handFar: '远侧前肢',
    armFar: '远侧手臂',
    stick: '鼓槌',
    stickFar: '远侧鼓槌',
    drum: '太鼓',
    bell: '铃铛',
    orb: '冰珠',
    charm: '金穗',
    echo: '中祭鼓',
    halo: '祭鼓绳环',
    echoLeft: '左上祭鼓',
    echoRight: '右上祭鼓',
    bud: '左莲苞',
    budFar: '右莲苞',
    echoL: '左祭鼓',
    echoR: '右祭鼓',
    crystal: '冰冠',
    crystalFar: '远侧冰冠',
    lotus: '莲台',
    leaf: '上枫叶',
    leafLow: '下枫叶',
    hat: '荷叶笠',
    gourd: '葫芦',
    flask: '药葫芦',
    palm: '伸掌',
    grip: '持瓶手',
    blade: '镰刃',
    bladeFar: '远侧镰刃',
    scarf: '围巾',
    scroll: '卷轴',
    arc: '招式特效',
    spray: '冰弧',
    sprig: '枫叶',
    flare: '狐火',
    spark: '火种',
    wing: '蝶翼',
    guardian: '狐灵',
    ribbon: '披帛',
    heel: '后爪',
    heelFar: '远侧后爪',
  };
  let id = 0,
    mode = 'compare';
  /** @returns {void} 只在展开检查面板时生成预览。两侧同名同图合为一个开关。 */
  function fill() {
    hidden.clear();
    list.replaceChildren();
    if (!details.open || details.hidden) return;
    const beast = id >= 7 && id <= 11;
    const enemy = !beast && id >= 6;
    const slots = new Map();
    const normal = !beast && mode !== 'awaken' ? combatRig(id) : null;
    const clip = mode === 'compare' ? 'skill' : mode;
    const variants =
      !enemy && (mode === 'compare' || mode === 'awaken')
        ? mode === 'awaken'
          ? ['strike']
          : ['base', 'strike']
        : ['base'];
    for (const variant of variants) {
      const spirit = beast && spiritTemplates[id] ? spiritRig(id, variant === 'strike' ? 'awaken' : 'skill') : null;
      const human = !beast && variant === 'strike' ? combatRig(id, 'awaken') : normal;
      const track = human?.animations[variant === 'strike' ? 'awaken' : clip].slots;
      for (const [key, itemData] of Object.entries(boards[id][variant])) {
        // 同轴切换的表情并排展示，由同一个按钮控制。手型只展示此动作实际用到的附件。
        const swaps = track?.[key]?.attachment;
        const active = swaps && [...new Set(swaps.map(frame => frame.name).filter(Boolean))];
        if (active && !active.length) continue;
        const regions = active?.map(name => human.skins[0].attachments[key][name]);
        const region = regions?.[0];
        const path = region ? region.path : itemData[0];
        const mirror = (region ? region.scaleX : itemData[12]) === -1;
        // 举刀和常态共用正握底图，比较时要能分别查看和隐藏。
        // 左右镜像叠加半圈预转等于上下翻面。缩略图要和举刀手、火刀的实际装配方向一致。
        const flipped = mirror && (region ? region.rotation : itemData[7]) === -180;
        const name = (variant === 'strike' ? 'pose_' : '') + key;
        // 一个开关对应一根肢体，同时看踏地和腾空两张原件。隐藏时也同步隐藏两种爪形。
        const layers = spirit?.slots.filter(slot => slot.bone === name);
        const paths = layers ? layers.map(s => spirit.skins[0].attachments[s.name][s.attachment].path)
          : regions ? regions.map(item => item.path) : [path];
        const index = key + '-' + paths.join('/') + (flipped ? '-vertical' : '');
        const item = slots.get(index) || { key, paths, mirror, flipped, names: [] };
        if (layers) item.names.push(...layers.map(s => s.name));
        else item.names.push(name);
        slots.set(index, item);
      }
    }
    for (const { key, paths, mirror, flipped, names } of slots.values()) {
      const button = document.createElement('button');
      const canvas = Object.assign(document.createElement('canvas'), { width: 208, height: 154 });
      const c = canvas.getContext('2d');
      if (flipped) {
        c.translate(0, 154);
        c.scale(1, -1);
      } else if (mirror) {
        c.translate(208, 0);
        c.scale(-1, 1);
      }
      const width = canvas.width / paths.length;
      for (const [i, path] of paths.entries()) {
        const { x, y, w, h } = boardFrames[path];
        const s = Math.min((width - 14) / w, 140 / h);
        c.drawImage(images[beast ? 'beast' : 'human'], x, y, w, h,
          i * width + (width - w * s) / 2, (154 - h * s) / 2, w * s, h * s);
      }
      const specific =
        (id === 1 && {
          head: paths.length > 1 ? '睁眼与合眼' : '头部',
          grip: mode === 'run' ? '主手展掌' : '执扇手', edge: '折扇',
          offGrip: names.includes('pose_offGrip') ? '托花掌' : mode === 'walk' ? '副手收拳' : '副手展掌',
          leg: '前侧内褶', backLeg: '后侧内褶', foot: '前足草履', backFoot: '后足草履',
        }[key]) ||
        (id === 2 && names.includes('pose_' + key) && {
          head: '咬牙与发力', edge: '长柄方钉锤', grip: '近侧握锤手', offGrip: '远侧握锤手',
          arc: '地裂与扬尘', burst: '迸石', ridgeL: '近岩脊', ridge: '主峰', ridgeR: '远岩脊',
        }[key]) ||
        ([7,10].includes(id) && {
          arm: '近侧肩袖', armFar: '远侧肩袖', fore: '近侧前臂', foreFar: '远侧前臂',
          leg: '近侧大腿', legFar: '远侧大腿', ribbon: id === 7 ? '祭头带' : '流云披帛',
        }[key]) ||
        (id === 7 && { hand: '近侧握槌手', handFar: '远侧握槌手', foot: '近侧后足', footFar: '远侧后足' }[key]) ||
        (id === 10 && {
          hand: '近侧结印手', handFar: '远侧结印手', palm: '胸前施印手', grip: '托壶掌',
          flask: '玉瓢', tassel: '玉瓢红穗',
          foot: '近侧蹼足', footFar: '远侧蹼足', hat: names.includes('pose_hat') ? '莲花笠' : '荷叶笠',
        }[key]) ||
        ([8, 9, 11].includes(id) && {
          avatar: id === 9 ? '狛神' : '风鼬', claw: '狛神近掌', clawFar: '狛神远掌',
          crystal: '霜甲', crystalFar: '背部冰冠',
          arm: '近侧前肢', armFar: '远侧前肢', hand: '近侧前爪', handFar: '远侧前爪',
          neck: '胸毛与结绳', leg: '近侧大腿', legFar: '远侧大腿', calf: '近侧小腿', calfFar: '远侧小腿',
          heel: '近侧后爪', heelFar: '远侧后爪',
        }[key]) ||
        id === 0 &&
        {
          foot: '前靴',
          backFoot: '后靴',
          backCuff: '后靴踝带',
          arc: '回旋火刃',
          cloud: '红莲焰',
          grip: flipped ? '举刀手' : mode === 'run' ? '主手展掌' : '持刀手',
          palm: '前伸手掌',
          offGrip: mode === 'run' ? '副手展掌' : '副手拳',
        }[key];
      const label =
        specific ||
        (!beast &&
          {
            foot: '前靴',
            backFoot: '后靴',
            grip: mode === 'run' ? '展掌' : '握武器的手',
            offGrip: '副手',
            drum: '雷鼓',
          }[key]) ||
        (key.startsWith('tail')
          ? '尾巴 ' + (Number(key.slice(4)) + 1)
          : id === 2 && key === 'lock'
            ? '腰穗'
            : id === 2 && key === 'sash'
              ? '肩甲'
              : id === 5 && key === 'lock'
                ? '斗笠'
                : id === 5 && key === 'sash'
                  ? '后发'
                  : beast && key === 'leg'
                    ? '后腿'
                    : beast && key === 'hand'
                      ? '前肢'
                      : labels[key]);
      const text =
        mode === 'compare' && names.length === 1 && names[0].startsWith('pose_') ? '觉醒' + label : label;
      button.dataset.slot = names[0];
      button.title = paths.map(path => path + '.png').join(' / ');
      button.append(canvas, document.createTextNode(text));
      button.setAttribute('aria-pressed', 'true');
      button.onclick = () => {
        const show = hidden.has(names[0]);
        for (const n of names)
          if (show) hidden.delete(n);
          else hidden.add(n);
        button.setAttribute('aria-pressed', String(show));
        paint();
      };
      list.append(button);
    }
  }
  details.ontoggle = () => {
    fill();
    paint();
  };
  document.querySelector('#restore').onclick = () => {
    fill();
    paint();
  };
  document.querySelector('#bg').onclick = () => details.classList.toggle('lightParts');
  skeleton.onclick = () => {
    const on = skeleton.getAttribute('aria-pressed') !== 'true';
    skeleton.setAttribute('aria-pressed', String(on));
    skeleton.textContent = on ? '隐藏骨骼' : '显示骨骼';
    legend.hidden = !on;
    paint();
  };
  return {
    hidden,
    get open() { return details.open; },
    get bones() {
      return details.open && !skeleton.hidden && skeleton.getAttribute('aria-pressed') === 'true';
    },
    /** @param {number} role 战斗编号 @param {string} clip 当前选择的动作 */
    select(role, clip) {
      id = role;
      mode = clip;
      details.hidden = mode === 'portrait' || mode === 'reel';
      for (const link of details.querySelectorAll('.clan'))
        link.hidden =
          role === 0 || role === 1 || (role >= 7 && role <= 11) || (role >= 6 && link.classList.contains('ninja'));
      for (const link of details.querySelectorAll('.sakura')) link.hidden = role !== 1;
      // 每次切换都重新指定地址，避免从稻荷狐跳到其他兽后仍打开狐灵原稿。
      const sheets = {
        7: [['joints','后足与鼓身'], ['mantle','祭鼓与火尾'], ['halo-fx','祭鼓绳环'], ['wrist','鼓袖与侧握手'],
          ['hands','鼓槌原件']],
        10: [['joints','蹼足与莲苞'], ['mantle','法衣与披帛'], ['lotus-fx','莲台'],
          ['silk','荷叶笠与肩袖'], ['hands','结印与托壶手'], ['flask','玉瓢与红穗']],
        8: [['joints','前肢与伸爪']],
        9: [['joints','四肢与腾空爪'], ['mantle','冰甲与巨爪'], ['avatar-fx','狛神']],
        11: [['joints','四肢与腕镰'], ['mantle','长镰与披帛'], ['avatar-fx','风鼬']],
      };
      for (const selector of ['#paws', '#plume', '#guardian']) document.querySelector(selector).hidden = role !== 8;
      for (const [i, selector] of ['#joints', '#mantle', '#manifest', '#costume', '#mudras', '#vessel'].entries()) {
        const link = document.querySelector(selector);
        const sheet = sheets[role]?.[i];
        link.hidden = !sheet;
        if (!sheet) link.removeAttribute('href');
        if (sheet) {
          link.href = 'design/moonrise/parts/' + role + '-' + sheet[0] + '.png';
          link.textContent = sheet[1] + ' ↗';
        }
      }
      skeleton.hidden = !spiritShows[role];
      legend.hidden = !this.bones;
      // 雪樱的初稿还包含绑腿和旧扇。检查共用服饰时直接打开当前的肩袖与草履。
      const source = document.querySelector('#source');
      const contract = role >= 7 && role <= 11 && role !== 8;
      const part = role === 1 ? '1-zori' : contract ? role + '-contract' : role;
      source.href = 'design/moonrise/parts/' + part + '.png';
      document.querySelector('#elements').hidden = !contract;
      const scenery = document.querySelector('#scenery');
      scenery.hidden = !contract && role !== 8;
      if (!scenery.hidden) scenery.href = role === 8 ? 'design/moonrise/inari-gate.png'
        : 'design/moonrise/spirit-realms/' + contractRealms.views[role].name + '.png';
      source.textContent = role === 1 ? '肩袖与草履 ↗' : '部件原稿 ↗';
      for (const [link, part] of [
        ['#steps', 'step'],
        ['#fire', 'fire'],
        ['#flight', 'flight'],
        ['#faces', 'face'],
        ['#hands', 'hands'],
      ]) {
        const a = document.querySelector(link);
        a.hidden = role !== 0;
        a.href = 'design/moonrise/parts/0-' + part + '.png';
      }
      fill();
    },
  };
}
