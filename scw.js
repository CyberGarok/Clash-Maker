// Lecture des modèles .scw (SC3D v2) et des textures .ktx (ETC1)
function scwRead(buf){const v=new DataView(buf),u8=new Uint8Array(buf),out={geoms:[],nodes:[],fps:30};if(String.fromCharCode(...u8.subarray(0,4))!=='SC3D')throw Error('SCW ?');
let o=4;const num=k=>{let x=0;while(k--)x=x*256+u8[o++];return x},i16=()=>{const x=v.getInt16(o);o+=2;return x/32512},f32=()=>{const x=v.getFloat32(o);o+=4;return x},str=()=>{const n=num(2),s=new TextDecoder().decode(u8.subarray(o,o+n));o+=n;return s},mat=()=>{const m=[...Array(16)].map(f32);return m.map((_,i)=>m[(i%4)*4+(i/4|0)])};
let next=4;while(next+8<=u8.length){o=next;const len=num(4),tag=String.fromCharCode(...u8.subarray(o,o+4));o+=4;next=o+len+4;
if(tag==='HEAD'){num(2);out.fps=num(2)||30}
else if(tag==='GEOM'){const name=str();str();const g={name,attr:{}};for(let n=num(1);n--;){const a=str(),slot=num(1);num(1);const stride=num(1),scale=f32(),count=num(4),d=new Float32Array(count*stride);for(let i=0;i<d.length;i++){d[i]=v.getInt16(o)/32767*scale;o+=2}g.attr[a]={slot,stride,d}}
g.shape=num(1)?mat():null;g.joints=[...Array(num(1))].map(()=>({name:str(),ibm:mat()}));g.weights=[...Array(num(4))].map(()=>({j:[num(1),num(1),num(1),num(1)],w:[num(2),num(2),num(2),num(2)].map(x=>x/65535)}));
g.idx=[];for(let n=num(1);n--;){str();str();const tris=num(2),inputs=num(1),width=num(1);for(let i=tris*3;i--;){const c=[];for(let k=0;k<inputs;k++)c.push(num(width));g.idx.push(c)}}out.geoms.push(g)}
else if(tag==='NODE'){for(let n=num(2);n--;){const node={name:str(),parent:str(),frames:[]};
for(let k=num(2);k--;){str();str();for(let m=num(1);m--;){str();str()}}
const count=num(2);if(count){const flags=num(1);let first;for(let f=0;f<count;f++){const id=num(2),rec=first?{r:first.r,t:[...first.t],s:[...first.s]}:{r:null,t:[0,0,0],s:[1,1,1]};if(!first||flags&1)rec.r=[i16(),i16(),i16(),i16()];for(let b=0;b<3;b++)if(!first||flags>>b+1&1)rec.t[b]=f32();for(let b=0;b<3;b++)if(!first||flags>>b+4&1)rec.s[b]=f32();rec.id=id;first||=rec;node.frames.push(rec)}}out.nodes.push(node)}}}return out}
function scwModel(buf){const s=scwRead(buf),nodes=s.nodes.map(n=>({name:n.name,children:[],translation:n.frames[0]?.t,rotation:n.frames[0]?.r,scale:n.frames[0]?.s}));const at=name=>{const i=nodes.findIndex(n=>n.name===name);if(i<0)throw Error('Os manquant : '+name);return i};
s.nodes.forEach((n,i)=>{if(n.parent)nodes[at(n.parent)].children.push(i)});if(!s.geoms.length)throw Error('Ce .scw ne contient pas de modèle (choisis le fichier _geo).');
const parts=s.geoms.map(g=>{const A=g.attr,n=g.idx.length,p={ni:0,pos:[],nor:[],uv:[],jo:[],we:[],idx:[...Array(n).keys()],tex:0,color:[1,1,1,1]},slot=k=>A[k].slot;
for(const c of g.idx){const vi=c[slot('POSITION')];for(const[key,attr]of[['pos','POSITION'],['nor','NORMAL'],['uv','TEXCOORD']]){const a=A[attr],i=c[a.slot]*a.stride;for(let k=0;k<a.stride;k++)p[key].push(a.d[i+k])}p.uv[p.uv.length-1]=1-p.uv[p.uv.length-1];const w=g.weights[vi];p.jo.push(...w.j);p.we.push(...w.w)}
p.skin={joints:g.joints.map(j=>at(j.name))};p.ibm=g.joints.flatMap(j=>g.shape?mul4(j.ibm,g.shape):j.ibm);return p});
return{g:{j:{nodes,images:[]}},parts}}
function scwClips(buf,name){const s=scwRead(buf),ch=[];for(const n of s.nodes){if(!n.frames.length)continue;const t=n.frames.map(f=>f.id/s.fps);for(const[path,k]of[['rotation','r'],['translation','t'],['scale','s']])ch.push({node:n.name,path,t,v:n.frames.flatMap(f=>f[k]),mode:'LINEAR'})}
return ch.length?[{name,ch,dur:Math.max(...ch.map(c=>c.t[c.t.length-1]))}]:[]}
function etc1(buf){const v=new DataView(buf);if(v.getUint32(28,true)!==36196)throw Error('Ce .ktx n’est pas en ETC1.');const W=v.getUint32(36,true),H=v.getUint32(40,true),px=new Uint8ClampedArray(W*H*4),b=new Uint8Array(buf);let o=68+v.getUint32(60,true);
const T=[[2,8],[5,17],[9,29],[13,42],[18,60],[24,80],[33,106],[47,183]],five=c=>c<<3|c>>2;
for(let by=0;by<H;by+=4)for(let bx=0;bx<W;bx+=4,o+=8){const f=b[o+3],lo=v.getUint32(o+4),c=[[],[]];for(let k=0;k<3;k++){const x=b[o+k];if(f&2){const a=x>>3;c[0][k]=five(a);c[1][k]=five(a+((x&7)<<29>>29))}else{c[0][k]=(x>>4)*17;c[1][k]=(x&15)*17}}
for(let x=0;x<4;x++)for(let y=0;y<4;y++){if(bx+x>=W||by+y>=H)continue;const i=x*4+y,s=(f&1?y:x)>>1,m=T[s?f>>2&7:f>>5][lo>>>i&1]*(lo>>>i+16&1?-1:1),p=((by+y)*W+bx+x)*4;px[p]=c[s][0]+m;px[p+1]=c[s][1]+m;px[p+2]=c[s][2]+m;px[p+3]=255}}
return{width:W,height:H,data:px}}
async function texture3d(file){if(!/\.ktx$/i.test(file.name))return createImageBitmap(file,{premultiplyAlpha:'none'});const t=etc1(await file.arrayBuffer());return createImageBitmap(new ImageData(t.data,t.width,t.height))}
