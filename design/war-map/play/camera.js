/** 舆图相机。视点为全图百分比，比例为可见窗口的倍数，不改变战场和任务坐标。 */
const Camera=(()=>{
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const close=10,detail=5,max=16;
  /** 进城时往左上预留一点视野，城楼、路口和上方秘藏都能避开活动栏。 */
  const district=id=>view(Atlas.coords[id][0]-.45,Atlas.coords[id][1]-.3,close);
  /** 给出中心点和倍率，将窗口限制在 0～100 的地图边界内，返回新视点。 */
  function view(x,y,zoom){
    const z=clamp(zoom,1,max),edge=50/z;
    return {x:clamp(x,edge,100-edge),y:clamp(y,edge,100-edge),z};
  }
  /** a、b 为手势开始、当前的视口比例坐标，固定手指下的世界点，兼容单指平移及双指捏合。 */
  function anchor(v,a,b,z){
    const next=clamp(z,1,max);
    const shift=i=>100*((a[i]-.5)/v.z-(b[i]-.5)/next);
    return view(v.x+shift(0),v.y+shift(1),next);
  }
  /** 以目标为中心，至少放大到城郊层。点空白处可取消目标而保留视角。 */
  function look(s,point,z=Math.max(close,s.field.view.z)){
    s.field.view=view(...point,z);
  }
  /** 计算可见点。margin 为图标额外显示的屏幕宽度百分比。 */
  const visible=(v,[x,y],margin=10)=>Math.max(Math.abs(x-v.x),Math.abs(y-v.y))*v.z<=50+margin;
  const area=v=>Districts.nearest([v.x,v.y]);
  /** 按屏幕像素判断标记是否落在固定控件背后。地图拖开后立即恢复，不改变世界实体。 */
  function clearArea(v,box){
    const w=box.clientWidth,h=box.clientHeight;
    return ([px,py])=>{
      const x=w*(.5+(px-v.x)*v.z/100),y=h*(.5+(py-v.y)*v.z/100);
      if(y<18||y>h-14||x<8||x>w-8)return false;
      if(y<56&&x>w*.32)return false;
      if(y<(h<581?125:145)&&x<(h<581?84:104))return false;
      if(x>w-78&&y<(h<581?285:338))return false;
      if(x>w-70&&y>h-190)return false;
      if(y>h-87&&x<305||y>h-130&&x<80)return false;
      return true;
    };
  }
  /** 绑定地图手势。仅控制野外视角，城战报名及镇内战场沿用独立点击逻辑。 */
  function bind(read,draw){
    const box=Screen.$('mapWindow'),points=new Map();
    let start=null,moved=false,frame=0,lastTap=0,block=false;
    const refresh=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(read().location==='field')draw(read())})};
    function relative(x,y){
      const r=box.getBoundingClientRect();
      return [(x-r.left)/r.width,(y-r.top)/r.height];
    }
    function sample(){
      const [a,b=a]=points.values();
      return {mid:relative((a[0]+b[0])/2,(a[1]+b[1])/2),span:Math.max(1,Districts.distance(a,b)),v:read().field.view};
    }
    box.addEventListener('wheel',e=>{
      if(read().location!=='field')return;
      e.preventDefault();
      const f=read().field,at=relative(e.clientX,e.clientY);
      const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?300:1);
      f.view=anchor(f.view,at,at,f.view.z*Math.exp(-clamp(delta,-240,240)*.00275));
      if(f.view.z<detail)f.focus=null;
      refresh();
    },{passive:false});
    box.addEventListener('pointerdown',e=>{
      if(read().location!=='field'||e.button!==0||points.size>=2)return;
      if(!points.size)moved=block=false;
      points.set(e.pointerId,[e.clientX,e.clientY]);
      start=sample();
      if(points.size===2)moved=true;
    });
    box.addEventListener('pointermove',e=>{
      if(!points.has(e.pointerId)||!start)return;
      points.set(e.pointerId,[e.clientX,e.clientY]);
      const now=sample();
      if(!moved&&Districts.distance(start.mid,now.mid)<.012)return;
      moved=true;
      if(!box.hasPointerCapture(e.pointerId))box.setPointerCapture(e.pointerId);
      const f=read().field;
      f.view=anchor(start.v,start.mid,now.mid,start.v.z*now.span/start.span);
      if(f.view.z<detail||f.focus&&!visible(f.view,Districts.sites[f.focus].point,0))f.focus=null;
      refresh();
    });
    function finish(e){
      if(!points.delete(e.pointerId))return;
      if(moved)block=true;
      start=points.size?sample():null;
    }
    window.addEventListener('pointerup',finish);
    window.addEventListener('pointercancel',finish);
    window.addEventListener('blur',()=>{start=null;points.clear()});
    // 只拦下拖动松手产生的点击。轻点实体照常交给统一指令分发。
    box.addEventListener('click',e=>{
      if(read().location!=='field')return;
      if(block&&e.detail){e.stopPropagation();block=false;return}
      if(e.target.closest('button'))return;
      const f=read().field,now=performance.now(),at=relative(e.clientX,e.clientY);
      if(lastTap&&now-lastTap<330){
        f.view=anchor(f.view,at,[.5,.5],f.view.z<detail?close:f.view.z*1.5);
        lastTap=0;
      }else lastTap=now;
      f.focus=null;refresh();
    },true);
    Screen.$('tools').addEventListener('click',e=>{
      const mini=e.target.closest('.miniMap');if(!mini)return;
      const r=mini.getBoundingClientRect(),f=read().field;
      f.view=e.detail?view(100*(e.clientX-r.left)/r.width,100*(e.clientY-r.top)/r.height,f.view.z):view(50,50,1);
      f.focus=null;refresh();
    });
  }
  return {view,district,clearArea,anchor,look,visible,area,close,detail,max,bind};
})();
