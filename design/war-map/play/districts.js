/** 十二城共用坐标系。一个标记对应一个可单独下令的目标，图层聚合不会合并其进度。 */
const Districts=(()=>{
  const A=Atlas,sites={},regions=[],relics=[],lanes=[],scenery=[];
  const reverse=path=>[...path].reverse(),turn=path=>path.map(([x,y])=>[100-x,100-y]);
  // 用同一组折线描出两侧地形。西侧多出鸦见城，东侧旋转对应雾隐城。
  const head=[[9,16],[16,17],[25,15],[34,17],[41,16],[50,18],[59,16],[66,17],[73,15],[81,17],[88,16]];
  const wallL=[[32,20],[35,23],[33,28],[34,33]], wallR=[[68,20],[65,23],[67,29],[66,33]];
  const hill=[[8,33],[16,35],[22,32],[26,34],[30,32],[34,33]];
  const valley=[[34,33],[41,35],[47,32],[55,34],[61,32],[66,33]];
  const roadL=[[32,37],[35,40],[33,45],[34,50]],roadR=[[65,36],[67,39],[66,42]];
  const side=[[8,58],[16,59],[21,57],[25,59],[30,56],[34,58]];
  const rise=[[34,58],[32,55],[35,53],[34,50]];
  const mid=[[34,50],[40,51],[46,49],[50,50],[54,51],[60,49],[66,50]];
  const half=[
    [...head,[79,13],[72,7],[62,5],[51,4],[41,5],[28,6],[23,10],[15,10]],
    [...head.slice(0,4),...wallL,...reverse(hill),[11,29],[8,25],[12,21]],
    [...head.slice(3,8),...wallR,...reverse(valley),...reverse(wallL)],
    [...head.slice(7),[84,22],[89,28],[86,32],[90,37],...turn(side),...reverse(roadR),...reverse(wallR)],
    [...hill,...roadL,...reverse(rise),...reverse(side),[10,53],[6,47],[10,41],[7,38]],
    [...valley,...roadR,...turn(rise),...reverse(mid),...reverse(roadL)]
  ];
  const borders=half.concat(half.map(turn).reverse());
  // 品质决定外观、占领门槛及每人所得。所有品质共享领取上限。
  const grades={
    cache:{name:'封印宝匣',tone:'蓝',goal:360,materials:20,food:40,travel:18},
    vault:{name:'忍具藏库',tone:'紫',goal:480,materials:35,food:65,travel:21},
    shrine:{name:'禁术秘阁',tone:'金',goal:600,materials:50,food:100,travel:24}
  };
  const labels={scout:'竹林叛忍',boss:'山道头目',cart:'军粮护送',raid:'截敌粮车',
    ...Object.fromEntries(Object.entries(grades).map(([k,g])=>[k,g.name]))};
  const types=Object.keys(labels);
  const kind=id=>sites[id]?.kind;
  const relic=id=>!!grades[kind(id)];
  const group=k=>grades[k]?'relic':({raid:'cart',boss:'scout'})[k]||k;
  const key=id=>relic(id)?'relic':kind(id);
  const label=id=>labels[kind(id)];
  const pad=n=>String(n).padStart(2,'0');
  const code=id=>A.names[sites[id].city]+' · '+label(id)+' '+pad(sites[id].num);
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const nearest=point=>A.coords.reduce((best,p,i)=>distance(point,p)<distance(point,A.coords[best])?i:best,0);
  /** 生成城郊的林地、山口、驿站与秘藏。南北互为镜像，两个本里沿山谷横向展开。 */
  function district(city){
    const {id:cid,type,base}=city,[cx,cy]=A.coords[cid],sign=cid<6?1:-1;
    const shift=[0,1,0,-3,1,0][type],ids=[],counts={};
    const xy=(x,y)=>{
      const dx=base?x*1.47:x+shift,dy=base?y*.79+1.83:y;
      return [cx+sign*dx,cy+sign*dy].map(v=>+v.toFixed(2));
    };
    /** 登记独立坐标和同类序号，返回跨 UI 和结算模块共用的稳定编号。 */
    function add(k,x,y){
      const n=counts[k]=(counts[k]||0)+1,id=k+'-'+cid+'-'+n;
      sites[id]={id,city:cid,kind:k,num:n,point:xy(x,y)};
      ids.push(id);return id;
    }
    const layout=[
      [-10,-5],[-6.4,-5.6],[-3,-5.2],[.6,-5.6],[4,-5.1],[7.4,-5.6],[10.6,-5],
      [-9,-2.1],[-5.2,-2.6],[-1.9,-2.7],[2.5,-2.7],[6.2,-2.3],[10,-2],
      [-10,1.4],[-6.5,.7],[-3.5,1.8],[.3,2.45],[3.8,1.1],[7.3,1.8],[10.5,1]
    ];
    // 六处秘藏插在普通目标之间，按地势轮换方位，不把稀有目标排列成线。
    const scatter=[
      [2,10,16,7,18,23],[4,9,15,1,12,24],[10,13,23,2,11,18],
      [9,15,3,7,18,22],[15,2,12,7,16,24],[10,14,22,2,18,24]
    ][type];
    const specials={8:'cart',17:'cart'};
    scatter.forEach((n,i)=>{specials[n]=['shrine','vault','vault','cache','cache','cache'][i]});
    for(const n of [1,5,11,19,20,25].filter(i=>!specials[i]).slice(0,3))specials[n]='boss';
    layout.push([-10,5.2],[-6,4.45],[-2,5.5],[2,5.85],[6,5.05],[10,5.3]);
    // 调整各地营寨位置和地形细节，同时为城楼和道路留出净空。
    const mirror=type%2?-1:1;
    // 海岸与谷口处地块较窄，沿山口调整，避免目标越过所属城市地界。
    const shore={0:[-7.9,-5.4],1:[-5.3,-5.9],2:[-2.6,-5.35],3:[.3,-5.55],4:[3.2,-5.6],5:[6.1,-5.7],6:[9.1,-5.6],
      7:[-6.91,-2.25],8:[-4.35,-2.7],9:[-1.74,-2.7],10:[1.9,-2.55],15:[-2.4,2.65],18:[7.5,.95]};
    layout.forEach(([x,y],i)=>{
      if(base&&i===3)y-=.6;
      if(base&&[2,6].includes(i))y-=.5;
      if(type===1&&i===6){x-=1.63;y+=1.48}
      if(type===1&&i===7)x-=.95;
      if(type===1&&i===12){x+=.08;y+=.55}
      if(type===3&&shore[i])[x,y]=shore[i];
      if(!base&&i===16)y+=.3;
      if(i>=20){
        if(type===3&&i===25)x-=1;
        x*=mirror;
        y+=.35*Math.sin(type+i-20);
      }else y+=Math.sin(type*3+i)*.27;
      const id=add(specials[i]||'scout',x*mirror,y);
      if(relic(id))relics.push(id);
    });
    // 每路都存在一辆独立计时的对方粮车，point 是预计截击点，车在接近时可点。
    for(const [i,[x,y]] of [[-6.5,2.9],[.1,-3.9],[6.4,-.35]].entries()){
      const id=add('raid',x,y),v=sites[id];
      v.offset=(cid*17+i*50)%150;
      // 第三路从城郊横穿北侧山道，经过城楼外的可见路段。
      v.route=i===2?[xy(-4.6,.15),xy(-2.6,-.9),xy(.3,-1.55),v.point]:
        [xy(x+(i===0?5:-4),y-3.2),xy(x+(i===0?2:-2),y-1.5),v.point];
      lanes.push(id);
    }
    for(const [x,y,t] of [[-12.5,-3,2],[-7.8,-3.9,0],[-4,3.5,1],[-2.8,-.5,0],[5,-3.6,1],[8.5,3.4,0],[12.4,0,2],[1.8,-4.2,0]]){
      scenery.push({point:xy(x*mirror,y),sprite:6+(t+type)%3});
    }
    regions.push(ids);
  }
  A.city.forEach(district);
  const ids=Object.keys(sites);
  /** 从本里沿己方道路广度优先搜寻可出发的城，再跨越未控制道路到各地。每夜只计算一次。 */
  function routes(s){
    const home=s.side?11:0,paths=Array(12),steps=Array(12),queue=[home];
    paths[home]=[home];steps[home]=[home];
    const neighbors=n=>A.roads.filter(r=>r.includes(n)).map(([a,b])=>a===n?b:a);
    for(const n of queue)for(const k of neighbors(n)){
      if(paths[k]||s.owners[k]!==s.side)continue;
      paths[k]=paths[n].concat(k);steps[k]=[k];queue.push(k);
    }
    for(const n of queue)for(const k of neighbors(n)){
      if(steps[k])continue;
      steps[k]=steps[n].concat(k);queue.push(k);
    }
    return {paths,steps,home};
  }
  /** 输入目标编号和当前秒，返回独立车次、驶过截击点的时刻和移动进度。 */
  function carriage(s,id){
    const {offset}=sites[id],time=s.field.sec+offset,age=time%150;
    return {round:Math.floor(time/150),age,pass:s.field.sec+90-age,ratio:Math.min(1,age/90)};
  }
  /** 给定世界状态与目标，返回出发城、行军轨迹、时间和目的地。路径在发令时冻结。 */
  function plot(s,id){
    const f=s.field,{city,point,kind:k}=sites[id],{paths,steps,home}=f.routes;
    const line=steps[city],from=line[0];
    if(k==='cart'){
      const path=paths[from].map(n=>A.coords[n]),shortened=from!==city;
      const end=shortened?A.coords[line[1]].map((v,i)=>(v+A.coords[from][i])/2):point;
      path.push(end);
      return {point,path,travel:f.risk?120:90,from:home,shortened,to:city};
    }
    const base=grades[k]?.travel??{scout:12,boss:18,raid:24}[k];
    return {point,path:line.map(n=>A.coords[n]).concat([point]),from,travel:base+15*(line.length-1)};
  }
  return {borders,sites,ids,types,regions,grades,relics,lanes,scenery,kind,relic,group,key,label,code,nearest,distance,routes,carriage,plot};
})();
