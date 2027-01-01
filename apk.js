// accueil : on crée un projet uniquement depuis un APK ; nom et icône lus dans l'APK (lecture seule)
function apkPool(v,o){const n=v.getUint32(o+8,true),utf8=v.getUint32(o+16,true)&256,base=o+v.getUint32(o+20,true),hs=v.getUint16(o+2,true);
return i=>{if(i<0||i>=n)return'';let p=base+v.getUint32(o+hs+i*4,true);const b=new Uint8Array(v.buffer,v.byteOffset);
if(utf8){if(v.getUint8(p++)&128)p++;let l=v.getUint8(p++);if(l&128)l=(l&127)<<8|v.getUint8(p++);return new TextDecoder().decode(b.subarray(p,p+l))}
let l=v.getUint16(p,true);p+=2;if(l&32768){l=(l&32767)<<16|v.getUint16(p,true);p+=2}return new TextDecoder('utf-16le').decode(b.subarray(p,p+l*2))}}
const dv=d=>new DataView(d.slice().buffer);
function* chunks(v,from,to){for(let o=from;o+8<=to;){const size=v.getUint32(o+4,true);if(size<8)break;yield{o,t:v.getUint16(o,true),hs:v.getUint16(o+2,true),size};o+=size}}
// attributs label et icon de <application> : {s:texte} ou {id:ressource}
function apkManifest(d){const v=dv(d),out={};let str;for(const c of chunks(v,8,v.byteLength)){if(c.t===1)str=apkPool(v,c.o);if(c.t!==0x102||str(v.getInt32(c.o+c.hs+4,true))!=='application')continue;
const x=c.o+c.hs,start=x+v.getUint16(x+8,true),step=v.getUint16(x+10,true);for(let i=0;i<v.getUint16(x+12,true);i++){const a=start+i*step,k=str(v.getInt32(a+4,true)),type=v.getUint8(a+15),data=v.getUint32(a+16,true);if(k==='label'||k==='icon')out[k]=type===1?{id:data}:{s:str(data)}}break}return out}
// toutes les valeurs d'une ressource, avec langue et densité
function apkRes(d,id,depth=0){const v=dv(d),out=[];let str;for(const c of chunks(v,v.getUint16(2,true),v.byteLength)){if(c.t===1)str=apkPool(v,c.o);if(c.t!==0x200||v.getUint32(c.o+8,true)!==id>>>24)continue;
for(const k of chunks(v,c.o+c.hs,c.o+c.size)){if(k.t!==0x201||v.getUint8(k.o+8)!==(id>>16&255))continue;const flags=v.getUint8(k.o+9),n=v.getUint32(k.o+12,true),data=k.o+v.getUint32(k.o+16,true),cfg=k.o+20,idx=id&65535;let off=-1;
if(flags&1){for(let i=0;i<n;i++)if(v.getUint16(k.o+k.hs+i*4,true)===idx)off=v.getUint16(k.o+k.hs+i*4+2,true)*4}else if(idx<n){if(flags&2){const q=v.getUint16(k.o+k.hs+idx*2,true);if(q!==65535)off=q*4}else off=v.getInt32(k.o+k.hs+idx*4,true)}
if(off<0)continue;const e=data+off,f=v.getUint16(e+2,true);if(f&1&&!(f&8))continue;const type=f&8?f>>8:v.getUint8(e+v.getUint16(e,true)+3),val=v.getUint32(f&8?e+4:e+v.getUint16(e,true)+4,true),lang=v.getUint16(cfg+8,true),dens=v.getUint16(cfg+14,true);
if(type===1&&depth<5)out.push(...apkRes(d,val,depth+1));else if(type===3)out.push({s:str(val),lang,dens,at:f&8?e+4:e+v.getUint16(e,true)+4})}}return out}
async function apkIdentity(file){const out={name:'',icon:''};try{const files=await readApk(file,/^(AndroidManifest\.xml|resources\.arsc|.+\.(?:png|webp))$/),get=p=>files.get(p)?.data,m=apkManifest(get('AndroidManifest.xml')),arsc=get('resources.arsc');
const values=a=>!a?[]:a.s!==undefined?[{s:a.s,lang:0,dens:0}]:apkRes(arsc,a.id);
const names=values(m.label);out.name=(names.find(x=>!x.lang)||names[0])?.s||'';
const icon=values(m.icon).filter(x=>get(x.s)&&/\.(png|webp)$/.test(x.s)).sort((a,b)=>(b.dens%65534)-(a.dens%65534))[0];
const data=icon?get(icon.s):[...files].filter(([p])=>/(ic_launcher|app_icon|\/icon)[^/]*\.(png|webp)$/.test(p)).sort((a,b)=>b[1].data.length-a[1].data.length)[0]?.[1].data;
if(data){const bm=await createImageBitmap(new Blob([data])),c=canvas(192,192);c.getContext('2d').drawImage(bm,0,0,192,192);out.icon=c.toDataURL('image/webp')}}catch(e){console.warn(e)}return out}
openApk=async function(file){if(!leave())return;let files;try{files=await readApk(file)}catch(e){return alert(tr('Ce fichier n’est pas un APK lisible.|This file is not a readable APK.'))}
const missing=['csv_client','csv_logic','sc'].filter(d=>![...files.values()].some(f=>f.dir===d));if(missing.length)return alert(tr('APK refusé, dossiers absents de assets : |APK rejected, folders missing from assets: ')+missing.join(', '));
const who=await apkIdentity(file),used=store('cmRecent')||[],base=who.name.trim()||file.name.replace(/\.apk$/i,'');let pname=base;for(let i=2;used.includes(pname);i++)pname=base+' '+i;
reset();APK=files;for(const[path,f]of files){const name=path.split('/').pop(),x=new File([f.data],name);if(f.dir==='sc')addSC([x]);else if(f.dir.startsWith('csv')&&path.endsWith('/'+f.dir+'/'+name)&&name.endsWith('.csv')){SIDE[name.slice(0,-4)]=f.dir;await load(x)}}
if(who.icon)store('cmImg_'+pname,who.icon);await idb('put',files,'apk:'+pname);await idb('put',file,'base:'+pname);await idb('put',{name:who.name,pkg:'',icon:''},'app:'+pname);store('cmRecent',[pname,...used]);if(Object.keys(F).length){start(pname,true);persist()}else{proj=pname;gfx()}};
home=async function(){bar();M.replaceChildren(el('h1',{textContent:'CLASH MAKER'}),el('label',{className:'b go apk'},tr('📦 Ouvrir un APK|📦 Open an APK'),el('input',{type:'file',accept:'.apk',hidden:true,onchange:e=>{const f=e.target.files[0];e.target.value='';if(f)busy(()=>openApk(f))}})),el('h3',{textContent:tr('Mes projets|My projects')}),el('div',{className:'g'},...(store('cmRecent')||[]).map(projCard)))};

