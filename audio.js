// cartes d'animation avec aperçu de la première image
const animSeen=new IntersectionObserver(list=>list.forEach(e=>{if(!e.isIntersecting)return;animSeen.unobserve(e.target);e.target.paint()}),{rootMargin:'200px'});
function animCard(n,x,id){const s=SCF[n],cv=el('canvas',{width:120,height:120,className:'ck'}),b=btn('',()=>anim(n,x,id,0),'t');b.append(cv,el('small',{textContent:x}));
cv.paint=()=>{try{const src=(s.edits.get(id+':0')||render(s,id,0)).cv,k=Math.min(120/src.width,120/src.height,2);cv.getContext('2d').drawImage(src,(120-src.width*k)/2,(120-src.height*k)/2,src.width*k,src.height*k)}catch{}};animSeen.observe(cv);return b}
// sons et musiques : rangés avec les fichiers de l'APK, donc exportés avec eux
const player=new Audio,SNDEXT=/\.(ogg|wav|mp3|m4a|caf)$/i;
const sndUses=f=>F.sounds?[...new Set(groups('sounds').filter(g=>F.sounds.rows.slice(g.s,g.s+g.n).some(r=>r.some(c=>c?.v&&c.v.split('/').pop()===f))).map(g=>g.name))]:[];
const sndSave=async()=>{if(!proj){proj=askName('Project')||'Project '+Date.now();const r=store('cmRecent')||[];store('cmRecent',[proj,...r])}await idb('put',APK,'apk:'+proj)};
const sndPut=(dir,name,data)=>{const old=[...APK.keys()].find(p=>APK.get(p).dir===dir&&p.split('/').pop()===name);APK.set(old||'assets/'+dir+'/'+name,{dir,data})};
async function sndImport(dir,files){let n=0;for(const f of files){if(/\.zip$/i.test(f.name))for(const[p,x]of await readApk(f,/^(?:.*\/)?(sfx|music)\/[^/]+$/)){sndPut(x.dir,p.split('/').pop(),x.data);n++}else if(SNDEXT.test(f.name)){sndPut(dir,f.name,new Uint8Array(await f.arrayBuffer()));n++}}await sndSave();alert(n+tr(' fichier(s) ajouté(s)| file(s) added'))}
const sndInput=(label,accept,multiple,fn,c='')=>el('label',{className:'b '+c},tr(label),el('input',{type:'file',accept,multiple,hidden:true,onchange:e=>{const f=[...e.target.files];e.target.value='';if(f.length)busy(()=>fn(f))}}));
function sounds(dir='sfx',q='',max=40){view=()=>sounds(dir,q,max);bar();const box=el('div',{});
const draw=()=>{const all=[...APK].filter(([p,f])=>f.dir===dir&&p.toLowerCase().includes(q)).sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true}));
box.replaceChildren(...all.slice(0,max).map(([path,f])=>{const name=path.split('/').pop(),uses=sndUses(name);
return el('div',{className:'snd'},el('b',{textContent:name}),el('small',{textContent:Math.ceil(f.data.length/1024)+' Ko'+(uses.length?' · '+tr('utilisé par : |used by: ')+uses.slice(0,3).join(', '):'')}),el('div',{className:'r'},
btn('▶',()=>{URL.revokeObjectURL(player.src);player.src=URL.createObjectURL(new Blob([playable(f.data)]));player.play().catch(()=>alert(tr('Format non lisible ici.|This format cannot be played here.')))},'go'),btn('⏹',()=>player.pause()),
sndInput('Remplacer|Replace','audio/*',false,async([x])=>{const ext=s=>s.split('.').pop().toLowerCase();if(ext(x.name)!==ext(name))return alert(tr('Choisis un fichier du même format : .|Pick a file of the same format: .')+ext(name));APK.set(path,{dir,data:new Uint8Array(await x.arrayBuffer())});await sndSave();draw()}),
btn('⬇',()=>download(name,new Blob([f.data]))),
btn(tr('Supprimer|Delete'),async()=>{if(!confirm(tr('Supprimer |Delete ')+name+' ?'+(uses.length?'\n⚠ '+uses.slice(0,8).join(', '):'')))return;APK.delete(path);await sndSave();draw()})))}),
...(all.length>max?[btn(tr('Voir plus|Show more')+' ('+(all.length-max)+')',()=>{max+=40;draw()})]:[]),...(all.length?[]:[el('p',{textContent:tr('Aucun fichier. Importe ton zip.|No file. Import your zip.')})]))};
M.replaceChildren(el('h2',{textContent:tr('Sons|Sounds')}),el('div',{className:'r'},...['sfx','music'].map(d=>btn((d==='sfx'?'🔊 SFX':'🎵 '+tr('Musiques|Music'))+' ('+[...APK.values()].filter(f=>f.dir===d).length+')',()=>sounds(d),d===dir?'on':''))),
sndInput('＋ Importer (audio ou zip)|＋ Import (audio or zip)','.zip,audio/*',true,async f=>{await sndImport(dir,f);sounds(dir)},'go'),
el('input',{type:'search',value:q,placeholder:tr('Rechercher|Search'),oninput:e=>{q=e.target.value.toLowerCase();draw()}}),box);draw()}
const sndBar=bar;bar=function(){sndBar();H.insertBefore(btn(tr('Sons|Sounds'),()=>{player.pause();sounds()}),H.children[3]||null)};
document.head.append(el('style',{textContent:'.t canvas{width:100%;max-width:120px;height:auto;border-radius:4px}.snd{background:var(--card);border:1px solid var(--ln);border-radius:2px;padding:10px;margin:10px 0;display:flex;flex-direction:column;gap:6px;overflow-wrap:anywhere}.snd small{color:var(--mu)}'}));

function playable(d){const v=new DataView(d.buffer,d.byteOffset,d.length);if(d.length<44||v.getUint32(0,false)!==0x52494646)return d;let fmt,data;for(let o=12;o+8<=d.length;){const n=v.getUint32(o+4,true),id=v.getUint32(o,false);if(id===0x666d7420)fmt=o+8;if(id===0x64617461)data=d.subarray(o+8,o+8+n);o+=8+n+(n&1)}
if(!fmt||!data||v.getUint16(fmt,true)!==0x11)return d;const ch=v.getUint16(fmt+2,true),rate=v.getUint32(fmt+4,true),block=v.getUint16(fmt+12,true),
STEP=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767],pcm=[];
for(let o=0;o+4*ch<=data.length;o+=block){const end=Math.min(o+block,data.length),st=[];for(let c=0;c<ch;c++){let p=data[o+4*c]|data[o+4*c+1]<<8;p=p<<16>>16;st.push({p,i:Math.min(88,data[o+4*c+2]),out:[p]})}
for(let q=o+4*ch,c=0;q+4<=end;q+=4,c=(c+1)%ch){const s=st[c];for(let k=0;k<8;k++){const n=data[q+(k>>1)]>>(k&1)*4&15,h=STEP[s.i];let x=h>>3;if(n&4)x+=h;if(n&2)x+=h>>1;if(n&1)x+=h>>2;s.p=Math.max(-32768,Math.min(32767,s.p+(n&8?-x:x)));s.i=Math.max(0,Math.min(88,s.i+[-1,-1,-1,-1,2,4,6,8][n&7]));s.out.push(s.p)}}
for(let i=0;i<st[0].out.length;i++)for(const s of st)pcm.push(s.out[i])}
const out=new DataView(new ArrayBuffer(44+pcm.length*2)),w=(o,t)=>[...t].forEach((c,i)=>out.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');out.setUint32(4,36+pcm.length*2,true);w(8,'WAVEfmt ');out.setUint32(16,16,true);out.setUint16(20,1,true);out.setUint16(22,ch,true);out.setUint32(24,rate,true);out.setUint32(28,rate*ch*2,true);out.setUint16(32,ch*2,true);out.setUint16(34,16,true);w(36,'data');out.setUint32(40,pcm.length*2,true);pcm.forEach((x,i)=>out.setInt16(44+2*i,x,true));return new Uint8Array(out.buffer)}
