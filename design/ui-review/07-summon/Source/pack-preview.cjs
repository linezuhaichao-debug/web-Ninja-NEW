const fs=require('fs'),path=require('path'),crypto=require('crypto');
process.chdir(path.join(__dirname,'..'));
const rows=require('../sprites.json').sprites;
const b64=(file,mode='image/png')=>'data:'+mode+';base64,'+fs.readFileSync(file).toString('base64');
for(const r of rows){
 let file='Unity/Assets/MoonriseSummon/'+r.category+'/'+r.file;
 if(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')!==r.sha256)throw Error(r.id);
 r.url=b64(file)
}
const html=fs.readFileSync('Source/review.html','utf8')
.replace('/* ASSEMBLY */',()=>fs.readFileSync('Source/assemble.js','utf8'))
.replace('/* DATA */',()=>JSON.stringify({rows,font:b64('Source/brush.woff2','font/woff2')}));
fs.writeFileSync('index.html',html);
console.log('Preview',rows.length,'separate sprites, embedded for offline use')
