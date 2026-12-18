const fs=require('fs')
let base=fs.readFileSync('.test/pace-base.js','utf8')
let [, , hp, size, hit='0.07', regen='0.18', overlap='0']=process.argv
let code=base.replace(/const waveHP[^;]+;/,'const waveHP=['+hp+'];').replace(/const waveCount[^;]+;/,'const waveCount=['+size+'];').replaceAll('=== 10','=== 5').replaceAll('id === 1 || id === 5)','id === 1 || id === 10)').replace('w === 6 ? nightBoss','w === 3 ? nightBoss').replace('w === 5 || w === 9','w === 4').replace('Math.min(9,','Math.min(4,').replace('f.scrolls.length === 5','f.scrolls.length === 2').replace('w * 9','w * 18').replace('u.wave * 0.035','u.wave * '+hit).replace('0.18 :',regen+' :').replace(' * 0.37',' * '+overlap)
code=code.replace('stages[f.index].atk *', '[42,60,78,96,114,130][f.index] *')
fs.writeFileSync('.test/pace-try.js',code)

