let SCF={},timer2=0,clipb=null,pcol='#ff0000';
const u16=(b,o)=>b[o]|b[o+1]<<8,i32=(b,o)=>b[o]|b[o+1]<<8|b[o+2]<<16|b[o+3]<<24,CLIPS=[3,10,12,14,35];
function md5(d){const n=d.length,len=((n+8>>>6)+1)*64,m=new Uint8Array(len);m.set(d);m[n]=128;const v=new DataView(m.buffer);v.setUint32(len-8,n*8>>>0,true);v.setUint32(len-4,Math.floor(n/536870912),true);
const K=[...Array(64)].map((_,i)=>Math.floor(Math.abs(Math.sin(i+1))*4294967296)>>>0),S=[7,12,17,22,5,9,14,20,4,11,16,23,6,10,15,21];let h=[0x67452301,0xefcdab89,0x98badcfe,0x10325476];
for(let o=0;o<len;o+=64){let[a,b,c,e]=h;for(let i=0;i<64;i++){let f,g;if(i<16){f=b&c|~b&e;g=i}else if(i<32){f=e&b|~e&c;g=(5*i+1)%16}else if(i<48){f=b^c^e;g=(3*i+5)%16}else{f=c^(b|~e);g=7*i%16}
const t=e,x=a+f+K[i]+v.getUint32(o+g*4,true)|0,s=S[(i>>4)*4+i%4];e=c;c=b;b=b+(x<<s|x>>>32-s)|0;a=t}h=[h[0]+a|0,h[1]+b|0,h[2]+c|0,h[3]+e|0]}
const r=new DataView(new ArrayBuffer(16));h.forEach((x,i)=>r.setInt32(i*4,x,true));return new Uint8Array(r.buffer)}
async function unpack(file){return lzmaDecode(new Uint8Array(await file.arrayBuffer()).subarray(26))}
function pack(d){const z=lzmaEncode(d),o=new Uint8Array(26+z.length);o.set([83,67,0,0,0,1,0,0,0,16]);o.set(md5(d),10);o.set(z,26);return o}
function tags(d,o){const a=[];while(o+5<=d.length){const t=d[o],n=i32(d,o+1);a.push({t,b:d.subarray(o+5,o+5+n)});o+=5+n;if(!t)break}return a}
function str(b,o){const n=b[o];return n===255?[null,o+1]:[new TextDecoder().decode(b.subarray(o+1,o+1+n)),o+1+n]}
function W(){const a=[];return{a,u8(v){a.push(v&255)},u16(v){a.push(v&255,v>>8&255)},i32(v){a.push(v&255,v>>8&255,v>>16&255,v>>>24)},raw(x){for(const y of x)a.push(y)},tag(t,b){this.u8(t);this.i32(b.length);this.raw(b)}}}
function parseClip(g){const b=g.b,n=i32(b,5),els=[],binds=[];let o=9;for(let i=0;i<n;i++,o+=6)els.push([u16(b,o),u16(b,o+2),u16(b,o+4)]);const k=u16(b,o);o+=2;for(let i=0;i<k;i++,o+=2)binds.push({id:u16(b,o)});const bl=g.t!==3&&g.t!==10;if(bl)for(let i=0;i<k;i++)binds[i].blend=b[o++];for(let i=0;i<k;i++){const p=str(b,o)[1];binds[i].raw=b.subarray(o,p);o=p}
const subs=tags(b,o),frames=[];let at=0;for(const s of subs)if(s.t===11){const c=u16(s.b,0);frames.push({els:els.slice(at,at+c),sub:s});at+=c}return{g,bl,id:u16(b,0),fps:b[2]||30,binds,subs,frames}}
function writeClip(c){const w=W(),els=c.frames.flatMap(f=>f.els);w.u16(c.id);w.u8(c.g.b[2]);w.u16(c.frames.length);w.i32(els.length);els.forEach(e=>e.forEach(v=>w.u16(v)));w.u16(c.binds.length);c.binds.forEach(x=>w.u16(x.id));if(c.bl)c.binds.forEach(x=>w.u8(x.blend||0));c.binds.forEach(x=>w.raw(x.raw));
let done=false;const all=s=>c.frames.forEach(f=>{const z=W(),b=f.sub||s;z.u16(f.els.length);z.raw(b.b.subarray(2));w.tag(11,z.a)});for(const s of c.subs){if(s.t!==11)w.tag(s.t,s.b);else if(!done){done=true;all(s)}}return w.a}
function parseMain(d){let o=17;const n=u16(d,o),ids=[],ex=[];o+=2;for(let i=0;i<n;i++,o+=2)ids.push(u16(d,o));for(let i=0;i<n;i++){const[s,p]=str(d,o);ex.push([s,ids[i]]);o=p}
const doc={head:d.subarray(0,o),tags:tags(d,o),shapes:new Map,clips:new Map,mat:[],col:[],ex};
for(const g of doc.tags){const b=g.b;if(g.t===18||g.t===2){const cmds=[];for(const s of tags(b,g.t===18?6:4))if([4,17,22].includes(s.t)){const c=s.b,k=s.t===4?4:c[1],pts=[],uv=[];let p=s.t===4?1:2;for(let i=0;i<k;i++,p+=8)pts.push([i32(c,p)/20,i32(c,p+4)/20]);for(let i=0;i<k;i++,p+=4)uv.push([u16(c,p),u16(c,p+2)]);cmds.push({tex:c[0],pts,uv,norm:s.t===22})}doc.shapes.set(u16(b,0),cmds)}
else if(CLIPS.includes(g.t))doc.clips.set(u16(b,0),parseClip(g));else if(g.t===8)doc.mat.push([0,1,2,3,4,5].map(i=>i32(b,i*4)/(i<4?1024:20)));else if(g.t===9)doc.col.push(b)}return doc}
const parseTex=d=>tags(d,0).filter(g=>g.t).map(g=>({g,fmt:g.b[0],w:u16(g.b,1),h:u16(g.b,3)}));
function texCanvas(x){if(x.c)return x.c;const{g,fmt,w,h}=x,b=g.b,c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d'),img=ctx.createImageData(w,h),p=img.data;let o=5;
const S=g.t>=27?32:Math.max(w,h);for(let ty=0;ty<h;ty+=S)for(let tx=0;tx<w;tx+=S)for(let y=ty;y<Math.min(ty+S,h);y++)for(let X=tx;X<Math.min(tx+S,w);X++){let r,q,l,a=255;
if(fmt<2){r=b[o++];q=b[o++];l=b[o++];a=b[o++]}else if(fmt===10)r=q=l=b[o++];else{const v=b[o]|b[o+1]<<8;o+=2;if(fmt===2){r=(v>>12)*17;q=(v>>8&15)*17;l=(v>>4&15)*17;a=(v&15)*17}else if(fmt===3){r=(v>>11)*8.2;q=(v>>6&31)*8.2;l=(v>>1&31)*8.2;a=(v&1)*255}else if(fmt===4){r=(v>>11)*8.2;q=(v>>5&63)*4;l=(v&31)*8.2}else{r=q=l=v>>8;a=v&255}}
const i=(y*w+X)*4;p[i]=r;p[i+1]=q;p[i+2]=l;p[i+3]=a}ctx.putImageData(img,0,0);return x.c=c}
const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
function walk(doc,id,f,m,al,blend,out,depth){if(depth>8)return;const sh=doc.shapes.get(id);if(sh){out.push({sh,m,al,blend});return}const c=doc.clips.get(id);if(!c||!c.frames.length)return;
for(const[bi,mi,ci]of c.frames[f%c.frames.length].els){const d=c.binds[bi],col=doc.col[ci];walk(doc,d.id,f,doc.mat[mi]?mul(m,doc.mat[mi]):m,al*(col?col[3]/255:1),d.blend||blend,out,depth+1)}}
function affine(s,d){for(let i=1;i<s.length-1;i++)for(let j=i+1;j<s.length;j++){const ax=s[i][0]-s[0][0],ay=s[i][1]-s[0][1],bx=s[j][0]-s[0][0],by=s[j][1]-s[0][1],t=ax*by-bx*ay;if(Math.abs(t)<1)continue;const cx=d[i][0]-d[0][0],cy=d[i][1]-d[0][1],ex=d[j][0]-d[0][0],ey=d[j][1]-d[0][1],a=(cx*by-ex*ay)/t,c=(ex*ax-cx*bx)/t,b=(cy*by-ey*ay)/t,e=(ey*ax-cy*bx)/t;return[a,b,c,e,d[0][0]-a*s[0][0]-c*s[0][1],d[0][1]-b*s[0][0]-e*s[0][1]]}return null}
function hull(p){const s=[...p].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=l=>{const h=[];for(const q of l){while(h.length>1&&cr(h[h.length-2],h[h.length-1],q)<=0)h.pop();h.push(q)}h.pop();return h};return[...half(s),...half(s.reverse())]}
function render(s,id,f){const list=[];walk(s.doc,id,f,[1,0,0,1,0,0],1,0,list,0);const P=(m,p)=>[m[0]*p[0]+m[2]*p[1]+m[4],m[1]*p[0]+m[3]*p[1]+m[5]];
const all=list.flatMap(e=>e.sh.flatMap(c=>c.pts.map(p=>P(e.m,p))));const xs=all.map(p=>p[0]),ys=all.map(p=>p[1]);
const x0=all.length?Math.floor(Math.min(...xs)):-32,y0=all.length?Math.floor(Math.min(...ys)):-32,cv=document.createElement('canvas');cv.width=Math.min(2048,all.length?Math.ceil(Math.max(...xs))-x0||1:64);cv.height=Math.min(2048,all.length?Math.ceil(Math.max(...ys))-y0||1:64);const g=cv.getContext('2d');
if(!s.blank)for(const e of list)for(const c of e.sh){const t=s.texList[c.tex];if(!t)continue;const img=texCanvas(t),uv=c.uv.map(([u,v])=>c.norm?[u*t.w/65535,v*t.h/65535]:[u,v]),pts=c.pts.map(p=>{const q=P(e.m,p);return[q[0]-x0,q[1]-y0]}),m=affine(uv,pts);if(!m)continue;
g.save();g.globalAlpha=e.al;if(e.blend===8)g.globalCompositeOperation='lighter';g.beginPath();hull(pts).forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.clip();g.setTransform(...m);g.drawImage(img,0,0);g.restore()}return{cv,x0,y0}}
function build(s){const doc=s.doc,edits=[...s.edits];let x=0,y=0,row=0,wt=1;const pos=edits.map(([,e])=>{const{width:w,height:h}=e.cv;if(x+w>2048){x=0;y+=row+1;row=0}const p=[x,y];x+=w+1;row=Math.max(row,h);wt=Math.max(wt,Math.min(x,2048));return p}),ht=Math.max(1,y+row);
if(ht>4096)throw Error(tr('Trop d’images modifiées dans ce fichier.|Too many edited frames in this file.'));
const fmt=s.texList[0]?.fmt===2?2:0,bpp=fmt===2?2:4,out=W(),head=Uint8Array.from(doc.head),extra=[],mod=new Map;
let max=0;for(const g of doc.tags)if([2,18,7,15,20,21,25,33,43,44,...CLIPS].includes(g.t))max=Math.max(max,u16(g.b,0));
if(s.blank)doc.clips.forEach(c=>mod.set(c.id,{...c,frames:c.frames.map(()=>({els:[]}))}));
s.dirty?.forEach(i=>mod.has(i)||mod.set(i,doc.clips.get(i)));
let tb=null;if(edits.length){const at=document.createElement('canvas');at.width=wt;at.height=ht;const g=at.getContext('2d');edits.forEach(([,e],i)=>g.drawImage(e.cv,...pos[i]));const px=g.getImageData(0,0,wt,ht).data;
tb=new Uint8Array(5+wt*ht*bpp);tb.set([fmt,wt&255,wt>>8,ht&255,ht>>8]);for(let i=0,o=5;i<px.length;i+=4,o+=bpp){if(fmt===2){const v=px[i]>>4<<12|px[i+1]>>4<<8|px[i+2]>>4<<4|px[i+3]>>4;tb[o]=v&255;tb[o+1]=v>>8}else tb.set(px.subarray(i,i+4),o)}
const index=u16(doc.head,4);edits.forEach(([key,e],i)=>{const[cid,f]=key.split(':').map(Number),[px0,py0]=pos[i],w=e.cv.width,h=e.cv.height,id=++max,z=W(),c=W(),quad=[[0,0],[w,0],[w,h],[0,h]];
c.u8(index);c.u8(4);for(const[a,b]of quad){c.i32(Math.round((e.x0+a)*20));c.i32(Math.round((e.y0+b)*20))}for(const[a,b]of quad){c.u16(Math.round((px0+a)*65535/wt));c.u16(Math.round((py0+b)*65535/ht))}
z.u16(id);z.u16(1);z.u16(4);z.tag(22,c.a);z.tag(0,[]);extra.push(z.a);
const old=mod.get(cid)||doc.clips.get(cid),m={...old,binds:[...old.binds,{id,blend:0,raw:[255]}],frames:old.frames.map(q=>({...q}))};m.frames[f].els=[[m.binds.length-1,65535,65535]];mod.set(cid,m)});
const n=u16(head,0)+edits.length,t=u16(head,4)+1;head.set([n&255,n>>8],0);head.set([t&255,t>>8],4)}
out.raw(head);const last=doc.tags.map(g=>[1,24,27,28].includes(g.t)).lastIndexOf(true);let placed=false;
doc.tags.forEach((g,i)=>{const clip=CLIPS.includes(g.t);if(clip&&!placed){extra.forEach(b=>out.tag(18,b));placed=true}const m=clip&&mod.get(u16(g.b,0));out.tag(g.t,m?writeClip(m):g.b);if(tb&&i===last)out.tag(1,[fmt,wt&255,wt>>8,ht&255,ht>>8])});
let tex=s.texRaw;if(tb){const n=tb.length;tex=new Uint8Array(s.texRaw.length+5+n);tex.set(s.texRaw.subarray(0,s.texRaw.length-5));tex.set([1,n&255,n>>8&255,n>>16&255,n>>>24],s.texRaw.length-5);tex.set(tb,s.texRaw.length)}
return[pack(Uint8Array.from(out.a)),pack(tex)]}
async function decode(s){if(!s.doc){const d=parseMain(await unpack(s.main));s.texRaw=await unpack(s.tex);s.texList=parseTex(s.texRaw);s.doc=d}}
const changed=s=>s.edits.size||s.isNew||s.force;
async function scFiles(root){const out=[];for(const[n,s]of Object.entries(SCF)){if(!changed(s))continue;let m,t;if(s.edits.size||s.blank||s.force){await decode(s);[m,t]=build(s)}else{m=new Uint8Array(await s.main.arrayBuffer());t=new Uint8Array(await s.tex.arrayBuffer())}out.push([root+'/sc/'+n+'.sc',m],[root+'/sc/'+n+(s.sfx||'_tex')+'.sc',t])}return out}
function addSC(files){for(const f of files){const m=f.name.match(/^(.*?)(_lowres_tex|_highres_tex|_tex)?\.sc$/);if(!m)continue;const s=SCF[m[1]]||(SCF[m[1]]={edits:new Map});if(m[2]){s.tex=f;s.sfx=m[2]}else s.main=f}}
const CATG=[['chr_','Personnages|Characters'],['building_','Bâtiments|Buildings'],['effects','Effets|Effects'],['level_','Arènes|Arenas'],['ui','Interface|Interface'],['','Autres|Other']],catOf=n=>CATG.findIndex(c=>n.startsWith(c[0]));
function gfx(cat){view=()=>gfx(cat);bar();const names=Object.keys(SCF).sort(),inp=el('input',{type:'file',multiple:true,accept:'.sc',hidden:true,onchange:e=>busy(()=>{addSC(e.target.files);gfx()})});
M.replaceChildren(el('h2',{textContent:tr('Graphismes|Graphics')}),el('div',{className:'r'},el('label',{className:'b go'},tr('Importer tes .sc|Import your .sc'),inp),window.showDirectoryPicker?btn(tr('Dossier sc|sc folder'),async()=>{const d=await showDirectoryPicker(),fs=[];for await(const h of d.values())if(h.name.endsWith('.sc'))fs.push(await h.getFile());addSC(fs);gfx()}):'',names.length?btn('+ '+tr('Nouveau .sc|New .sc'),newSC):''),
el('div',{className:'r'},...CATG.map((c,i)=>btn(tr(c[1])+' ('+names.filter(n=>catOf(n)===i).length+')',()=>gfx(i),i===cat?'on':''))),el('div',{className:'g'},...names.filter(n=>catOf(n)===cat).map(n=>btn(n+(changed(SCF[n])?' •':''),()=>openSC(n),'t'))))}
async function openSC(n){const s=SCF[n];if(!s.main||!s.tex)return alert(tr('Il manque le fichier principal ou son _tex.|The main file or its _tex is missing.'));await decode(s);view=()=>openSC(n);bar();const box=el('div',{className:'r'}),draw=q=>box.replaceChildren(...s.doc.ex.filter(([x])=>x.toLowerCase().includes(q.toLowerCase())).slice(0,80).map(([x,id])=>btn(x,()=>anim(n,x,id,0))));
M.replaceChildren(btn('← '+tr('Graphismes|Graphics'),()=>gfx(catOf(n))),el('h2',{textContent:n}),el('input',{type:'search',placeholder:L('search'),oninput:e=>draw(e.target.value)}),box,btn(tr('Réenregistrer sans changement (test en jeu)|Re-save unchanged (in-game test)'),()=>{s.force=true;alert(tr('Touche Exporter, puis teste ce fichier dans ton jeu.|Tap Export, then test this file in your game.'))}));draw('')}
function anim(n,name,id,f){clearInterval(timer2);timer2=0;const s=SCF[n],c=s.doc.clips.get(id),len=c?.frames.length||1;view=()=>anim(n,name,id,f);bar();const holder=el('div',{className:'sv'}),info=el('small',{});
const show=()=>{const ed=s.edits.get(id+':'+f),r=ed||render(s,id,f),cv=el('canvas',{width:r.cv.width,height:r.cv.height,className:'ck'});cv.getContext('2d').drawImage(r.cv,0,0);cv.style.maxWidth='100%';holder.replaceChildren(cv);info.textContent=(f+1)+' / '+len+(ed?' •':'')};
const range=el('input',{type:'range',min:0,max:len-1,value:f,oninput:e=>{f=+e.target.value;show()}}),step=d=>()=>{f=(f+d+len)%len;range.value=f;show()};
M.replaceChildren(btn('← '+n,()=>openSC(n)),el('h2',{textContent:name}),holder,range,info,el('div',{className:'r'},btn('◀',step(-1)),btn('▶',step(1)),btn('⏯',()=>{if(timer2){clearInterval(timer2);timer2=0}else timer2=setInterval(()=>{if(!holder.isConnected)return clearInterval(timer2);step(1)()},1000/(c?.fps||30))}),c?btn(tr('Éditeur d’animation|Animation editor'),()=>{clearInterval(timer2);animEditor(n,name,id,f)},'go'):''));show()}
function paint(n,name,id,f){const s=SCF[n],src=s.edits.get(id+':'+f)||render(s,id,f);view=()=>anim(n,name,id,f);bar();
const cv=el('canvas',{width:src.cv.width,height:src.cv.height,className:'ck'}),g=cv.getContext('2d'),hist=[];g.drawImage(src.cv,0,0);
const save=()=>{hist.push(g.getImageData(0,0,cv.width,cv.height));if(hist.length>20)hist.shift()},undoP=()=>{const h=hist.pop();if(h)g.putImageData(h,0,0)};
let tool='brush',size=4,zoom=Math.max(1,Math.min(6,Math.floor(320/cv.width))),last=null;
const fit=()=>cv.style.width=cv.width*zoom+'px';cv.style.touchAction='none';cv.style.imageRendering='pixelated';fit();
const pos=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height]};
const line=(a,b)=>{g.save();g.lineCap='round';g.lineWidth=size;g.strokeStyle=pcol;if(tool==='erase')g.globalCompositeOperation='destination-out';g.beginPath();g.moveTo(...a);g.lineTo(b[0]+.01,b[1]);g.stroke();g.restore()};
cv.onpointerdown=e=>{save();cv.setPointerCapture(e.pointerId);last=pos(e);line(last,last)};cv.onpointermove=e=>{if(last){const p=pos(e);line(last,p);last=p}};cv.onpointerup=cv.onpointercancel=()=>last=null;
const copy=()=>{const t=el('canvas',{width:cv.width,height:cv.height});t.getContext('2d').drawImage(cv,0,0);return t};
const redo=fn=>{const t=copy();save();g.clearRect(0,0,cv.width,cv.height);g.save();fn(t);g.restore()},filt=v=>redo(t=>{g.filter=v;g.drawImage(t,0,0)});
const put=(img,over)=>{if(!img)return;save();if(!over)g.clearRect(0,0,cv.width,cv.height);const k=Math.min(1,cv.width/img.width,cv.height/img.height);g.drawImage(img,(cv.width-img.width*k)/2,(cv.height-img.height*k)/2,img.width*k,img.height*k)};
const file=el('input',{type:'file',accept:'image/*',hidden:true,onchange:async e=>{const x=e.target.files[0];if(x)put(await createImageBitmap(x));e.target.value=''}});
document.onkeydown=e=>{if(!cv.isConnected||!(e.ctrlKey||e.metaKey))return;if(e.key==='z')undoP();else if(e.key==='c')clipb=copy();else if(e.key==='v')put(clipb,true);else return;e.preventDefault()};
const T=(a,fn)=>btn(tr(a),fn),box=el('div',{className:'sv'},cv);
M.replaceChildren(btn('← '+name,()=>anim(n,name,id,f)),el('div',{className:'r'},T('Pinceau|Brush',()=>tool='brush'),T('Gomme|Eraser',()=>tool='erase'),el('input',{type:'color',value:pcol,className:'col',oninput:e=>pcol=e.target.value}),T('↶',undoP),T('Zoom +',()=>{zoom++;fit()}),T('Zoom −',()=>{zoom=Math.max(1,zoom-1);fit()})),
el('input',{type:'range',min:1,max:40,value:size,oninput:e=>size=+e.target.value}),box,
el('div',{className:'r'},el('label',{className:'b'},tr('Importer une image|Import image'),file),T('Copier|Copy',()=>clipb=copy()),T('Coller|Paste',()=>put(clipb)),T('Coller au-dessus|Paste over',()=>put(clipb,true)),T('Miroir|Flip',()=>redo(t=>{g.scale(-1,1);g.drawImage(t,-cv.width,0)})),T('Teinte|Hue',()=>filt('hue-rotate(45deg)')),T('Clair|Lighter',()=>filt('brightness(1.15)')),T('Sombre|Darker',()=>filt('brightness(.87)')),T('Gris|Gray',()=>filt('grayscale(1)'))),
btn(tr('Valider cette image|Apply to this frame'),()=>{s.edits.set(id+':'+f,{cv:copy(),x0:src.x0,y0:src.y0});anim(n,name,id,f)},'go'))}
function newSC(){view=newSC;bar();const id=el('input',{placeholder:'chr_mon_perso'}),sel=el('select',{},...Object.keys(SCF).filter(n=>SCF[n].main&&SCF[n].tex&&!['effects','ui','ui_spells'].includes(n)).sort().map(n=>el('option',{value:n,textContent:n})));
const make=(blank,then=openSC)=>async()=>{const k=id.value.trim(),b=SCF[sel.value];if(!b||!/^[a-z0-9_]+$/i.test(k)||SCF[k])return alert(L('dupe'));SCF[k]={main:b.main,tex:b.tex,sfx:b.sfx,edits:new Map,isNew:true,blank};await decode(SCF[k]);await then(k)};if(SCF.chr_knight)sel.value='chr_knight';id.value='chr_mon_perso';

M.replaceChildren(btn('← '+tr('Graphismes|Graphics'),()=>gfx()),el('h2',{textContent:tr('Nouveau .sc|New .sc')}),el('label',{},tr('Nom du fichier|File name'),id),el('label',{},tr('Base|Base'),sel),el('div',{className:'r'},btn(tr('Copier la base|Copy the base'),make(false),'go'),btn(tr('Vide, mêmes animations|Empty, same animations'),make(true)),btn(tr('Depuis un modèle 3D (.glb ou .scw)|From a 3D model (.glb or .scw)'),make(true,import3d),'go')))}
