const {JSDOM}=require('jsdom'),{buildSync}=require('esbuild'),assert=require('node:assert/strict'),fs=require('node:fs');
const dom=new JSDOM('<div id="root"></div>',{url:'https://conecta.test/',pretendToBeVisual:true});
global.window=dom.window;global.document=dom.window.document;global.IS_REACT_ACT_ENVIRONMENT=true;
const id='c0de1207-0001-4000-8000-000000000001',client={getJWTToken:async()=>'test.jwt.signature'},calls=[];
global.fetch=async(url,options)=>{const u=new URL(url,'https://conecta.test');calls.push([u.pathname,u.searchParams.get('slot'),options.headers.Authorization]);assert.equal(u.searchParams.get('profileId'),id);return {ok:true,json:async()=>u.pathname.endsWith('/photo')?{photo:{mediaType:'image/jpeg',base64:'AAEC'}}:{id,published:true,photos:['avatar','cover','work1','work2','work3'],details:{years:12,experience:'Experiencia de prueba',training:'Formación de prueba'},highlights:[{title:'Trabajo de prueba',description:'Descripción de prueba'}]}}};
const outfile='scripts/.conecta-published-media-test.cjs';
buildSync({entryPoints:['client/src/features/auth/ConectaPublishedMedia.jsx'],bundle:true,platform:'node',format:'cjs',external:['react','react-dom'],loader:{'.css':'empty'},outfile,logLevel:'silent'});
const React=require('react'),{act}=React,{createRoot}=require('react-dom/client'),{PublishedAvatar,PublishedProfilePortfolio,PublishedProfileExperience}=require('./.conecta-published-media-test.cjs');
const root=createRoot(document.getElementById('root'));
const wait=()=>new Promise(r=>setTimeout(r,30));
(async()=>{try{
 await act(async()=>{root.render(React.createElement(React.Fragment,null,React.createElement(PublishedAvatar,{client,id,initials:'CM'}),React.createElement(PublishedProfilePortfolio,{client,id}),React.createElement(PublishedProfileExperience,{client,id})));await wait()});
 await act(async()=>await wait());
 assert.equal(document.querySelectorAll('img').length,4);
 assert.equal(document.querySelectorAll('.cn-work-photo').length,3);
 assert.match(document.body.textContent,/12 años de experiencia/);
 assert.match(document.body.textContent,/Formación de prueba/);
 assert.match(document.body.textContent,/Trabajo de prueba/);
 await act(async()=>document.querySelector('.cn-work-photo').click());
 assert.ok(document.querySelector('.cn-image-viewer'));
 await act(async()=>document.querySelector('.cn-image-viewer button').click());
 assert.equal(document.querySelector('.cn-image-viewer'),null);
 assert.ok(calls.every(c=>c[2]==='Bearer test.jwt.signature'));
 console.log('MATCHTER_CONECTA_PUBLISHED_MEDIA_SMOKE_OK');
 }finally{await act(async()=>root.unmount());dom.window.close();fs.rmSync(outfile,{force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
