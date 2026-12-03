// Preserved Vercel build archive expects a pinned functional source, not demo main.
const {execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const dir=path.resolve('.matchter-functional-source');
const revision=process.env.MATCHTER_FUNCTIONAL_REVISION;
if(!/^[a-f0-9]{40}$/.test(revision||''))throw Error('Pinned functional revision required');
fs.mkdirSync(dir,{recursive:true});
execFileSync('git',['init','-q',dir]);
execFileSync('git',['-C',dir,'fetch','--depth=1','https://github.com/mrseguel/MATCHTER.git',revision],{stdio:'inherit',timeout:90000,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}});
execFileSync('git',['-C',dir,'checkout','--detach','FETCH_HEAD'],{stdio:'inherit'});
if(execFileSync('git',['-C',dir,'rev-parse','HEAD'],{encoding:'utf8'}).trim()!==revision)throw Error('Wrong source commit');
for(const p of ['package.json','client/package.json','server/package.json'])fs.copyFileSync(path.join(dir,p),p);
console.log('MATCHTER functional source verified: '+revision);
