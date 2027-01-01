// .glb Supercell (FlatBuffers + SC_odin_format) -> modèle utilisable directement.
// Porté en JavaScript depuis Supercell-Flat-Converter (DaniilSV).
function flex(u){if(!u?.length)return{};const v=new DataView(u.buffer,u.byteOffset,u.length),
num=(p,w,t)=>t===3?(w===4?v.getFloat32(p,true):v.getFloat64(p,true)):w===8?Number(t===1?v.getBigInt64(p,true):v.getBigUint64(p,true)):v[(t===1?'getInt':'getUint')+w*8](p,true),
up=(p,w)=>p-num(p,w,2),key=p=>{let e=p;while(u[e])e++;return new TextDecoder().decode(u.subarray(p,e))};
function read(p,pw,packed){const t=packed>>2,w=1<<(packed&3);if(t===0)return null;if(t<=3)return num(p,pw,t);if(t===26)return!!u[p];const q=up(p,pw);if(t===4)return key(q);if(t>=6&&t<=8)return num(q,w,t-5);
if(t>=16&&t<=24){const n=(t-16)/3+2|0,k=(t-16)%3+1;return Array.from({length:n},(_,i)=>num(q+i*w,w,k))}
const n=num(q-w,w,2);if(t===5)return new TextDecoder().decode(u.subarray(q,q+n));if(t===25)return u.slice(q,q+n);
if(t===9){const kw=num(q-2*w,w,2),ks=up(q-3*w,w);return Object.fromEntries(Array.from({length:n},(_,i)=>[key(up(ks+i*kw,kw)),read(q+i*w,w,u[q+n*w+i])]))}
if(t===10)return Array.from({length:n},(_,i)=>read(q+i*w,w,u[q+n*w+i]));
if(t===36)return Array.from({length:n},(_,i)=>!!u[q+i]);const k=t===14?4:t-10;return Array.from({length:n},(_,i)=>k===4?key(up(q+i*w,w)):num(q+i*w,w,k))}
const bw=u[u.length-1];return read(u.length-2-bw,bw,u[u.length-2])}
function odinGlb(buf){const all=new DataView(buf);let fb,bin;for(let o=12;o+8<=buf.byteLength;){const n=all.getUint32(o,true),t=all.getUint32(o+4,true);if(t===0x32414c46)fb=new Uint8Array(buf,o+8,n);if(t===0x4e4942)bin=o+8;o+=8+n}
const d=new DataView(fb.buffer,fb.byteOffset,fb.length),u32=p=>d.getUint32(p,true),ref=p=>p+u32(p),
T=p=>{const vt=p-d.getInt32(p,true),n=d.getUint16(vt,true),at=i=>{const s=4+2*i;const o=s<n?d.getUint16(vt+s,true):0;return o?p+o:0};
const vec=i=>{const a=at(i);if(!a)return[];const q=ref(a);return Array.from({length:u32(q)},(_,k)=>q+4+4*k)};
return{int:(i,def=0)=>at(i)?d.getInt32(at(i),true):def,byte:i=>at(i)?d.getUint8(at(i)):0,vec,
floats:i=>at(i)?vec(i).map(p=>d.getFloat32(p,true)):undefined,ints:i=>vec(i).map(p=>d.getInt32(p,true)),tables:i=>vec(i).map(p=>T(ref(p))),
str:i=>{if(!at(i))return;const q=ref(at(i));return new TextDecoder().decode(fb.subarray(q+4,q+4+u32(q)))},
flex:i=>{if(!at(i))return{};const q=ref(at(i));return flex(fb.subarray(q+4,q+4+u32(q)))}}},
root=T(u32(0));
const views=root.tables(3).map(v=>({off:v.int(2),len:v.int(1),stride:v.int(3)})),
raw=root.tables(0).map(a=>({view:a.int(0,-1),off:a.int(1),type:a.int(2,5120)&0xffff,count:a.int(3),norm:!!a.byte(9),k:[1,2,3,4,4,9,16][a.byte(11)]}));
const SZ={5120:[1,'getInt8',127],5121:[1,'getUint8',255],5122:[2,'getInt16',32767],5123:[2,'getUint16',65535],5125:[4,'getUint32',1],5126:[4,'getFloat32',1]};
const values=i=>{const a=raw[i],v=views[a.view],[s,get]=SZ[a.type],st=v.stride||s*a.k,base=bin+v.off+a.off,out=[];for(let e=0;e<a.count;e++)for(let c=0;c<a.k;c++)out.push(all[get](base+e*st+c*s,true));return out};
const ext=root.flex(6).SC_odin_format||{},acc=[],add=data=>acc.push({data})-1,lazy=new Map,
keep=i=>{if(!lazy.has(i)){const a=raw[i],x=values(i);lazy.set(i,add(a.norm?x.map(n=>n/SZ[a.type][2]):x))}return lazy.get(i)};
const nodes=root.tables(13).map(n=>({name:n.str(6),mesh:n.int(5,-1)<0?undefined:n.int(5),skin:n.int(9,-1)<0?undefined:n.int(9),rotation:n.floats(7),scale:n.floats(8),translation:n.floats(10),matrix:n.floats(11),children:n.ints(1),parent:n.flex(2).SC_odin_format?.parent}));
nodes.forEach((n,i)=>{if(n.parent>=0)nodes[n.parent].children.push(i)});
const skins=root.tables(17).map(s=>({joints:s.ints(3),inverseBindMatrices:keep(s.int(2,-1))}));
// sommets entrelacés
const prims=root.tables(12).map(m=>m.tables(3).map(p=>({p,o:p.flex(1).SC_odin_format,idx:p.int(3,-1),mat:p.int(4,-1)}))),cache=new Map,count=new Map;
for(const x of prims.flat())if(x.o){const n=values(x.idx).reduce((a,b)=>Math.max(a,b),0)+1,k=x.o.meshDataInfoIndex;count.set(k,Math.max(count.get(k)||0,n))}
const NAMES={0:'POSITION',1:'NORMAL',2:'TEXCOORD_0',5:'JOINTS_0',6:'WEIGHTS_0'};
const attributes=o=>{const id=o.meshDataInfoIndex;if(cache.has(id))return cache.get(id);const out={},n=count.get(id),base=bin+views[ext.bufferView].off;
for(const desc of(o.vertexDescriptors||ext.meshDataInfos[id].vertexDescriptors))for(const a of desc.attributes){const name=NAMES[a.index];if(!name)continue;const data=[],f=a.format;if(f===22)console.log('f22',name);const norm=a.interpretAsInteger===false||(a.interpretAsInteger==null&&f===9);
for(let v=0;v<n;v++){const p=base+desc.offset+desc.stride*v+a.offset;if(f===36){const w=all.getUint32(p,true),x=(w>>>21)*.0002442,y=(w>>>10&2047)*.0002442,z=(w&1023)*.0002442;data.push(1-x-y-z,x,y,z)}
else if(f===29||f===30)for(let c=0;c<(f===29?2:3);c++)data.push(all.getFloat32(p+4*c,true));else if(f===3||f===9||f===12)for(let c=0;c<(f===12?3:4);c++)data.push(all.getUint8(p+c)/(norm?255:1));else if(f===22||f===24)for(let c=0;c<(f===22?2:4);c++)data.push(Math.max(-1,all.getInt16(p+2*c,true)/32767));else{console.log('format non lu',f,name);break}}
out[name]=add(data)}cache.set(id,out);return out};
const meshes=prims.map(m=>({primitives:m.filter(x=>x.o).map(x=>({attributes:attributes(x.o),indices:keep(x.idx),material:x.mat<0?undefined:x.mat}))}));
const animations=ext.animation?[odinAnim(ext.animation,values,add)]:[];
const j={nodes,meshes,skins,animations,materials:ext.materials||[],textures:[],images:[]};
return{rig:true,j,acc:i=>acc[i].data,bytes:()=>new ArrayBuffer(0)}}
// animation : 10 valeurs par image et par os (position, rotation, échelle)
function odinAnim(an,values,add){const spf=1/(an.frameRate||30),total=an.keyframesCount||an.keyframeCount||1,tracks=[];
if(an.packed){const P=an.packed,data=values(P.dataAccessor),base=values(P.nodeAccessor),rot=P.uintAccessor==null?null:values(P.uintAccessor),stride=rot?8:12,cont=!!rot;
const frameStride=P.nodes.reduce((s,n)=>{const f=n.flags||0;return s+(f&2?4:0)+(f&4?3:0)+(f&16?3:f&8?1:0)},0);let at=0,rc=0;
P.nodes.forEach((n,ni)=>{const f=n.flags||0,frames=n.frameCount,has=f&24;let b=ni*stride;const next=()=>base[b++],t0=[next(),next(),next()],q0=rot?rot.slice(rc,rc+=4):[next(),next(),next(),next()],r0=q0.map(x=>x/(Math.hypot(...q0)||1)),s0=[next(),next(),next()],mt=next(),ms=next(),out=[];
let local=0;const read=()=>data[at++];
const frame=()=>{if(f&1)read();const r=f&2?[read(),read(),read(),read()].map(x=>x/32767):r0,t=f&4?t0.map(x=>x+read()*mt):t0;let s=s0;if(f&8&&f&16)s=s0.map(x=>x+read()*ms);else if(f&8){const v=read()*ms;s=s0.map(x=>x+v)}else if(f&16)s=s0;return[...t,...r,...s]};
if(!cont){for(let i=0;i<frames;i++){if(!(f&1))at=frameStride*i+local;out.push(frame())}}
else if(!f)for(let i=0;i<frames;i++)out.push([...t0,...r0,...s0]);
else while(out.length<frames){if(out.length){for(let k=Math.abs(read());k--;)out.push(out[out.length-1]);if(out.length>=frames)break}for(let k=read();k--;)out.push(frame())}
tracks.push({node:n.nodeIndex||0,frames:out})})}
else{const x=values(an.accessor),map=an.keyframeCounts&&an.keyframeCounts.flatMap((n,i)=>Array(an.nodesNumberPerKeyframe[i]).fill(n));let at=0;
an.nodes.forEach((node,i)=>{const frames=Array.from({length:map?map[i]:total},()=>x.slice(at,at+=10));tracks.push({node,frames})})}
const channels=[],samplers=[];for(const{node,frames}of tracks){const input=add(frames.map((_,i)=>i*spf));for(const[path,a,b]of[['translation',0,3],['rotation',3,7],['scale',7,10]]){channels.push({sampler:samplers.length,target:{node,path}});samplers.push({input,output:add(frames.flatMap(q=>q.slice(a,b)))})}}
return{name:'',channels,samplers}}
