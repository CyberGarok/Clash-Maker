// gestionnaire de projet, modification de l'APK et signature (APK Signature Scheme v2, Android 7+)
{
KEYS.push('base:','app:');
const u8=a=>new Uint8Array(a),te=new TextEncoder,
bcat=(...a)=>{const o=u8(a.reduce((n,x)=>n+x.length,0));let p=0;for(const x of a){o.set(x,p);p+=x.length}return o},
le=(n,s=4)=>{const o=u8(s);for(let i=0;i<s;i++){o[i]=n%256;n=Math.floor(n/256)}return o},
lp=x=>bcat(le(x.length),x),sha=async b=>u8(await crypto.subtle.digest('SHA-256',b));
const CRC=Array.from({length:256},(_,n)=>{for(let k=8;k--;)n=n&1?0xedb88320^n>>>1:n>>>1;return n>>>0});
const crc=d=>{let c=-1;for(const x of d)c=CRC[(c^x)&255]^c>>>8;return(~c)>>>0};
const pipe=async(d,S)=>u8(await new Response(new Blob([d]).stream().pipeThrough(new S('deflate-raw'))).arrayBuffer());
// ajoute des chaînes à la fin d'une table (les anciens index ne bougent pas)
function addStrings(p,list){const v=dv(p),n=v.getUint32(8,true),styles=v.getUint32(12,true),flags=v.getUint32(16,true),utf8=flags&256,start=v.getUint32(20,true),sty=v.getUint32(24,true),hs=v.getUint16(2,true),end=styles?sty:p.length;
let off=end-start;const offs=[],data=[];for(const s of list){let b;if(utf8){const x=te.encode(s),l=k=>k>127?[128|k>>8,k&255]:[k];b=u8([...l(s.length),...l(x.length),...x,0])}else b=bcat(le(s.length,2),...[...s.split('')].map(c=>le(c.charCodeAt(0),2)),le(0,2));offs.push(le(off));data.push(b);off+=b.length}
let add=bcat(...data);add=bcat(add,u8((4-add.length%4)%4));const k=4*list.length,out=bcat(p.subarray(0,hs+4*n),...offs,p.subarray(hs+4*n,end),add,p.subarray(end)),w=new DataView(out.buffer);
w.setUint32(4,out.length,true);w.setUint32(8,n+list.length,true);w.setUint32(16,flags&~1,true);w.setUint32(20,start+k,true);if(styles)w.setUint32(24,sty+k+add.length,true);return{pool:out,first:n}}
// nom, package et icônes dans le manifeste binaire
function patchManifest(d,{name,pkg}){const v=dv(d);let str,pool;const attrs=[],icons=new Set;
for(const c of chunks(v,8,v.byteLength)){if(c.t===1){pool=c;str=apkPool(v,c.o)}if(c.t!==0x102)continue;const x=c.o+c.hs,tag=str(v.getInt32(x+4,true));
for(let i=0;i<v.getUint16(x+12,true);i++){const a=x+v.getUint16(x+8,true)+i*v.getUint16(x+10,true),k=str(v.getInt32(a+4,true)),type=v.getUint8(a+15),data=v.getUint32(a+16,true);
if(/^(icon|roundIcon)$/.test(k)&&type===1)icons.add(data);attrs.push({a,tag,k,s:type===3?str(data):null})}}
const old=attrs.find(x=>x.tag==='manifest'&&x.k==='package').s,edits=[];
for(const x of attrs){let s=null;const comp=/^(application|activity|activity-alias|service|receiver|provider|instrumentation)$/.test(x.tag);
if(x.k==='label'&&name&&/^(application|activity|activity-alias)$/.test(x.tag))s=name;
else if(pkg&&pkg!==old&&x.s!==null){if(comp&&/^(name|targetActivity|backupAgent)$/.test(x.k))s=x.s[0]==='.'?old+x.s:x.s.includes('.')?null:old+'.'+x.s;
else if(/^(package|authorities|permission|readPermission|writePermission|taskAffinity|name|targetPackage)$/.test(x.k))s=x.s.split(';').map(q=>q===old||q.startsWith(old+'.')?pkg+q.slice(old.length):q).join(';')}
if(s!==null&&s!==x.s)edits.push([x.a,s])}
const r=addStrings(d.subarray(pool.o,pool.o+pool.size),edits.map(e=>e[1])),body=d.slice(pool.o+pool.size),b=new DataView(body.buffer),shift=pool.o+pool.size;
edits.forEach(([a],i)=>{const q=a-shift;b.setUint32(q+8,r.first+i,true);body[q+15]=3;b.setUint32(q+16,r.first+i,true)});
const out=bcat(d.subarray(0,pool.o),r.pool,body);new DataView(out.buffer).setUint32(4,out.length,true);return{manifest:out,icons,old}}
// toutes les variantes de l'icône (y compris adaptative) pointent vers notre image
function patchIcons(d,ids,path){const v=dv(d),o=v.getUint16(2,true),size=v.getUint32(o+4,true),r=addStrings(d.subarray(o,o+size),[path]),out=bcat(d.subarray(0,o),r.pool,d.subarray(o+size)),w=new DataView(out.buffer),diff=r.pool.length-size;
for(const id of ids)for(const x of apkRes(d,id))if(/\.(png|webp|xml)$/.test(x.s))w.setUint32(x.at+diff,r.first,true);w.setUint32(4,out.length,true);return out}
// certificat auto-signé, créé une fois puis gardé : les mises à jour gardent la même signature
const der=(t,...a)=>{const b=bcat(...a),n=b.length,l=n<128?[n]:n<256?[129,n]:n<65536?[130,n>>8,n&255]:[131,n>>16,n>>8&255,n&255];return bcat(u8([t,...l]),b)};
const RSA={name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:u8([1,0,1]),hash:'SHA-256'};
async function signKey(){let k=await idb('get','signkey');if(k)return k;const p=await crypto.subtle.generateKey(RSA,true,['sign','verify']),spki=u8(await crypto.subtle.exportKey('spki',p.publicKey));
const alg=der(0x30,u8([6,9,42,134,72,134,247,13,1,1,11,5,0])),who=der(0x30,der(0x31,der(0x30,u8([6,3,85,4,3]),der(0x0c,te.encode('Clash Maker')))));
const tbs=der(0x30,der(0xa0,u8([2,1,2])),u8([2,1,1]),alg,who,der(0x30,der(0x17,te.encode('260101000000Z')),der(0x18,te.encode('20560101000000Z'))),who,spki);
const sig=u8(await crypto.subtle.sign(RSA,p.privateKey,tbs));k={key:p.privateKey,spki,cert:der(0x30,tbs,alg,der(3,u8([0]),sig))};await idb('put',k,'signkey');return k}
async function signApk(entries,central,count,k){const M1=1048576,cdSize=central.length,off=entries.size,eocd=bcat(le(0x06054b50),le(0),le(count,2),le(count,2),le(cdSize),le(off),le(0,2)),digests=[];
for(const s of[entries,new Blob([central]),new Blob([eocd])])for(let i=0;i<s.size;i+=M1){const c=u8(await s.slice(i,i+M1).arrayBuffer());digests.push(await sha(bcat(u8([0xa5]),le(c.length),c)))}
const top=await sha(bcat(u8([0x5a]),le(digests.length),...digests)),signed=bcat(lp(lp(bcat(le(0x103),lp(top)))),lp(lp(k.cert)),le(0)),sig=u8(await crypto.subtle.sign(RSA,k.key,signed));
const value=lp(lp(bcat(lp(signed),lp(lp(bcat(le(0x103),lp(sig)))),lp(k.spki)))),pair=bcat(le(value.length+4,8),le(0x7109871a),value),bs=le(pair.length+24,8),block=bcat(bs,pair,bs,te.encode('APK Sig Block 42'));
new DataView(eocd.buffer).setUint32(16,off+block.length,true);return new Blob([entries,block,central,eocd],{type:'application/vnd.android.package-archive'})}
// réécrit le zip : fichiers modifiés remplacés, anciennes signatures retirées, alignement conservé
async function rebuildApk(base,changes,k){const b=u8(await base.arrayBuffer()),v=new DataView(b.buffer);let e=b.length-22;while(v.getUint32(e,true)!==0x06054b50)e--;
const list=[];let o=v.getUint32(e+16,true);for(let i=v.getUint16(e+10,true);i--;){const nl=v.getUint16(o+28,true),local=v.getUint32(o+42,true);list.push({name:new TextDecoder().decode(b.subarray(o+46,o+46+nl)),method:v.getUint16(o+10,true),time:v.getUint32(o+12,true),crc:v.getUint32(o+16,true),cs:v.getUint32(o+20,true),us:v.getUint32(o+24,true),start:local+30+v.getUint16(local+26,true)+v.getUint16(local+28,true)});o+=46+nl+v.getUint16(o+30,true)+v.getUint16(o+32,true)}
const todo=new Map(changes),parts=[],cd=[];let pos=0,count=0;
const put=async(f,data)=>{let raw=f.start===undefined?null:b.subarray(f.start,f.start+f.cs);if(data){f.crc=crc(data);f.us=data.length;raw=f.method===8?await pipe(data,CompressionStream):data;f.cs=raw.length}
const name=te.encode(f.name),al=f.method?1:f.name.endsWith('.so')?16384:4,pad=(al-(pos+30+name.length)%al)%al,common=bcat(le(20,2),le(0x800,2),le(f.method,2),le(f.time),le(f.crc),le(f.cs),le(f.us),le(name.length,2));
parts.push(bcat(le(0x04034b50),common,le(pad,2),name,u8(pad)),raw);cd.push(bcat(le(0x02014b50),le(20,2),common,u8(12),le(pos),name));pos+=30+name.length+pad+raw.length;count++};
for(const f of list){if(/^META-INF\/[^\/]+\.(SF|RSA|DSA|EC|MF)$/.test(f.name))continue;if(/^assets\/(?:.*\/)?(csv_client|csv_logic|sc|tilemaps|locations|sfx|music)\/.+$/.test(f.name)&&!todo.has(f.name)&&changes.size>2)continue;let data=todo.get(f.name);todo.delete(f.name);if(data&&data.length===f.us&&crc(data)===f.crc)data=null;await put(f,data)}
for(const[name,data]of todo)await put({name,method:0,time:0x5a210000},data);
return signApk(new Blob(parts),bcat(...cd),count,k)}
// fichiers du jeu tels qu'ils seraient exportés
async function gameFiles(){let got;const z=zip,d=download;zip=l=>(got=l);download=()=>{};try{await exportAll()}finally{zip=z;download=d}
return new Map(got.map(([p,x])=>[p,typeof x==='string'?te.encode(x):x]))}
const appCfg=async n=>await idb('get','app:'+n)||{};
async function buildApk(){const base=await idb('get','base:'+proj);if(!base)return alert(tr('Ajoute l’APK d’origine dans « Gérer ».|Add the original APK in “Manage”.'));
try{const cfg=await appCfg(proj),changes=await gameFiles(),src=await readApk(base,/^(AndroidManifest\.xml|resources\.arsc)$/),m=patchManifest(src.get('AndroidManifest.xml').data,cfg);changes.set('AndroidManifest.xml',m.manifest);
if(cfg.icon&&m.icons.size){changes.set('res/cm_icon.png',u8(await(await fetch(cfg.icon)).arrayBuffer()));changes.set('resources.arsc',patchIcons(src.get('resources.arsc').data,m.icons,'res/cm_icon.png'))}
download((cfg.name||proj).replace(/[\\\/:*?"<>|]+/g,'_')+'.apk',await rebuildApk(base,changes,await signKey()))}catch(x){console.error(x);alert(tr('Export impossible : |Export failed: ')+x.message)}}
const csvSave=save;save=async function(){if(!proj||!await idb('get','base:'+proj))return csvSave();const p=problems();if(p.length&&!confirm('⚠ '+L('pb')+' : '+p.length+'. '+L('save')+' ?'))return;
await busy(async()=>{persist();await saveGfx();await buildApk();for(const f of Object.values(F))if(f.dirty){f.orig=write(f);f.dirty=false}persist();bar()})};
async function manage(n){const cfg=await appCfg(n),base=await idb('get','base:'+n);let man='';try{if(base){const d=(await readApk(base,/^AndroidManifest\.xml$/)).get('AndroidManifest.xml').data;man=patchManifest(d,{}).old}}catch(x){console.warn(x)}
let icon=cfg.icon||'';const name=el('input',{value:cfg.name||n}),pkg=el('input',{value:cfg.pkg||man}),img=el('img',{src:icon||store('cmImg_'+n)||'icon-192.png',width:96,height:96});
const store1=async()=>{const p=pkg.value.trim();if(p&&!/^[a-z]\w*(\.[a-z]\w*)+$/i.test(p)){alert(tr('Package invalide, ex. : com.moi.monjeu|Invalid package, e.g. com.me.mygame'));return false}await idb('put',{name:name.value.trim(),pkg:p,icon},'app:'+n);if(icon)store('cmImg_'+n,icon);return true};
const pick=(label,accept,fn)=>el('label',{className:'b'},label,el('input',{type:'file',accept,hidden:true,onchange:e=>{const f=e.target.files[0];e.target.value='';if(f)busy(()=>fn(f))}}));
M.replaceChildren(el('h2',{textContent:n}),img,
pick(tr('Changer l’icône installée|Change installed icon'),'image/*',async f=>{const bm=await createImageBitmap(f),c=canvas(192,192),k=Math.max(192/bm.width,192/bm.height);c.getContext('2d').drawImage(bm,(192-bm.width*k)/2,(192-bm.height*k)/2,bm.width*k,bm.height*k);icon=img.src=c.toDataURL('image/png')}),
el('p',{textContent:tr('Nom installé|Installed name')}),name,el('p',{textContent:tr('Package (com.machin.machin)|Package name')}),pkg,
el('div',{className:'r'},btn(tr('Enregistrer les réglages|Save settings'),async()=>{if(await store1())await home()},'go'),
btn(tr('Signer et exporter l’APK|Sign and export APK'),async()=>{if(await store1()){await reopen(n);await busy(buildApk)}},'go'),
pick(tr(base?'Remplacer l’APK d’origine|Replace original APK':'Ajouter l’APK d’origine|Add original APK'),'.apk',async f=>{await idb('put',f,'base:'+n);await manage(n)}),
btn(tr('Dupliquer|Duplicate'),async()=>{const to=askName(n+' 2');if(to){await copyProject(n,to);await home()}}),
btn(tr('Renommer le projet|Rename project'),async()=>{const to=askName(n);if(to){await copyProject(n,to,true);if(proj===n)proj=to;await manage(to)}}),
btn(tr('Supprimer|Delete'),async()=>{if(!confirm(tr('Supprimer ce projet ?|Delete this project?')+' '+n))return;for(const k of KEYS)await idb('delete',k+n);delete localStorage['cmWs_'+n];delete localStorage['cmImg_'+n];store('cmRecent',(store('cmRecent')||[]).filter(x=>x!==n));if(proj===n){reset();proj=''}await home()}),
btn(tr('Retour|Back'),()=>home())))}
projCard=function(n){const img=store('cmImg_'+n),open=btn('',()=>reopen(n),'t');if(img){const i=el('img',{src:img});i.style.cssText='width:96px;height:96px;object-fit:cover;display:block;margin:auto';open.append(i)}open.append(el('b',{textContent:n}));return el('div',{},open,btn(tr('⚙ Gérer|⚙ Manage'),()=>manage(n)))};
const signBar=bar;bar=function(){signBar();if(APK.size)for(const b of H.querySelectorAll('button'))if(b.textContent===L('export'))b.replaceWith(btn(tr('Exporter (APK)|Export (APK)'),()=>busy(async()=>{persist();await saveGfx();await buildApk()})))};
home=async function(){bar();M.replaceChildren(el('h1',{textContent:'CLASH MAKER'}),el('label',{className:'b go apk'},tr('📦 Ouvrir un APK|📦 Open an APK'),el('input',{type:'file',accept:'.apk',hidden:true,onchange:e=>{const f=e.target.files[0];e.target.value='';if(f)busy(()=>openApk(f))}})),el('h3',{textContent:tr('Mes projets|My projects')}),el('div',{className:'g'},...(store('cmRecent')||[]).map(projCard)));for(const b of H.querySelectorAll('button'))if(b.textContent!==L('install'))b.remove()};
const plainOpenSC=openSC;openSC=async function(n,...a){await plainOpenSC(n,...a);M.append(btn(tr('🗑 Supprimer ce .sc|🗑 Delete this .sc'),async()=>{if(!confirm(tr('Supprimer ce .sc ? Le jeu peut planter s’il s’en sert. |Delete this .sc? The game may crash if it uses it. ')+n))return;await removeSC(n);await saveGfx();gfx()},'bad'))};
home();setTimeout(home,400);
window.manage=manage;window.buildApk=buildApk;}
