/** 运行 node design/war-map/play/build.cjs，在上层目录生成可独立离线打开的两份 HTML。 */
const fs=require('node:fs');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const write=(file,content)=>fs.writeFileSync(path.join(__dirname,'..',file),content.trim()+'\n','utf8');
const asset=(name,type='image/webp')=>'url(data:'+type+';base64,'+fs.readFileSync(path.join(__dirname,name)).toString('base64')+')';
const font='@font-face{font-family:Moon;src:'+asset('art/标题字.woff2','font/woff2')+' format("woff2");font-display:swap}';
const keys={face0:'v10.head0',face1:'v10.head1',face2:'v10.head2',face3:'v10.head3',face4:'v10.beast0',fox:'nav.fox',swords:'nav.battle',ninja:'symbol.ninja',star:'symbol.star',scroll:'skill.scroll',coin:'money.coin'};
const portraits={'face0':'.i-hero0,','face1':'.i-hero1,','face2':'.i-hero2,','face3':'.i-hero3,','face4':'.i-pet0,'};
Object.assign(keys,{hero4:'face.04',hero5:'face.05',pet1:'v10.beast1',bag:'nav.bag',summon:'nav.summon',moon:'art.moon',ore:'money.ruby',guild:'v10.shuriken'});
const icons=Object.entries(keys).map(([cls,file])=>(portraits[cls]||'')+'.i-'+cls+'{background-image:'+asset('../../../assets/ui/'+file+'.webp')+'}').join('\n');
const backgrounds=Object.entries({world:'舆图',wild:'城郊',land:'原野',keeps:'城楼',seals:'秘藏',seven:'七镇',five:'五镇'}).map(([k,name])=>'--'+k+':'+asset('art/'+name+'.webp')+';');
const inline=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\((https:\/\/[^\s"()]+)\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

/** 转换此规则文档用到的 Markdown 子集。输入为纯文本，返回带锚点的正文 HTML。 */
function documentBody(raw){
  const lines=raw.trim().split(/\r?\n/),parts=[],toc=[];
  for(let i=0;i<lines.length;){
    const s=lines[i++].trim();
    if(!s)continue;
    if(s.startsWith('# ')){parts.push('<h1>'+inline(s.slice(2))+'</h1>');continue}
    if(s.startsWith('## ')){
      const id='rule'+(toc.length+1),txt=inline(s.slice(3));
      if(!toc.length)parts.push('@@TOC@@');
      toc.push('<a href="#'+id+'">'+txt+'</a>');
      parts.push('<h2 id="'+id+'">'+txt+'</h2>');continue;
    }
    if(s.startsWith('|')){
      const tr=(line,tag)=>'<tr>'+line.slice(1,-1).split('|').map(v=>'<'+tag+'>'+inline(v.trim())+'</'+tag+'>').join('')+'</tr>';
      let html='<div class="tableArea"><table><thead>'+tr(s,'th')+'</thead><tbody>';i++;
      while(lines[i]?.startsWith('|'))html+=tr(lines[i++],'td');
      parts.push(html+'</tbody></table></div>');continue;
    }
    if(/^(-|\d+\.) /.test(s)){
      const tag=s[0]==='-'?'ul':'ol',ele=line=>'<li>'+inline(line.replace(/^(-|\d+\.) /,''))+'</li>';
      let html='<'+tag+'>'+ele(s);
      while(/^(-|\d+\.) /.test(lines[i]))html+=ele(lines[i++]);
      parts.push(html+'</'+tag+'>');continue;
    }
    parts.push('<p>'+inline(s)+'</p>');
  }
  return parts.join('\n').replace('@@TOC@@','<nav class="toc">'+toc.join('')+'</nav>');
}
const body=documentBody(read('../月轮川·城战玩法规则.md'));
const manualStyle=read('guide.css');
// 单独阅读的手册包含实机界面对照图。试玩内已有真实地图，只需内嵌同源文字。
const preview='data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'art/界面预览.png')).toString('base64');
const sheet='<figure class="preview"><div><img src="'+preview+'" width="1250" height="946" alt="从左至右为大世界近景、秘藏总览和占领详情"></div>'+
  '<figcaption>点地图实体直接操作，也可从右侧入口查找秘藏。<button type="button" aria-pressed="false" onclick="const full=this.closest(\'figure\').classList.toggle(\'full\');this.ariaPressed=String(full);this.textContent=full?\'适应页宽\':\'放大看图\'">放大看图</button></figcaption></figure>';
const illustrated=body.replace('<h2 id="rule2"',()=>sheet+'<h2 id="rule2"');
const manual='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<title>月轮川 · 大世界与城战规则</title><style>'+font+manualStyle+
  'body{background:#192342;margin:0}main{max-width:940px;margin:auto;box-sizing:border-box}.manualTools{padding:12px;display:flex;align-items:center;gap:18px;justify-content:center}'+
  '.manualTools a,.manualTools button{display:inline-flex;text-decoration:none;align-items:center;background:#ffca47;color:#101328;border:0;padding:0 18px;min-height:44px;font:700 15px sans-serif;cursor:pointer;border-radius:5px}</style>'+
  '<div class="manualTools"><a href="月轮川·城战试玩.html">进入试玩</a><button onclick="window.print()">打印 / 保存 PDF</button></div><main class="document">'+illustrated+'</main></html>';
const css=[font,':root{'+backgrounds.join('\n')+'}',icons,...['base','atlas','panels','guide','field','panorama','outlands','relic'].map(k=>read(k+'.css'))].join('\n');
const js=['world','battle','districts','expedition','campaign','render','camera','march','panorama','field-view','formation','field-panels','relic-panels','sections','dialogs','app'].map(k=>read(k+'.js')).join('\n');
new Function(js);
const screen=read('screen.html').replace('/*ATLAS_CSS*/',()=>css).replace('<!--DOC-->',()=>body).replace('/*ATLAS_JS*/',()=>js);
write('月轮川·城战玩法规则.html',manual);
write('月轮川·城战试玩.html',screen);
console.log('已生成城战试玩与规则手册。');
