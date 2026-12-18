const fs=require('fs');
const css=fs.readFileSync('style.css','utf8');
const sel=(a,b)=>css.slice(css.indexOf(a),css.indexOf(b,css.indexOf(a)));
fs.writeFileSync('style.css',css.slice(0,css.indexOf('/* Ten-wave raid */'))+`
/* Real-time combat and shared chakra reels */
.raidTeam,.manaRow,.raidTools,.waveInfo,.raidSheet footer{display:flex;align-items:center;justify-content:space-between}
.raidTools button,.bookKey{min-height:3.4rem;padding:0 1rem;color:#fbe3b1;background:linear-gradient(#2a2424ee,#100f15ee);border:1px solid #996a3f;box-shadow:inset 0 0 0 .18rem #110c10;}
`+sel('.raidTools .engaged {','.orders {\n  top: auto;').replace('bottom: 16.3rem','bottom: var(--dock)').replace('  isolation: isolate;', '  --dock:clamp(28rem,43%,37rem); isolation: isolate;').replace('padding: 1.15rem 1.55rem 1rem','padding: .65rem 1.4rem .45rem').replace('margin: 1rem 0 0.48rem','margin: .55rem 0 .4rem').replace('top: 39%','top: 38%').replaceAll('.energy',' .manaGauge')+`
.orders{
 top:auto;height:var(--dock);padding:.3rem 1.65rem .7rem;z-index:2;
 display:grid;grid-template-rows:14% 12% 46% 11% 17%;justify-items:stretch;align-items:center;
 background:radial-gradient(ellipse at 50% 100%,#72221075,transparent 65%),
 repeating-radial-gradient(ellipse at 0 105%,transparent 0 .75rem,#b0844610 .78rem .85rem),
 linear-gradient(175deg,#211a1a,#0f0c14 50%,#211412);
 border-top:.15rem solid #e8b661;box-shadow:0 -.35rem 1.6rem #08060aca,inset 0 .23rem #512210;
}
.raidTeam{gap:.65rem;}
.raidAlly{display:flex;gap:.55rem;align-items:center;flex:1;font:1.53rem var(--brush);color:#ffecc5;}
.raidAlly .art{border-radius:50%;width:3.4rem;border:1px solid #dcb168;}
.raidAlly>div:last-child{flex:1;}
.raidAlly .vital{height:.44rem;margin-top:.25rem;}
.vital i{background:linear-gradient(#91ffad,#44b795);}
.downed{filter:grayscale(1);opacity:.56;}
.bookKey{gap:.45rem;min-height:3.25rem;font:1.54rem var(--brush);padding:0 .85rem;}
.manaRow{gap:.85rem;line-height:1;}
.manaRow span{font:1.75rem var(--brush);color:#b9efff;}
.manaRow b{font:bold 1.36rem Georgia;width:6.1rem;text-align:right;color:#beebfc;}
.manaGauge{position:relative;flex:1;height:1.35rem;padding:.16rem;transform:skew(-12deg);border:1px solid #a9885e;}
.manaGauge i{background:linear-gradient(#c5fff7,#5be4ff 32%,#087ae2 80%,#50d7ff);box-shadow:0 0 .7rem #3baeff;transition:transform .14s ease-out;}
.manaGauge:after{content:"";position:absolute;inset:.16rem;background:repeating-linear-gradient(90deg,transparent 0 calc(12.5% - 1px),#0f112998 calc(12.5% - 1px) 12.5%);}
.reelBox{
 width:100%;height:100%;max-height:14.65rem;display:grid;grid-template-rows:12% 76% 12%;
 padding:0 1.35rem;align-items:center;position:relative;
 border:.18rem solid #f2c071;border-radius:1.25rem;
 box-shadow:inset 0 .25rem .3rem #ffe09680,inset 0 -.3rem .25rem #3d0f0b,0 .35rem .7rem #030206;
 background:linear-gradient(90deg,#330906,#a32b19 2%,transparent 7% 93%,#8f1c13 98%,#360805),linear-gradient(#c33f20,#66120e 14%,#330b0b 49%,#5f130d 90%,#a12313);
}
.reelBox:before,.reelBox:after{content:"";position:absolute;top:50%;border-block:.85rem solid transparent;border-left:1.17rem solid #ffdb76;filter:drop-shadow(0 .15rem .1rem #250000);}
.reelBox:before{left:.1rem;transform:translateY(-50%);}
.reelBox:after{right:.1rem;transform:translateY(-50%) rotate(180deg);}
.reelLights{height:100%;background:radial-gradient(circle,#ffe9a6 0 .18rem,#e69732 .21rem .3rem,#46140e .32rem .41rem,transparent .43rem) center/8.33% 100% repeat-x;}
.slotLane{background:#170a09;height:100%;display:grid;grid-template-columns:repeat(3,1fr);gap:.32rem;padding:.27rem;border-radius:.5rem;box-shadow:0 0 0 .16rem #edb955,0 .25rem .35rem #050307;}
.slotWindow{position:relative;height:100%;min-height:0;overflow:hidden;border-radius:.25rem;background:#efc180;isolation:isolate;}
.slotLane{grid-template-rows:100%;}
.reelTape,.slotFace{width:100%;height:100%;}
.slotFace{position:relative;display:grid;place-items:center;overflow:hidden;}
.slotFace .art{position:absolute;inset:0;aspect-ratio:auto;display:grid;align-content:center;}
.slotFace .art .item{width:100%;aspect-ratio:1;}
.slotFace b{position:absolute;bottom:0;z-index:1;left:0;right:0;text-align:center;color:#fff2c6;font:1.85rem/1.32 var(--brush);text-shadow:0 .14rem .24rem #000;background:linear-gradient(transparent,#180a0de8 56%,#150c10);}
.slotWindow:after{content:"";position:absolute;inset:0;box-shadow:inset 0 .7rem .85rem -.3rem #2a11089e,inset 0 -.5rem .6rem -.25rem #15041291,inset 0 0 .25rem #321900;pointer-events:none;}
.slotWindow em:not(:empty){position:absolute;top:.2rem;left:.25rem;z-index:2;background:#891f0d;color:#ffe59e;font:1.28rem var(--brush);padding:.17rem .4rem;}
.slotFace.joker{background:radial-gradient(#fff1b6,#cb7a28 48%,#6e1c0d);}
.slotFace.joker .wild{width:65%;height:72%;margin-bottom:12%;filter:drop-shadow(0 0 .45rem #ffee87);}
.stopped .slotFace{animation:reelBounce .21s ease-out;}
@keyframes reelBounce{0%{transform:translateY(-14%)}45%{transform:translateY(7%)}100%{transform:translateY(0)}}
.litReel:after{z-index:3;box-shadow:inset 0 0 0 .23rem #fff5a8,inset 0 0 1.65rem .28rem #ffb429;}
.litReel b{color:#ffe478;background:linear-gradient(transparent,#a0210f 70%);}
.slotMessage{text-align:center;color:#ffe2a0;font-size:1.32rem;white-space:nowrap;}
.spinKey{justify-self:center;width:28rem;height:100%;max-height:5.6rem;border-radius:.7rem;gap:1.5rem;box-shadow:inset 0 0 0 .2rem #6d2111,inset 0 .4rem .6rem #ffd46b6e,0 .22rem #36100a,0 .38rem .75rem #000a;border:.15rem solid #ffd488;background:linear-gradient(#f54025,#c21d0d 54%,#871209);text-shadow:0 .18rem .14rem #590f0c;}
.spinKey strong{font:2.58rem var(--brush);color:#fff7d2;}
.spinKey span{border-left:1px solid #f0c6789c;padding-left:1.5rem;font-weight:bold;font-size:1.48rem;color:#ffeab9;}
.spinKey:disabled{filter:saturate(.48) brightness(.79);}
.spinKey:enabled{animation:spinReady .75s ease-in-out alternate infinite;}
@keyframes spinReady{to{box-shadow:inset 0 0 1.35rem #ff973d,0 0 1.27rem #ff7c25ac;}}
.hasSpin .reelLights,.awakened .reelLights{filter:brightness(1.52) drop-shadow(0 0 .35rem #ffb519);}
.awakened .orders,.jackpot .orders{background:radial-gradient(ellipse at center,#dc5717,#5a150d 63%,#1c0a10);box-shadow:inset 0 0 2rem #ffaf37a1,0 -.35rem 1.6rem #ff68144d;}
.awakened .slotMessage,.jackpot .slotMessage{color:#fff6ba;font:1.8rem var(--brush);text-shadow:0 .1rem .25rem #460a00;}
.awakened .spinKey{background:linear-gradient(#fff287,#f18b19 52%,#ca510d);border-color:#fff2b0;}
.awakened .spinKey strong,.awakened .spinKey span{color:#501305;text-shadow:0 .1rem .15rem #ffda72;}
.awakened .duel:before{background:radial-gradient(ellipse at center,#ed6a1817 37%,#a51b0a66);box-shadow:inset 0 0 3.5rem #fbb33d96;}
@media(min-aspect-ratio: 11/20){.raidHead{padding-top:.4rem;}.forecast{font-size:1.38rem;margin-top:.25rem;}.waveInfo{margin-top:.35rem;}.comboCount b{font-size:3.1rem;}.raidTools button{min-height:3.4rem;}.slotFace b{font-size:1.54rem;}.slotMessage{font-size:1.27rem;}}
`+sel('.decision:not([hidden]) {','.sealGrid {')+css.slice(css.indexOf('.raidStats {')));

