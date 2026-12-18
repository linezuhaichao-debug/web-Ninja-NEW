const { chromium }=require('playwright-core'),fs=require('fs');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage();
await p.goto('file:///D:/NinjaWars/index.html');
const out=await p.evaluate(async({src,effects})=>{
battleAtlas.src=src;await battleAtlas.decode();
const cv=document.createElement('canvas');cv.width=1680;cv.height=1200;
const c=cv.getContext('2d');c.fillStyle=pigment.mist;c.fillRect(0,0,1680,1200);c.lineJoin='round';const fx=inkEffects(c);
const pts=[];
for(const [i,id] of [0,2,3,4,12,6].entries()){
 const draw=createPuppet(id,battleAtlas);
 const ts=[.07,.17,.222,.256,.29,.349,.42,.545];
 const row=[id];
 for(const [j,time] of ts.entries()){
 c.save();c.translate(97+210*j,187+i*200);c.scale(1.19,1.19);c.fillStyle=pigment.slate;c.fillRect(-46,0,106,1.5);
 let t=time/.66;
 let world=draw(c,'attack',t);
 const {x,y,c:cos,s:sin}=world.edge;
 let L=({0:51,2:58,3:44,4:61,12:35,6:59})[id];row.push([Math.round(x+L*cos),Math.round(y+L*sin)]);
 if(effects&&id<6)fx.meleeSweep({u:{id},x:0,y:0,t,hand:world.edge,size:1},time-.29,false);
 c.restore()
 }
 pts.push(row)
}
return {img:cv.toDataURL().split(',')[1],pts}
},{src:'data:image/png;base64,'+fs.readFileSync('assets/combat.png').toString('base64'),effects:!!process.argv[2]});
fs.writeFileSync('.test/downcut.png',Buffer.from(out.img,'base64'));
console.log(JSON.stringify(out.pts));}finally{await b.close()}})()
