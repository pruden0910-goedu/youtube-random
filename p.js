const {chromium,devices}=require('playwright-core');
(async()=>{const b=await chromium.launch({channel:'chrome'});const c=await b.newContext({...devices['Galaxy S9+'],locale:'ko-KR'});const p=await c.newPage();
await p.goto('https://m.youtube.com/watch?v=dQw4w9WgXcQ&hl=ko');await p.waitForTimeout(8000);await p.screenshot({path:'s1.png'});
console.log('RES',JSON.stringify(await p.evaluate(async()=>{
 const out={};const V={WEB:['WEB','2.20261201.00.00'],MWEB:['MWEB','2.20261222.00.00'],REMIX:['WEB_REMIX','1.20261201.01.00'],EMB:['WEB_EMBEDDED_PLAYER','1.20261201.00.00'],TV:['TVHTML5','7.20261201.00.00'],VR:['ANDROID_VR','1.60.19'],IOS:['IOS','20.10.4'],AND:['ANDROID','20.10.38'],CRE:['WEB_CREATOR','1.20261201.00.00']};
 const post=async(u,b)=>{const r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});return [r.status,await r.text()]};
 const ctx=n=>({client:{clientName:V[n][0],clientVersion:V[n][1],hl:'ko',gl:'KR'}});
 for(const id of ['tlcEurH9Cpg','dQw4w9WgXcQ'])for(const n in V){const [s,t]=await post('/youtubei/v1/player?prettyPrint=false',{context:ctx(n),videoId:id,contentCheckOk:true,racyCheckOk:true});out[n+id.slice(0,2)]=[s,t.length,(t.match(/"category":"[^"]*"/)||[])[0],(t.match(/"status":"[^"]*"/)||[])[0]]}
 let [s,t]=await post('/youtubei/v1/search?prettyPrint=false',{context:ctx('REMIX'),query:'클래식',params:'EgWKAQIQAWoMEA4QChADEAQQCRAF'});out.remix=[s,t.length,(t.match(/musicResponsiveListItemRenderer/g)||[]).length];
 [s,t]=await post('/youtubei/v1/search?prettyPrint=false',{context:ctx('MWEB'),query:'클래식',params:'EgIQAQ=='});out.mweb=[s,t.length,[...new Set([...t.matchAll(/"videoId":"([\w-]{11})"/g)].map(m=>m[1]))].length,[...new Set([...t.matchAll(/"(\w+(?:Renderer|ViewModel|Model))"/g)].map(m=>m[1]))].slice(0,40)];
 [s,t]=await post('/youtubei/v1/next?prettyPrint=false',{context:ctx('WEB'),videoId:'tlcEurH9Cpg'});out.next=[s,t.length,(t.match(/.{60}(?:카테고리|"음악"|"Music").{60}/g)||[]).slice(0,4)];
 const P=document.getElementById('movie_player')||document.querySelector('.html5-video-player');out.dom=[document.title,location.href,document.body.innerText.slice(0,200)];if(!P)return out;const v=document.querySelector('video');try{P.playVideo()}catch(e){}
 await new Promise(r=>setTimeout(r,4000));P.loadModule('captions');await new Promise(r=>setTimeout(r,2500));
 const st=()=>[v&&v.currentTime,P.getPlayerState&&P.getPlayerState(),JSON.stringify(P.getOption('captions','track')),(P.getOption('captions','tracklist')||[]).map(x=>x.languageCode+(x.kind||'')),!!P.querySelector('.ytp-caption-window-container'),(P.querySelector('.caption-window')||{}).innerText];
 out.c0=st();P.setOption('captions','track',{languageCode:'ko'});P.seekTo&&P.seekTo(45,true);await new Promise(r=>setTimeout(r,4000));out.c1=st();P.setOption('captions','track',{});await new Promise(r=>setTimeout(r,1500));out.c2=st();
 return out}).catch(e=>String(e))));
await p.screenshot({path:'s2.png'});await b.close()})()
