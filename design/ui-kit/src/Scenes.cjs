module.exports=k=>{
const {part,kit,path,fs,add}=k;
const img=(id)=>path.join(kit,'Illustration',id+'.png');
const src=id=>'Illustration/'+id+'.png';
for(let [id,refs] of [['summon','01 07L 12L 14L 15L'],['collection','02L 02C 16L'],['bag','02R 06L 17R'],['profile','03L 04L 05L 16C 16R'],['river','08L 08C 08R'],['field','08L 09L 10L 11L'],['dusk','11R']]){
 add('bg.'+id,'bg.full',refs,{file:img(id),cover:true},{rgb:true,source:src(id)})
}
part('chapter.art','card.stage',[1024,256],'cover',null,{L:{w:944,h:236}});
for(let i=0;i<6;i++)add('bg.stage.0'+(i+1),'chapter.art','07L',{file:img('villages'),crop:[0,i*256+5,1024,246],cover:true},{source:src('villages')+'#'+i,rgb:true});
part('duo.art','scene.duo',null,'alpha');part('boss.art','scene.boss',null,'alpha');
part('prop.lantern',null,[180,402],'alpha');
for(let [id,f,refs,pivot] of [
 ['duo','duo.art','01',[.5,0]],['victory','scene.end','11L',[.5,0]],['defeat','scene.end','11R',[.5,0]],
 ['boss','boss.art','07L',[.5,0]],['empty','scene.empty','10R'],['leap','scene.leap','14L'],['pile','scene.pile','15L'],['logo','scene.logo','14L'],
 ['eaves','roof.tiles','01 14L'],['lantern','prop.lantern','01',[.5,1]]]){
 add('scene.'+id,f,refs,{file:img(id),trim:true,fit:.985},{source:src(id),pivot,art:id==='logo'})
}
part('field.bridge',null,[1536,1024],'alpha',null,{L:{w:1080,h:720}});
add('scene.bridge','field.bridge','08L 08C 08R',{file:img('bridge')},{pivot:[.5,0],source:src('bridge')});
}
