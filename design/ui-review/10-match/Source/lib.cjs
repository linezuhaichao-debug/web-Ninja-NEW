const fs=require('fs'),path=require('path'),url=require('url');
process.chdir(path.join(__dirname,'..'));
const base='Unity/Assets/',file=p=>url.pathToFileURL(path.resolve(p)).href;
const png=r=>base+r.pack+'/'+r.category+'/'+r.file;
const sha=p=>require('crypto').createHash('sha256').update(fs.readFileSync(p)).digest('hex');
async function run(fn){
 const {chromium}=require(require.resolve('playwright-core',{paths:[path.resolve('../../../.test'),process.cwd()]}));
 const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']});
 try{const p=await b.newPage({reducedMotion:'reduce'});await p.goto(file('Source/Paint/page.png'));await p.addScriptTag({content:'const spinBook='+JSON.stringify(require('../spin-samples.json'))+';'});await fn(p)}
 finally{await b.close()}
}
module.exports={fs,path,base,png,sha,file,run};
