const {fs}=require('./lib.cjs');
const trace=require('../Proof/layout.json'),assets=new Map(require('../sprites.json').sprites.map(r=>[r.id,r]));
const csv=[['设备宽度','界面','层级','切图','源宽','源高','显示宽','显示高','模式','横纵比误差%','核对']];
const vertical=new Set('art.card v10.bagrack art.page v10.equipfloor v10.geardialog art.stage v10.trainframe v10.stripstage v10.partyroll v10.partyedit art.deck v10.pauseframe v10.spellframe v10.bloodframe art.prizeframe art.ledger art.chance art.profilebox art.walletbox v10.petselect v10.petfloor'.split(' '));
let bad=[],summary={},controls={};
for(let [id,screen] of Object.entries(trace))for(let [phase,k,sx,sy,sw,sh,x,y,W,H,a,b,c,d] of screen.log){
 const {px:[w,h],unityBorder:edge}=assets.get(k);
 let mode='等比',flex=false,limit=.001;
 if(vertical.has(k)||k==='mark.hit'||k==='cell'||k==='nav.plinth'){
   const hor=k==='mark.hit',inset=k==='cell'||k==='nav.plinth'?2:0;
   flex=hor?(sx>0&&sx+sw<w):(sy>inset&&sy+sh<h-inset);
   mode=flex?'中段适配':'端部保形';limit=.014;
 }else if(k==='cabinet.clean'&&sy>0){
   flex=sy>100;mode=flex?'柜体分段':'柜顶保形';limit=.01;
 }else if(edge?.length===4&&(sw<w||sh<h)){
   flex=(sx>0&&sx+sw<w)||(sy>0&&sy+sh<h);
   mode=flex?'九切中段':'九切角';limit=.03;
 }
 const rx=W*Math.hypot(a,b)/sw,ry=H*Math.hypot(c,d)/sh;
 const skew=Math.abs(rx/ry-1),ok=sw>0&&sh>0&&W>0&&H>0&&(flex||skew<=limit);
 const rec=[...id.split('-'),phase,k,sw,sh,W,H,mode,+(skew*100).toFixed(4),!ok?'异常':flex?'可变':'通过'];
 if(!ok)bad.push(rec);
 if(/^(recap\.(stage|first|reward|track|life)|tome\.(learned|short|long)|guide\.(tabOn|tabOff|stagePlate)|trim\.(check|position|formation)|mount\.(back|zoom|arrow|lens|sun|paper)|detail\.(petOn|petOff|back)|mini\.|mid\.|tab\.|btn\.|trim\.(collection|gearName|transfer|wash|rays|toolbar|inkName|inkShort|gain|material|picked|empty|choice|statRow|tab|ticket|heal|yellow)|art\.(goldedge|cta|spin|sun|sky|jade)|v10\.(ivorykey|mintkey))/.test(k)){
  (controls[k]??=new Set()).add(Math.round(W)+'×'+Math.round(H));if(flex||skew>.001)bad.push(rec)
 }
 summary[mode]=(summary[mode]||0)+1;csv.push(rec)
}
fs.writeFileSync('Proof/key-ratios.csv','\uFEFF'+csv.map(a=>a.join(',')).join('\r\n'));
const sizes=Object.entries(controls).map(([k,v])=>[k,...v]);
fs.writeFileSync('Proof/control-sizes.csv','\uFEFF切图,尺寸一,尺寸二,尺寸三\r\n'+sizes.map(a=>a.join(',')).join('\r\n'));
console.log(summary,'controls',sizes,'bad',bad.length,bad.slice(0,3));
if(bad.length||sizes.some(a=>a.length>4)||Object.keys(trace).length!==96)process.exitCode=1;
