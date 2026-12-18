'use strict';
// Battle spirits are drawn at the size of the fighters. Coordinates here are
// joint-local, in the same 400-unit side view as the ninja rigs.
function spiritPainter(c, fx, reduced) {
  const { ink, night, slate, mist, paper, wine, red, gold, jade, sky, amber } = pigment;
  const paths = new Map();
  function paint(d, fill, w = 0, edge = ink) {
    let p = paths.get(d);
    if (!p) paths.set(d, (p = new Path2D(d)));
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (w) { c.strokeStyle = edge; c.lineWidth = w; c.stroke(p); }
  }
  function joint(x,y,r=0) { c.save(); c.translate(x,y); c.rotate(r); }
  function curve(d,fill,w=0,edge=ink) {
    c.beginPath();
    d();
    if(fill){ c.fillStyle=fill; c.fill(); }
    if(w){ c.strokeStyle=edge; c.lineWidth=w; c.stroke(); }
  }
  const lift = (v,a,b,d,e) => easePhase(v,a,b)-easePhase(v,d,e);
  const bell = () => {
    paint('M-7 -1 Q-5 -9 1 -8 Q7 -7 7 0 Q7 7 0 7 Q-7 7 -7 -1Z',gold,1.8);
    paint('M-6 1 L6 -2 Q6 5 2 6 L2 2 L-1 2 L0 6Q-5 5 -6 1',amber);
    paint('M-7 1L7 -2 M1 0L2 6',null,1.5);
    fx.oval(-2,-5,2.6,1.4,paper);
  };
  // Two linked segments, with a fixed paw during stance. The elbows and
  // knees bend in opposite directions. The far side leads on take-off.
  function paw(x,y,px,py,front,near,coat,tiger,flight){
    const dx=px-x, dy=py-y, d=Math.hypot(dx,dy);
    const bend=(front?-1:1)*Math.sqrt(Math.max(4,26*26-d*d/4));
    const jx=(x+px)*0.5+bend*dy/d, jy=(y+py)*0.5-bend*dx/d;
    function bone(ax,ay,bx,by,thigh){
      joint(ax,ay,Math.atan2(by-ay,bx-ax)-Math.PI/2);
      const len=Math.hypot(ax-bx,ay-by);
      c.scale((thigh?(front?1:1.27):0.69)*(tiger?1.13:1),len/25);
      paint('M-10 1 Q-9 -10 1 -9 Q12 -8 10 4 L6 26 Q0 32 -6 25Z',near?coat:slate,2.2);
      paint('M-9 0 L-5 7 L-2 7 L-4 14 L-1 26 L-5 25Z',near?(tiger?wine:mist):night);
      if(tiger && thigh)paint('M-9 5L4 10L-9 9 M-7 12L3 17L-7 15',ink);
      c.restore();
    }
    bone(x,y,jx,jy,true);
    bone(jx,jy,px,py,false);
    joint(px,py,(front?-0.84:0.86)*flight);
    paint('M-6 -4 Q-9 0 -6 5 L12 5 L15 3 Q14 -3 6 -4 L4 -8',near?paper:mist,1.7);
    paint('M3 5L5 1L6 5 M9 5L10 1L12 5',ink);
    c.restore();
  }
  function tails(id,t,fan){
    if(id===8){
      // The outermost tails lag the back as the fox opens its fan.
      for(let j=0;j<9;j++){
        const i=j%2===0?j/2:8-(j-1)/2;
        joint(0,-1,0.49+(i-4)*(0.135+fan*0.126)+0.075*Math.sin(t*5-i*0.6));
        const s=1.06-0.045*Math.abs(i-4);
        c.scale(s,s);
        paint('M5 -1 Q-18 12 -41 6 Q-72 0 -73 -29 Q-58 -13 -38 -18 Q-18 -20 5 -1Z',paper,2);
        paint('M0 0 Q-29 3 -47 -7 L-39 -2 L-56 -8 Q-33 15 0 0',mist);
        paint('M-72 -26Q-57 -12 -37 -17L-46 -12L-29 -12L-53 -6L-46 2Q-66 -4 -72 -26',red);
        paint('M-67 -18L-52 -11L-56 -6Z',wine);
        c.restore();
      }
    }else if(id===7){
      const end= -33+12*Math.sin(4*t);
      const curl=()=>{c.moveTo(0,0);c.bezierCurveTo(-48,0,-58,end-42,-16,end-23);c.quadraticCurveTo(-6,end-18,-14,end-11)};
      c.lineCap='round';
      curve(curl,null,11);
      curve(curl,null,7,amber);
      c.lineCap='butt';c.setLineDash([4,8]);curve(curl,null,8.5);c.setLineDash([]);
    }else{
      joint(0,0,Math.sin(5*t)*0.18+fan*0.44);
      paint('M6 -2Q-20 -12 -37 0Q-55 15 -63 -3Q-65 15 -53 20L-63 19Q-46 35 -25 21L-29 29Q-8 20 6 -2',slate,2);
      paint('M1 -1Q-20 -9 -38 6L-29 4Q-50 24 -61 3Q-55 29 -29 16L-33 20Z',paper);
      paint('M-32 17L-15 3L-17 8L-5 4L-17 15',sky);
      c.restore();
    }
  }
  function beastHead(id,open){
    const tiger=id===7, fox=id===8;
    const coat=tiger?amber:paper;
    const mark=tiger?ink:fox?red:slate;
    // Far ear, cheek tufts, hinged jaw, then the upper muzzle.
    paint(tiger?'M-2 -13 Q7 -33 13 -22 L12 -10Z':'M-5 -9 L7 -33 L13 -9Z',mark,2);
    paint('M4 -14 Q-14 -23 -27 -17 L-20 -13 L-35 -10 L-24 -6 L-34 5 L-22 4 L-27 14 L-14 12 L-17 23 L-4 18 L2 29 L12 14 L11 -2Z',tiger?paper:mist,2);
    paint('M-30 -10 L-12 -12 L-20 -6 L-7 -6 L-23 5 L-17 -1 L-26 2 L-17 -8Z',mark);
    joint(9,5,0.16+open*0.58);
    paint('M-9 -5 L21 -3 Q23 6 15 8 L-3 12 L-8 7',paper,2);
    paint('M-5 -2 L21 -3 L17 4L-4 7Z',wine);
    paint('M11 4 L16 -4 L16 4Z',paper);
    c.restore();
    paint('M-15 -7 Q-9 -24 7 -18 L15 -13 L19 -6 L33 -3 L29 5 L24 7 L20 4 L11 5 L3 14 L-9 17 L-9 10 L-21 13 L-15 5 L-26 6Z',coat,2);
    paint('M-18 5 L0 -3 L12 4L7 7 L0 13 L-6 15 L-3 8Z',tiger?paper:mist);
    paint(tiger?'M-16 -7Q-26 -24 -16 -25Q-7 -26 -3 -14Z':'M-17 -3L-23 -35Q-7 -30 -1 -13Z',coat,2);
    paint(tiger?'M-15 -11 Q-21 -24 -12 -21 L-8 -15Z':'M-16 -9L-19 -28 L-6 -14Z',fox?red:night);
    paint('M-8 -13L9 -8L15 -5L9 -2L3 -2Z M-11 -3 L-2 1L-16 6L-8 1Z',mark);
    paint('M-4 -10L14 -6L11 0L4 -1Z',ink);
    paint('M3 -7 L12 -5 L9 -2L6 -3Z',id===9?sky:gold);
    paint('M22 -2 L33 -4 L30 2L27 3Z',ink);
    paint('M21 4L27 5L22 14Z',paper,1.2);
    if(tiger)paint('M0 -18L6 -11 L6 -18 M-7 -17L-1 -10L-1 -17 M-15 -6 L-2 -5L-14 -1 M-9 9L5 5L-5 12',ink);
    else if(fox)paint('M8 -18L15 -13L13 -9L3 -14Z M-3 3L7 1L-3 8 L0 4L-8 6Z',red);
    else paint('M-29 -13 L-12 -18L-16 -10 L-1 -13L-14 -4 L-11 -10Z',sky,1);
  }
  function beast(id,v,clock){
    const tiger=id===7, fox=id===8;
    const crouch=lift(v,0,0.36,0.39,0.68);
    const air=lift(v,0.38,0.76,0.77,1.04);
    const drive=lift(v,0.44,0.92,1.05,1.55);
    const land=lift(v,0.9,1.08,1.08,1.43);
    const rise=lift(v,0.31,0.73,0.76,1.01);
    const back= -45 + crouch*(fox?4:10) + land*5 + air*(tiger?3:0);
    const chest= -46 + crouch*13 + land*11 - rise*(tiger?5:16);
    const hx= -29 - crouch*4, sx=26+drive*7-crouch*5;
    const coat=tiger?amber:paper;
    joint(hx-6,back-4);tails(id,clock,rise*0.7+drive*0.3);c.restore();
    for(const near of [false,true]){
      if(near){
        joint(hx,back,Math.atan2(chest-back,sx-hx));
        c.scale((sx-hx)/55,1);
        paint('M-14 8 Q-25 -20 5 -19 Q25 -18 37 -22 Q63 -34 72 -10 Q79 18 53 21 Q17 10 -2 18Z',coat,2.4);
        paint('M-14 3 Q8 17 33 6 L28 11 L59 2 L64 20 Q31 11 0 17Z',tiger?wine:mist);
        if(tiger) paint('M-8 -16 L0 4 L-1 -18 M5 -18L14 -2L12 -18 M21 -18L30 3L30 -19 M35 -20L42 -5L42 -23',ink);
        else if(fox) paint('M-8 -16 L16 -4 L11 -11L34 -5L18 -16Z',red);
        else {
          for(let i=0;i<5;i++){
            joint(2+i*10,-14-i,-0.64+0.15*i);
            paint('M-7 1L-10 -14L-3 -29 L5 -12 L5 2Z',sky,1.7);
            paint('M-3 -26L-2 -10L-8 -11Z',paper);
            paint('M-2 -10L5 -12L3 -1Z',slate);
            c.restore();
          }
        }
        c.restore();
      }
      const lead=near?1:-1;
      const leap=tiger?air:0;
      const reach=fox?0.3*air:air;
      paw(hx,back,-37+lead*10-30*leap, -5-20*leap+lead*7*leap,false,near,coat,tiger,leap);
      paw(sx,chest,32+lead*10+reach*(tiger?41:19)+drive*6,-5-reach*(tiger?30:32)+lead*reach*7,true,near,coat,tiger,reach);
    }
    const neck= (fox?0.11:0.29)*drive - (id===9?0.8:0.31)*rise + 0.23*crouch;
    joint(sx+16,chest-18+drive*4-rise*8,neck);
    if(tiger){
      for(let i=0;i<3;i++){
        joint(-11-i*13,-9+i*2,0.14*Math.sin(clock*15+i)-0.18*i);
        paint('M3 0 Q-7 -24 -22 -24 L-19 -19Q-31 -22 -40 -29 Q-30 -8 -20 -8L-25 -5Q-15 0 3 0',red,1.4,wine);
        paint('M0 -1 Q-8 -15 -22 -16 L-14 -10 L-29 -15 Q-19 -5 -1 0',gold);
        c.restore();
      }
    }
    if(tiger)c.scale(1.12,1.15);
    if(fox)c.scale(0.92,0.94);
    beastHead(id,drive*0.7+rise*0.45);
    c.restore();
    joint(sx+8,chest);
    paint('M-10 -20 Q-17 -4 5 16L9 11Q-9 -6 -4 -21Z',tiger?wine:fox?red:slate,1.5);
    joint(6,12,-0.32+air*0.78-land*0.53);c.translate(0,6);
    if(fox||tiger)bell();
    else paint('M0 -8 L7 -1 L0 10L-6 -1Z',sky,1.7);
    c.restore();c.restore();
  }

  function dragon(v,clock){
    const release=lift(v,0.54,0.97,1.1,1.8);
    const arch=lift(v,0,0.45,0.45,0.92);
    // A travelling bend follows the spine from the head into the free tail.
    const px=48+14*release-12*arch, py=-72+17*release-12*arch;
    const spine=()=>{
      c.moveTo(-89,-65+12*Math.sin(clock*5));
      c.bezierCurveTo(-45,-51,-78,-6,-17,-19);
      c.bezierCurveTo(33,-40,51,-3,4,-5);
      c.bezierCurveTo(-57,-9,-56,-64+Math.sin(clock*4)*8,-21,-74);
      c.quadraticCurveTo(16,-87-arch*13,px,py);
    };
    c.lineCap='round';
    curve(spine,null,24);
    curve(spine,null,19,jade);
    curve(spine,null,13,slate);
    curve(spine,null,9,night);
    c.lineCap='butt';c.setLineDash([2,7]);curve(spine,null,8,jade);c.setLineDash([]);
    const belly=()=>{
      c.moveTo(21,-5);c.bezierCurveTo(-34,6,-51,-46,-12,-64);
      c.quadraticCurveTo(13,-77-arch*12,px,py+9);
    };
    curve(belly,null,8);curve(belly,null,6,gold);
    c.setLineDash([1.7,7]);curve(belly,null,6,wine);c.setLineDash([]);
    joint(-89,-65+12*Math.sin(clock*5),-0.44*Math.sin(clock*5));
    paint('M6 5 Q-16 1 -13 -18L-6 -12L2 -27Q-1 -15 10 -11Z',jade,1.8);
    c.restore();
    joint(-18,-50+release*5,0.28*release);
    paint('M-8 -8L19 -1L34 -12L32 -4L43 -6L34 1L43 6L26 6L12 11L-4 5',jade,2);
    paint('M27 -5L36 -16L33 -4 M37 -5L49 -6L39 0 M36 1L48 11L33 6',gold,1.4);
    c.restore();
    joint(px,py,release*0.31-arch*0.34);
    for(let i=0;i<5;i++){
      joint(-13,-12+i*5,-0.1+i*0.12+Math.sin(clock*7+i*1.5)*0.15);
      paint('M5 -6 Q-22 -22 -48 0Q-32 -5 -28 1L-41 10 Q-17 11 4 3Z',i%2?slate:jade,1.6);
      c.restore();
    }
    for(const z of [1,0]){
      joint(-1-z*11,-12-z*2,z*0.27);
      paint('M-2 7L-13 -6L-27 -7L-41 -22L-26 -12L-20 -12L-26 -24L-9 -11L4 2Z',gold,1.6);
      c.restore();
    }
    joint(7,6,0.17+release*0.41);
    paint('M-9 -6L29 -4L25 6L1 8L-15 18Z',gold,2);
    paint('M-3 -2L25 -3L14 3L0 4',wine);
    paint('M13 2L19 -7L19 2Z',paper);
    c.restore();
    paint('M-21 -3L-9 -19L5 -12L15 -3L32 -7L39 -3L34 5 L11 5 L4 10 L-6 20 L-5 11 L-25 13 L-16 4L-34 6Z',jade,2.1);
    paint('M-14 10L12 0L32 -3L36 2L9 5L-6 18L-2 9Z',gold);
    paint('M-16 -15L16 -5L8 -1L1 -1Z M28 -3L37 -4L33 0Z',ink);
    paint('M0 -7L11 -5L6 -3Z M19 4L24 4L21 14Z M9 5L14 5L11 11Z',paper);
    paint('M-31 -22 L-14 -20L8 -8L-17 -13Z',gold,1);
    const whisker=()=>{c.moveTo(23,1);c.bezierCurveTo(27,31,-26,36,-41,19+10*Math.sin(clock*6))};
    curve(whisker,null,3.4);curve(whisker,null,1.5,gold);
    c.restore();
  }
  function eagle(v,clock){
    const dive=lift(v,0.54,0.98,1.03,1.49);
    const up=lift(v,0,0.38,0.38,0.73);
    const pull=lift(v,0.99,1.2,1.23,1.71);
    joint(0,-48,dive*0.36-up*0.22-pull*0.49);
    function wing(far){
      const beat=-0.1+up*0.94-dive*0.39+pull*1.24+0.18*Math.sin(clock*9);
      joint(far?12:5,-6,far?2.46-beat*0.53:0.56+beat*0.62);
      if(far)c.scale(0.89,-0.9);
      paint('M4 6Q-9 -26 -40 -18L-54 -9L-32 14L-16 16Z',far?amber:gold,2);
      joint(-33,-10,0.24+0.29*up-0.45*dive+0.43*pull);
      for(let i=0;i<8;i++){
        joint(7-i*0.6,i*1.4,(i-3.5)*(0.146-dive*0.057)+0.11*Math.sin(clock*8-i*0.41));
        c.scale(0.74+0.24*Math.sin(i*0.32),1);
        paint('M6 -4 Q-24 -15 -66 -7 Q-44 4 -20 6 L-32 2 L4 7Z',i<2?night:far?amber:paper,1.6);
        paint('M0 4Q-21 2 -48 -7L-29 -2L-32 -9L6 -2Z',i<3?slate:gold);
        c.restore();
      }
      c.restore();
      paint('M5 -4Q-23 -35 -56 -11L-47 -8L-59 0L-42 -2L-49 9L-28 5L-33 14L-15 9L-18 17L0 12Z',far?amber:gold,1.7);
      paint('M-5 1 Q-30 -24 -52 -12 L-35 -11L-43 -6L-28 -7L-30 -2L-19 -4Z',paper);
      c.restore();
    }
    wing(true);
    joint(-16,6,-0.47+dive*0.76);
    for(let i=0;i<5;i++){
      joint(0,0,(i-2)*0.16);
      paint('M7 -5 L-50 -9L-59 -1L-24 4L1 4Z',i%2?gold:paper,1.7);
      paint('M-40 -7L-44 1L-47 0L-44 -6Z',wine);
      c.restore();
    }
    c.restore();
    for(let i=0;i<2;i++){
      joint(3-20*i,8,-dive*0.85+i*0.29);
      paint('M-9 -7L2 0L6 15L15 19L13 24L4 19L0 26L-2 14Z',gold,1.8);
      paint('M9 18 Q22 13 19 25 L16 21L15 21M4 19Q12 24 7 31L6 26L1 22 M-1 17L-4 31L-7 24Z',ink);
      c.restore();
    }
    paint('M-36 6Q-10 -24 19 -12L43 -14L44 0Q30 17 9 16L-11 12L-23 16Z',amber,2);
    paint('M-8 11L25 -7L37 -1L11 17L13 12L-1 17Z',paper);
    wing(false);
    joint(33,-13,-0.04-0.22*dive);
    paint('M-12 -10L-23 -17L-8 -15L-13 -22L11 -13L19 -4L9 8L-4 15L-9 11L-20 11L-15 3L-24 2Z',paper,2.2);
    paint('M9 1L22 8L8 8L0 3Z',amber,1.6);
    paint('M10 -4Q30 -10 27 9L22 4L8 1Z',gold,1.8);
    paint('M-11 -10L14 -5L8 0L1 -1L-3 -5Z',ink);
    paint('M1 -6L8 -4L4 -3Z M-23 -16L-9 -16L13 -6L-11 -10Z',gold);
    c.restore();
    c.restore();
  }
  // Phase 1 is always the simulation's impact, for both cast durations.
  function drawCast(cast,t,h,foes,allies,focus){
    const {id,super:big}=cast;
    const hit=big?AWAKEN_HIT:SKILL_HIT, end=big?AWAKEN_DURATION:SKILL_DURATION;
    const v=t<hit?t/hit:1+(t-hit)/(end-hit);
    if(v<=0||v>=2)return;
    const alpha=lift(v,0,0.23,1.51,1.94);
    const unit=Math.min(1,h/480)*(big?1.05:0.88);
    const tiger=id===7, bird=id===11;
    const fly=lift(v,0.38,0.8,0.8,1.03);
    const step=easePhase(v,tiger?0.39:0.5,1);
    const out=easePhase(v,1.02,1.82);
    const origin=id===8?134:id===10?135:114;
    let x=origin, floor=h*(id===8?0.61:0.596), y=floor;
    const facing=focus?.u||foes[0]?.u;
    // Lock the landing point on take-off. Knockback must not drag the caster.
    if(!cast.landing && facing && v>0.37)cast.landing={x:facing.x,lane:facing.lane};
    const aim=cast.landing||facing;
    if(!reduced){
      if(tiger||bird){
        const tx=Math.min(310,(aim?.x??270)-(bird?43:66)*unit);
        const ground=h*(0.675+(aim?.lane??1)*0.126);
        floor+=(ground-floor)*step;
        x+=(tx-origin)*step;
        if(tiger) y=floor-62*unit*fly;
        else {
          y=floor-41*unit*lift(v,0,0.4,0.42,0.97)-out*102*unit;
          x+=out*114;
        }
      }else if(id===10){
        y+=unit*(-12*Math.sin(Math.PI*v)+6*Math.sin(t*6));
        x+=12*step;
      }
    }
    const pal=inkPalette[styleFor[id]];
    c.save();
    c.globalAlpha*=alpha;
    if(!bird&&id!==10){
      fx.oval(x,floor,unit*(45-(tiger?14*fly:0)),6*unit,ink+'99');
    }
    if(v<0.55){
      c.save();c.globalAlpha*=1-easePhase(v,0.22,0.55);
      c.translate(origin,h*0.596);c.scale(unit,unit*0.22);
      fx.ring(0,0,32+64*easePhase(v,0,0.5),pal[1],4);c.restore();
    }
    joint(x,y);c.scale(unit,unit);
    const pose=reduced?0.88:v, clock=reduced?0:t;
    if(id<10)beast(id,pose,clock);
    else if(id===10)dragon(pose,clock);
    else eagle(pose,clock);
    c.restore();
    const release=reduced?1:easePhase(v,0.56,1);
    if(v>0.56&&v<1.22){
      c.globalAlpha*=1-easePhase(v,1,1.22);
      // Each mark travels from a specific anatomical point to its recipient.
      if(id===10){
        for(const p of allies){
          const dx=p.x-x-24*unit, dy=p.y-p.size*73-y+42*unit;
          const ball=x+24*unit+dx*release;
          const by=y-42*unit+dy*release-Math.sin(release*Math.PI)*42*unit;
          joint(ball,by);
          paint('M0 -20 Q-14 -2 -5 5Q0 10 6 4Q10 -1 0 -20Z',jade,1.6);
          paint('M0 -9 Q-5 2 0 3L2 1Z',paper);
          c.restore();
        }
      }
      if(id!==10||big){
        for(const p of foes){
          const tx=p.x, ty=p.y-51*p.size;
          const startX=x+(bird?12:56)*unit, startY=y-(bird?30:47)*unit;
          const dx=tx-startX,dy=ty-startY;
          const q=release;
          if(id===8){
            const sx=x-42*unit, sy=y-72*unit;
            const bend=(p.u.lane-1)*18*unit;
            const bx=sx+(tx-sx)*q,by=sy+(ty-sy)*q-(38-bend)*Math.sin(q*Math.PI);
            joint(bx,by,Math.atan2(ty-sy-(38-bend)*Math.PI*Math.cos(q*Math.PI),tx-sx));
            c.scale(big?1.15:0.85,big?1.15:0.85);
            paint('M-37 2Q-21 5 -13 -5L-23 -11Q8 -16 11 -4Q18 11 -7 11L-3 7Q-21 14 -37 2Z',wine,2);
            paint('M-22 4Q-11 3 -7 -7Q9 -12 10 1 Q6 12 -14 5L-5 4Z',red);
            paint('M-13 3L-2 -5 Q8 -5 6 3 Q4 8 -13 3Z',paper);
            c.restore();
          }else if(id===9){
            const px=x+38*unit, py=floor-2;
            const ex=px+(tx-px)*q, ey=py+(p.y-py)*q;
            const mark=[[px,py],[(px+ex)/2-5,(py+ey)/2+5],[ex,ey]];
            fx.line(mark,slate,7);fx.line(mark,sky,3);
            joint(ex,ey);c.scale(unit*q,unit*q);
            paint('M-13 1L-18 -25L-6 -18L1 -39L10 -11L16 -18L10 0Z',sky,1.6);
            paint('M-6 -17L1 -38L2 -11Z',paper);c.restore();
          }else{
            joint(startX,startY,Math.atan2(dy,dx));
            const length=Math.hypot(dx,dy)*q;
            c.translate(length,0);
            if(bird) {
              paint('M-32 0L-7 -7L7 0L-7 7Z',gold,1.5);
              paint('M-32 0L7 0L-5 4Z',paper);
            }else {
              const count=tiger?3:1;
              for(let i=0;i<count;i++){
                joint(0,tiger?(i-1)*9:0);
                const len=Math.min(85,length);
                curve(()=>{c.moveTo(0,0);c.quadraticCurveTo(-0.5*len,-11,-len,-2);c.quadraticCurveTo(-len*0.32,0,0,3)},tiger?red:jade);
                c.restore();
              }
            }
            c.restore();
          }
        }
      }
    }
    c.restore();
  }
  return drawCast;
}
