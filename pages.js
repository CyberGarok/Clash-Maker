const DIRS=['csv_client','csv_logic','sc','tilemaps','locations','sfx','music'];let APK=new Map;
async function readApk(file,re=/^assets\/(?:.*\/)?(csv_client|csv_logic|sc|tilemaps|locations|sfx|music)\/.+$/){const b=new Uint8Array(await file.arrayBuffer()),v=new DataView(b.buffer);let e=b.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('APK ?');
const out=new Map;let o=v.getUint32(e+16,true);for(let i=v.getUint16(e+10,true);i--;){const method=v.getUint16(o+10,true),size=v.getUint32(o+20,true),nl=v.getUint16(o+28,true),local=v.getUint32(o+42,true),name=new TextDecoder().decode(b.subarray(o+46,o+46+nl));
o+=46+nl+v.getUint16(o+30,true)+v.getUint16(o+32,true);const m=name.match(re);if(!m)continue;
const start=local+30+v.getUint16(local+26,true)+v.getUint16(local+28,true);let d=b.slice(start,start+size);if(method===8)d=new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());out.set(name,{dir:m[1],data:d})}return out}
async function openApk(file){if(!leave())return;const files=await readApk(file),missing=DIRS.filter(d=>![...files.values()].some(f=>f.dir===d));if(!files.size)return alert(tr('Aucun dossier du jeu dans assets.|No game folder in assets.'));
reset();APK=files;const pname=file.name.replace(/\.apk$/i,'');for(const[path,f]of files){const name=path.split('/').pop(),x=new File([f.data],name);if(f.dir==='sc')addSC([x]);else if(f.dir.startsWith('csv')&&path.endsWith('/'+f.dir+'/'+name)&&name.endsWith('.csv')){SIDE[name.slice(0,-4)]=f.dir;await load(x)}}
if(missing.length)alert(tr('Dossiers manquants : |Missing folders: ')+missing.join(', '));await idb('put',files,'apk:'+pname);await idb('delete','sc:'+pname);await idb('delete','data:'+pname);if(Object.keys(F).length){start(pname,true);persist()}else{proj=pname;gfx()}}
exportAll=async function(){const root=proj.replace(/[^\w-]+/g,'_')||'project',out=new Map([...APK].map(([p,f])=>[p,f.data]));
const at=(dir,name)=>[...APK.keys()].find(p=>APK.get(p).dir===dir&&p.endsWith('/'+name))||'assets/'+dir+'/'+name;
for(const s of Object.values(SCF))for(const f of[s.main,s.tex])if(f&&![...out.keys()].some(p=>p.endsWith('/sc/'+f.name)))out.set(at('sc',f.name),new Uint8Array(await f.arrayBuffer()));
for(const[n,x]of Object.entries(dump())){const dir=SIDE[n]||(CLIENT.includes(n)?'csv_client':'csv_logic');out.set(at(dir,n+'.csv'),x)}
for(const[p,d]of await scFiles('assets'))out.set(at('sc',p.split('/').pop()),d);download(root+'.zip',zip([...out]))};
// GIF : palette par image, index 0 transparent, LZW sans compression
function gifMake(frames,fps){const w=frames[0].width,h=frames[0].height,o=[],u=n=>o.push(n&255,n>>8),txt=t=>[...t].forEach(c=>o.push(c.charCodeAt(0)));txt('GIF89a');u(w);u(h);o.push(0,0,0);o.push(33,255,11);txt('NETSCAPE2.0');o.push(3,1,0,0,0);
for(const cv of frames){const p=cv.getContext('2d').getImageData(0,0,w,h).data,count=new Map,key=i=>(p[i]>>3)<<10|(p[i+1]>>3)<<5|p[i+2]>>3;for(let i=0;i<p.length;i+=4)if(p[i+3]>127)count.set(key(i),(count.get(key(i))||0)+1);
const pal=[...count].sort((a,b)=>b[1]-a[1]).slice(0,255).map(e=>[e[0]>>10,e[0]>>5&31,e[0]&31]),cache=new Map,near=k=>{if(!cache.has(k)){let best=0,bd=1e9;pal.forEach((c,i)=>{const d=(c[0]-(k>>10))**2+(c[1]-(k>>5&31))**2+(c[2]-(k&31))**2;if(d<bd){bd=d;best=i+1}});cache.set(k,best)}return cache.get(k)};
o.push(33,249,4,9);u(Math.max(2,Math.round(100/fps)));o.push(0,0,44);u(0);u(0);u(w);u(h);o.push(135);for(let i=0;i<256;i++){const c=pal[i-1]||[0,0,0];o.push(c[0]*8,c[1]*8,c[2]*8)}o.push(8);
let acc=0,bits=0,n=0;const block=[],flush=()=>{if(block.length)o.push(block.length,...block);block.length=0},put=c=>{acc|=c<<bits;bits+=9;while(bits>7){block.push(acc&255);acc>>=8;bits-=8;if(block.length===255)flush()}};
put(256);for(let i=0;i<p.length;i+=4){put(p[i+3]>127?near(key(i)):0);if(++n===250){put(256);n=0}}put(257);if(bits)block.push(acc&255);flush();o.push(0)}o.push(59);return new Uint8Array(o)}
const canvas=(w,h)=>el('canvas',{width:w,height:h});
function animEditor(n,name,id,at){const s=SCF[n],clip=s.doc.clips.get(id),shots=clip.frames.map((q,i)=>s.edits.get(id+':'+i)||render(s,id,i));
const x0=Math.min(...shots.map(r=>r.x0)),y0=Math.min(...shots.map(r=>r.y0)),W0=Math.max(...shots.map(r=>r.x0+r.cv.width))-x0,H0=Math.max(...shots.map(r=>r.y0+r.cv.height))-y0;
const page=(q,img,dx=0,dy=0,edited=false)=>{const cv=canvas(W0,H0);if(img)cv.getContext('2d').drawImage(img,dx,dy);return{q,cv,edited,json:null}};
let pages=shots.map((r,i)=>page(clip.frames[i],r.cv,r.x0-x0,r.y0-y0,s.edits.has(id+':'+i))),cur=Math.min(at,pages.length-1),ready=false,before='';
const pad=matchMedia('(pointer: coarse)').matches?touchPad():null,frame=pad?pad.root:el('iframe',{src:'mp/index.html'}),strip=el('div',{className:'r strip'});frame.style.cssText='width:100%;height:75vh;border:0';
const mp=()=>frame.contentWindow,flat=()=>{const c=canvas(mp().AppConfig.WIDTH,mp().AppConfig.HEIGHT);mp().Layers.convert_layers_to_canvas(c.getContext('2d'),null,false);return c};
async function show(){if(pad){pad.load(pages[cur].cv);thumbs();return}const p=pages[cur],w=p.cv.width,h=p.cv.height;await mp().FileOpen.load_json(p.json?JSON.parse(p.json):{info:{width:w,height:h,version:'4.14.0'},layers:[{id:1,name:'frame',type:'image',x:0,y:0,width:w,height:h,width_original:w,height_original:h,visible:true,opacity:100,order:1,composition:'source-over',rotate:0,is_vector:false,hide_selection_if_active:false,params:{},color:'#000000',filters:[],render_function:null,data:null}],data:[{id:1,data:p.cv.toDataURL()}]});before=flat().toDataURL();thumbs()}
function keepPage(){if(!ready)return;if(pad){if(pad.dirty()){pages[cur].cv=pad.flat();pages[cur].edited=true}return}const p=pages[cur],c=flat();if(c.toDataURL()!==before){p.cv=c;p.edited=true}p.json=mp().FileSave.export_as_json()}
const go=fn=>()=>busy(async()=>{if(!ready)return;keepPage();await fn();cur=Math.max(0,Math.min(cur,pages.length-1));await show()});
const pend=[],all=el('input',{type:'checkbox',checked:true}),act=el('select',{onchange:()=>{if(!ready)return;const f=cur,label=act.value,old=getAct(pages[f].q),qs=moveAct(pages.map(p=>p.q),f,label);pages.forEach((p,i)=>p.q=qs[i]);
if(all.checked)pend.push([f,label,old]);
thumbs()}});
function spread(){for(const[f,label,old]of pend)for(const[x,o]of s.doc.ex){const c=s.doc.clips.get(o);if(o===id||!c||actKey(x)!==actKey(name)||c.frames.length!==clip.frames.length)continue;if(!label&&getAct(c.frames[f])!==old)continue;c.frames=moveAct(c.frames,f,label);(s.dirty||=new Set).add(o)}}
function actList(){const l=getAct(pages[cur].q);act.replaceChildren(...['',...ACTS,...(l&&!ACTS.includes(l)?[l]:[])].map(v=>el('option',{value:v,textContent:v?ACTN[v]?tr(ACTN[v]):v:tr('— aucune|— none')})));act.value=l}
function thumbs(){actList();strip.replaceChildren(...pages.map((p,i)=>{const t=canvas(p.cv.width,p.cv.height);t.getContext('2d').drawImage(p.cv,0,0);t.style.cssText='max-width:56px;max-height:56px';const b=btn('',go(()=>{cur=i}),i===cur?'on':'');b.append(t,el('small',{textContent:' '+(i+1)+actMark(p.q)}));return b}))}
const pick=(label,accept,fn)=>el('label',{className:'b'},tr(label),el('input',{type:'file',accept,hidden:true,onchange:e=>{const f=e.target.files[0];e.target.value='';if(f)go(()=>fn(f))()}}));
const fitted=(q,img)=>{const k=Math.min(1,W0/(img.width||img.displayWidth),H0/(img.height||img.displayHeight)),w=(img.width||img.displayWidth)*k,h=(img.height||img.displayHeight)*k,p=page(q,null,0,0,true);p.cv.getContext('2d').drawImage(img,(W0-w)/2,(H0-h)/2,w,h);return p};
async function gifIn(f){if(!window.ImageDecoder)return alert(tr('Ce navigateur ne lit pas les GIF animés : essaie Chrome.|This browser cannot read animated GIFs: try Chrome.'));const d=new ImageDecoder({data:await f.arrayBuffer(),type:'image/gif'});await d.completed;await d.tracks.ready;const next=[];for(let i=0;i<d.tracks.selectedTrack.frameCount;i++){const{image}=await d.decode({frameIndex:i});next.push(fitted(clip.frames[Math.min(i,clip.frames.length-1)],image));image.close()}next.forEach(p=>p.q=withAct(p.q,''));pages.forEach((p,i)=>{const l=getAct(p.q);if(l){let j=Math.min(next.length-1,Math.round(i*next.length/pages.length));while(j<next.length-1&&getAct(next[j].q))j++;next[j].q=withAct(next[j].q,l)}});pages=next;cur=0}
function apply(){keepPage();const edits=new Map;pages.forEach((p,i)=>{if(p.edited)edits.set(id+':'+i,{cv:p.cv,x0,y0})});[...s.edits.keys()].filter(k=>k.startsWith(id+':')).forEach(k=>s.edits.delete(k));edits.forEach((v,k)=>s.edits.set(k,v));spread();clip.frames=pages.map(p=>({...p.q}));(s.dirty||=new Set).add(id);s.force=true;saveGfx();anim(n,name,id,cur)}
view=()=>anim(n,name,id,at);bar();const T=(a,fn)=>btn(tr(a),fn);
M.replaceChildren(btn('← '+name,()=>anim(n,name,id,at)),btn(tr('Appliquer à l’animation|Apply to animation'),()=>ready&&apply(),'go'),T('Plein écran|Full screen',()=>{if(M.classList.toggle('fs'))document.documentElement.requestFullscreen?.().catch(()=>{});else if(document.fullscreenElement)document.exitFullscreen()}),strip,
el('div',{className:'r'},T('+ Page',go(()=>{pages.splice(cur+1,0,page(withAct(pages[cur].q,''),pages[cur].cv,0,0,true));cur++})),T('Supprimer|Delete',go(()=>{if(pages.length<2)return;const[old]=pages.splice(cur,1),l=getAct(old.q),to=pages[Math.min(cur,pages.length-1)];if(l&&!getAct(to.q))to.q=withAct(to.q,l)})),pick('Remplacer|Replace','image/*',async f=>{pages[cur]=fitted(pages[cur].q,await createImageBitmap(f))}),
T('PNG',()=>{keepPage();pages[cur].cv.toBlob(b=>download(name+'_'+(cur+1)+'.png',b))}),T('Exporter GIF|Export GIF',()=>{keepPage();download(name+'.gif',new Blob([gifMake(pages.map(p=>p.cv),clip.fps)]))}),pick('Importer GIF|Import GIF','image/gif',gifIn)),el('div',{className:'r'},el('label',{},'Action frame ',act),el('label',{},all,tr(' toutes les directions et les 2 camps| all directions and both teams'))),frame);
thumbs();if(pad){ready=true;M.classList.add('fs');show();return}frame.onload=()=>{const wait=setInterval(()=>{if(!frame.isConnected)return clearInterval(wait);if(mp().FileOpen&&mp().Layers){clearInterval(wait);ready=true;busy(show)}},200)}}

const idb=(op,a,b)=>db(op==='get'?'readonly':'readwrite',o=>op==='put'?o.put(a,b):o[op](a)).catch(e=>{if(op==='put')alert(tr('Sauvegarde impossible (mémoire pleine ?). Exporte ton travail.|Could not save (storage full?). Export your work.'))});
const KEYS=['','data:','apk:','sc:'];
async function saveGfx(){if(!proj)return;const list=[];for(const[name,s]of Object.entries(SCF)){if(s.saved){list.push(s.saved);continue}if(!changed(s)||!s.main||!s.tex)continue;
list.push({name,main:s.main,tex:s.tex,sfx:s.sfx,isNew:s.isNew,blank:s.blank,adds:s.adds,rens:s.rens,dels:s.dels,edits:[...s.edits].map(([k,e])=>[k,{data:e.cv.getContext('2d').getImageData(0,0,e.cv.width,e.cv.height),x0:e.x0,y0:e.y0}]),frames:[...(s.dirty||[])].map(id=>[id,s.doc.clips.get(id).frames])})}
await idb('put',list,'sc:'+proj);const r=store('cmRecent')||[];if(!r.includes(proj))store('cmRecent',[proj,...r])}
const oldDecode=decode;decode=async function(s){await oldDecode(s);const r=s.saved;if(!r)return;for(const a of r.adds||[])addClip(s,...a);for(const x of r.rens||[])renameExport(s,...x);for(const x of r.dels||[])removeExport(s,...x);for(const[k,e]of r.edits){const cv=canvas(e.data.width,e.data.height);cv.getContext('2d').putImageData(e.data,0,0);s.edits.set(k,{cv,x0:e.x0,y0:e.y0})}for(const[id,f]of r.frames){s.doc.clips.get(id).frames=f;(s.dirty||=new Set).add(id)}delete s.saved};
const oldReset=reset;reset=function(){oldReset();APK=new Map};
const oldStart=start;start=function(name,v){const all=store('cmRecent')||[];oldStart(name,v);store('cmRecent',[name,...all.filter(x=>x!==name)])};
const oldReopen=reopen;reopen=async function(n){const apk=await idb('get','apk:'+n),sc=await idb('get','sc:'+n),data=await idb('get','data:'+n);
if(data||(!apk&&!sc)){await oldReopen(n);if(proj!==n)return}else{if(!leave())return;reset();proj=n}
if(apk){APK=apk;for(const[p,f]of apk){const name=p.split('/').pop();if(f.dir==='sc')addSC([new File([f.data],name)]);else if(f.dir.startsWith('csv'))SIDE[name.replace(/\.csv$/,'')]=f.dir}}
for(const r of sc||[])SCF[r.name]={main:r.main,tex:r.tex,sfx:r.sfx,isNew:r.isNew,blank:r.blank,edits:new Map,force:true,saved:r};if(!data&&(apk||sc))gfx()};
async function copyProject(from,to,move){for(const k of KEYS){const v=await idb('get',k+from);if(v!==undefined)await idb('put',v,k+to);if(move)await idb('delete',k+from)}
for(const k of['cmWs_','cmImg_']){const v=store(k+from);if(v)store(k+to,v);if(move)delete localStorage[k+from]}
const r=store('cmRecent')||[];store('cmRecent',move?r.map(x=>x===from?to:x):[to,...r])}
function askName(old){const n=(prompt(tr('Nom du projet|Project name'),old)||'').trim();return n&&!(store('cmRecent')||[]).includes(n)?n:''}
function projCard(n){const img=store('cmImg_'+n),open=btn('',()=>reopen(n),'t');if(img){const i=el('img',{src:img});i.style.cssText='width:96px;height:96px;object-fit:cover;display:block;margin:auto';open.append(i)}open.append(el('b',{textContent:n}));
const file=el('input',{type:'file',accept:'image/*',hidden:true,onchange:e=>busy(async()=>{const bm=await createImageBitmap(e.target.files[0]),c=canvas(192,192),k=Math.max(192/bm.width,192/bm.height);c.getContext('2d').drawImage(bm,(192-bm.width*k)/2,(192-bm.height*k)/2,bm.width*k,bm.height*k);store('cmImg_'+n,c.toDataURL('image/webp'));await home()})});
return el('div',{},open,el('div',{className:'r'},el('label',{className:'b'},'Image',file),
btn(tr('Renommer|Rename'),async()=>{const to=askName(n);if(to){await copyProject(n,to,true);if(proj===n)proj=to;await home()}}),
btn(tr('Dupliquer|Duplicate'),async()=>{const to=askName(n+' 2');if(to){await copyProject(n,to);await home()}}),
btn(tr('Supprimer|Delete'),async()=>{if(!confirm(tr('Supprimer ce projet ?|Delete this project?')+' '+n))return;for(const k of KEYS)await idb('delete',k+n);delete localStorage['cmWs_'+n];delete localStorage['cmImg_'+n];store('cmRecent',(store('cmRecent')||[]).filter(x=>x!==n));if(proj===n){reset();proj=''}await home()})))}
const oldHome=home;home=async function(){await oldHome();const h=M.querySelector('h3');if(h){while(h.nextSibling)h.nextSibling.remove();h.after(...(store('cmRecent')||[]).map(projCard))}
M.querySelector('h1').after(el('label',{className:'b go apk'},tr('📦 Ouvrir un APK|📦 Open an APK'),el('input',{type:'file',accept:'.apk',hidden:true,onchange:e=>busy(()=>openApk(e.target.files[0]))})))};
const oldBar=bar;bar=function(){M.classList.remove('fs');oldBar()};
document.head.append(el('style',{textContent:'label.b{background:var(--card);border:1px solid var(--ln);border-radius:2px;padding:9px 12px;color:var(--ink);cursor:pointer;text-align:center}label.b.go{background:var(--go);color:#162008;font-weight:700}label.apk{display:block;width:100%;box-sizing:border-box;padding:28px 12px;font-size:1.4rem;margin:0 0 12px}.fs{position:fixed;inset:0;z-index:50;background:#2b2b2e;overflow:auto;display:flex;flex-direction:column;padding:4px;max-width:none;margin:0}.fs>*{flex:none;margin:2px 0}.fs>iframe{flex:1 0 65vh;height:auto!important}.fs .strip{flex-wrap:nowrap;overflow-x:auto}'}));
home();

function addClip(s,name,id,src,fps){const d=s.doc,g=d.clips.get(src).g,b=g.b.slice();b[0]=id&255;b[1]=id>>8;if(fps)b[2]=fps;const tag={t:g.t,b};
d.tags.splice(d.tags.map(t=>CLIPS.includes(t.t)).lastIndexOf(true)+1,0,tag);d.clips.set(id,parseClip(tag));
const h=d.head,n=u16(h,17),ids=19+n*2,t=new TextEncoder().encode(name),out=new Uint8Array(h.length+3+t.length);
out.set(h.subarray(0,ids));out.set([id&255,id>>8],ids);out.set(h.subarray(ids),ids+2);out[h.length+2]=t.length;out.set(t,h.length+3);
out.set([n+1&255,n+1>>8],17);const c=u16(h,2)+1;out.set([c&255,c>>8],2);d.head=out;d.ex.unshift([name,id]);(s.adds||=[]).push([name,id,src,fps])}
async function duplicate(n,id){const s=SCF[n],name=(prompt(tr('Nom de la nouvelle animation|New animation name'))||'').trim();if(!name)return;
if(s.doc.ex.some(e=>e[0]===name)||new TextEncoder().encode(name).length>254)return alert(tr('Nom déjà pris ou trop long.|Name taken or too long.'));
const next=1+Math.max(...s.doc.tags.filter(g=>[2,18,7,15,20,21,25,33,43,44,...CLIPS].includes(g.t)).map(g=>u16(g.b,0)));addClip(s,name,next,id);
s.doc.clips.get(next).frames=s.doc.clips.get(id).frames.map(f=>({...f}));(s.dirty||=new Set).add(next);
for(const[k,e]of[...s.edits])if(k.startsWith(id+':'))s.edits.set(next+k.slice(k.indexOf(':')),e);s.force=true;await saveGfx();anim(n,name,next,0)}

function removeExport(s,name,id){const d=s.doc,h=d.head,n=u16(h,17),list=[];let o=19+n*2;for(let i=0;i<n;i++){const next=str(h,o)[1];list.push({id:u16(h,19+i*2),name:str(h,o)[0],raw:h.subarray(o,next)});o=next}
const keep=list.filter(e=>!(e.name===name&&e.id===id));if(keep.length===list.length)return;const out=[...h.subarray(0,17),keep.length&255,keep.length>>8,...keep.flatMap(e=>[e.id&255,e.id>>8]),...keep.flatMap(e=>[...e.raw]),...h.subarray(o)];d.head=Uint8Array.from(out);d.ex=d.ex.filter(e=>!(e[0]===name&&e[1]===id));(s.dels||=[]).push([name,id])}
// image recadrée pour remplir le même cadre que le modèle
async function fill(file,ref){const img=await createImageBitmap(file),cv=canvas(ref.cv.width,ref.cv.height),k=Math.max(cv.width/img.width,cv.height/img.height);cv.getContext('2d').drawImage(img,(cv.width-img.width*k)/2,(cv.height-img.height*k)/2,img.width*k,img.height*k);return{cv,x0:ref.x0,y0:ref.y0}}
const imgButton=(label,fn,c='')=>el('label',{className:'b '+c},tr(label),el('input',{type:'file',accept:'image/*',hidden:true,onchange:e=>{const f=e.target.files[0];e.target.value='';if(f)busy(()=>fn(f))}}));
async function newItem(n,model,file){const s=SCF[n],name=(prompt(tr('Nom du nouvel élément|New item name'))||'').trim();if(!name)return;
if(s.doc.ex.some(e=>e[0]===name)||new TextEncoder().encode(name).length>254)return alert(tr('Nom déjà pris ou trop long.|Name taken or too long.'));
const shot=await fill(file,s.edits.get(model+':0')||render(s,model,0)),id=1+Math.max(...s.doc.tags.filter(g=>[2,18,7,15,20,21,25,33,43,44,...CLIPS].includes(g.t)).map(g=>u16(g.b,0)));
addClip(s,name,id,model);const c=s.doc.clips.get(id);c.frames=[{...c.frames[0]}];(s.dirty||=new Set).add(id);s.edits.set(id+':0',shot);s.force=true;await saveGfx();anim(n,name,id,0)}
const listSC=openSC;openSC=async function(n){await listSC(n);const s=SCF[n];if(!s.doc)return;const usable=s.doc.ex.filter(([,id])=>s.doc.clips.get(id)?.frames.length);
const model=el('select',{},...usable.map(([x,id])=>el('option',{value:id,textContent:x})));
M.querySelector('h2').after(el('details',{},el('summary',{textContent:tr('＋ Nouvel élément avec une image|＋ New item from an image')}),el('label',{},tr('Modèle (taille et cadrage)|Template (size and framing)'),model),imgButton('Choisir l’image|Choose the image',f=>newItem(n,+model.value,f),'go')))};
const oldAnim=anim;anim=function(n,name,id,f){oldAnim(n,name,id,f);const s=SCF[n],c=s.doc.clips.get(id);if(!c)return;
M.querySelector('h2').after(el('div',{className:'r'},btn(tr('Renommer|Rename'),()=>renameItem(n,name,id)),btn(tr('Dupliquer|Duplicate'),()=>duplicate(n,id)),
imgButton('Remplacer l’image|Replace image',async file=>{s.edits.set(id+':'+f,await fill(file,s.edits.get(id+':'+f)||render(s,id,f)));s.force=true;await saveGfx();anim(n,name,id,f)}),
btn('PNG',()=>(s.edits.get(id+':'+f)||render(s,id,f)).cv.toBlob(b=>download(name+'.png',b))),
btn(tr('Supprimer|Delete'),async()=>{if(!confirm(tr('Supprimer cet élément ? Vérifie que tes CSV ne l’utilisent pas.|Delete this item? Check your CSVs do not use it.')))return;removeExport(s,name,id);s.force=true;await saveGfx();await openSC(n)})))};

const oldCheckAll=checkAll;checkAll=function(){return oldCheckAll().filter(p=>!(p.t==='arenas'&&['TrainingCamp','ArenaPvE','ArenaTvE'].includes(p.n)&&String(p.m).includes('TID_INFO_ARENA_TRAINING_CAMP')))};
// éditeur tactile : un doigt dessine, deux doigts zooment et déplacent
function touchPad(){const cv=el('canvas',{className:'ck'}),g=cv.getContext('2d',{willReadFrequently:true}),stage=el('div',{},cv),tools=el('div',{className:'r strip'}),root=el('div',{className:'pad'},stage,tools);
let tool='pen',z=1,x=0,y=0,undo=[],redo=[],changedPx=false,last=null,pinch=null;const pts=new Map;
stage.style.cssText='position:relative;overflow:hidden;flex:1;min-height:45vh;touch-action:none;background:#1a1a1c';cv.style.cssText='position:absolute;left:0;top:0;transform-origin:0 0;image-rendering:pixelated';
const place=()=>cv.style.transform=`translate(${x}px,${y}px) scale(${z})`,fit=()=>{if(!stage.clientWidth)return;z=Math.min(stage.clientWidth/cv.width,stage.clientHeight/cv.height)*.95;x=(stage.clientWidth-cv.width*z)/2;y=(stage.clientHeight-cv.height*z)/2;place()};
new ResizeObserver(fit).observe(stage);
const snap=()=>g.getImageData(0,0,cv.width,cv.height),save=()=>{undo.push(snap());if(undo.length>25)undo.shift();redo=[];changedPx=true},back=(from,to)=>{const d=from.pop();if(d){to.push(snap());g.putImageData(d,0,0);changedPx=true}};
const color=el('input',{type:'color',value:'#000000',className:'col'}),size=el('input',{type:'range',min:1,max:60,value:6});
const at=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/z,(e.clientY-r.top)/z]};
const line=(a,b)=>{g.save();g.lineCap=g.lineJoin='round';g.lineWidth=+size.value;g.strokeStyle=color.value;if(tool==='erase')g.globalCompositeOperation='destination-out';g.beginPath();g.moveTo(...a);g.lineTo(b[0]+.01,b[1]);g.stroke();g.restore()};
function fillAt([px,py]){px|=0;py|=0;const w=cv.width,h=cv.height;if(px<0||py<0||px>=w||py>=h)return;save();const d=snap(),p=d.data,o=(py*w+px)*4,from=p.slice(o,o+4),to=[1,3,5].map(i=>parseInt(color.value.slice(i,i+2),16)),seen=new Uint8Array(w*h),todo=[py*w+px];
while(todo.length){const i=todo.pop();if(seen[i])continue;seen[i]=1;if([0,1,2,3].some(k=>Math.abs(p[i*4+k]-from[k])>40))continue;p.set([...to,255],i*4);if(i%w)todo.push(i-1);if(i%w<w-1)todo.push(i+1);if(i>=w)todo.push(i-w);if(i<w*(h-1))todo.push(i+w)}g.putImageData(d,0,0)}
const two=()=>{const[a,b]=[...pts.values()],r=stage.getBoundingClientRect();return{d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,cx:(a[0]+b[0])/2-r.left,cy:(a[1]+b[1])/2-r.top}};
stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){if(last&&tool!=='move'){const d=undo.pop();if(d)g.putImageData(d,0,0)}last=null;pinch=two();return}if(pts.size>2)return;
const p=at(e);if(tool==='fill')fillAt(p);else if(tool==='pick'){const c=g.getImageData(p[0]|0,p[1]|0,1,1).data;color.value='#'+[0,1,2].map(i=>c[i].toString(16).padStart(2,'0')).join('')}else if(tool==='move')last=[e.clientX,e.clientY];else{save();last=p;line(p,p)}};
stage.onpointermove=e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);if(pinch&&pts.size===2){const n=two(),k=Math.max(.1,Math.min(40,z*n.d/pinch.d))/z;x=n.cx-(pinch.cx-x)*k;y=n.cy-(pinch.cy-y)*k;z*=k;pinch=n;place()}else if(last&&tool==='move'){x+=e.clientX-last[0];y+=e.clientY-last[1];last=[e.clientX,e.clientY];place()}else if(last){const p=at(e);line(last,p);last=p}};
stage.onpointerup=stage.onpointercancel=e=>{pts.delete(e.pointerId);last=null;if(pts.size<2)pinch=null};
const buttons=[['pen','✏️ Pinceau|✏️ Brush'],['erase','🧽 Gomme|🧽 Eraser'],['fill','🪣 Remplir|🪣 Fill'],['pick','💧 Pipette|💧 Picker'],['move','✋ Déplacer|✋ Move']].map(([id,label])=>{const b=btn(tr(label),()=>{tool=id;buttons.forEach(q=>q.classList.toggle('go',q===b))},id==='pen'?'go':'');return b});
const addImg=el('input',{type:'file',accept:'image/*',hidden:true,onchange:async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const i=await createImageBitmap(f),k=Math.min(1,cv.width/i.width,cv.height/i.height);save();g.drawImage(i,(cv.width-i.width*k)/2,(cv.height-i.height*k)/2,i.width*k,i.height*k)}});
tools.append(...buttons,color,btn('↶',()=>back(undo,redo)),btn('↷',()=>back(redo,undo)),btn(tr('Ajuster|Fit'),fit),el('label',{className:'b'},tr('Coller une image|Add image'),addImg));root.append(size);
return{root,dirty:()=>changedPx,load(src){cv.width=src.width;cv.height=src.height;g.drawImage(src,0,0);undo=[];redo=[];changedPx=false;requestAnimationFrame(fit)},flat(){const c=canvas(cv.width,cv.height);c.getContext('2d').drawImage(cv,0,0);return c}}}
document.head.append(el('style',{textContent:'.pad{display:flex;flex-direction:column;height:70vh}.fs>.pad{flex:1 0 60vh;height:auto}.pad>.strip{flex:none;overflow-x:auto;flex-wrap:nowrap}.pad button,.pad label{white-space:nowrap;flex:none}'}));

// renommer, dupliquer, supprimer un .sc entier
async function copySC(n,to){const s=SCF[n];let m=s.main,t=s.tex;if(changed(s)){await decode(s);if(s.edits.size||s.blank||s.force)[m,t]=build(s)}
SCF[to]={main:new File([m],to+'.sc'),tex:new File([t],to+(s.sfx||'_tex')+'.sc'),sfx:s.sfx,edits:new Map,isNew:true}}
async function removeSC(n){const s=SCF[n],names=[n+'.sc',n+(s.sfx||'_tex')+'.sc'];delete SCF[n];for(const p of[...APK.keys()])if(APK.get(p).dir==='sc'&&names.includes(p.split('/').pop()))APK.delete(p);if(APK.size&&proj)await idb('put',APK,'apk:'+proj)}
function scName(start){const to=(prompt(tr('Nom du .sc (lettres, chiffres, _)|.sc name (letters, digits, _)'),start)||'').trim();if(!to)return'';if(!/^[a-z0-9_]+$/i.test(to)||SCF[to]){alert(tr('Nom invalide ou déjà pris.|Invalid or taken name.'));return''}return to}
const manageSC=openSC;openSC=async function(n){await manageSC(n);if(!SCF[n]?.doc)return;M.querySelector('h2').after(el('div',{className:'r'},
btn(tr('Renommer le .sc|Rename .sc'),async()=>{const to=scName(n);if(to){await copySC(n,to);await removeSC(n);await saveGfx();await openSC(to)}}),
btn(tr('Dupliquer le .sc|Duplicate .sc'),async()=>{const to=scName(n+'_copie');if(to){await copySC(n,to);await saveGfx();await openSC(to)}}),
btn(tr('Supprimer le .sc|Delete .sc'),async()=>{if(!confirm(tr('Supprimer ce .sc ? Vérifie que tes CSV ne l’utilisent pas : |Delete this .sc? Check your CSVs do not use it: ')+n))return;await removeSC(n);await saveGfx();await gfx()})))};

// même animation, nouveau nom dans la table des exports
function renameExport(s,from,to,id){const d=s.doc,h=d.head,n=u16(h,17),names=[];let o=19+n*2,done=false;for(let i=0;i<n;i++){const[x,next]=str(h,o);let raw=h.subarray(o,next);if(!done&&x===from&&u16(h,19+i*2)===id){const t=new TextEncoder().encode(to);raw=[t.length,...t];done=true}names.push(...raw);o=next}
if(!done)return;d.head=Uint8Array.from([...h.subarray(0,19+n*2),...names,...h.subarray(o)]);const e=d.ex.find(e=>e[0]===from&&e[1]===id);if(e)e[0]=to;(s.rens||=[]).push([from,to,id])}
async function renameItem(n,name,id){const s=SCF[n],to=(prompt(tr('Nouveau nom (vérifie tes CSV)|New name (check your CSVs)'),name)||'').trim();if(!to||to===name)return;
if(s.doc.ex.some(e=>e[0]===to)||new TextEncoder().encode(to).length>254)return alert(tr('Nom déjà pris ou trop long.|Name taken or too long.'));
renameExport(s,name,to,id);s.force=true;await saveGfx();anim(n,to,id,0)}
