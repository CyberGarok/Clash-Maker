// LZMA (lc=3, lp=0, pb=2) : décodage complet, compression simple
const P=n=>new Uint16Array(n).fill(1024),LP=()=>({c:P(2),l:P(128),m:P(128),h:P(256)});
function model(bit){const M={match:P(192),rep:P(12),g0:P(12),g1:P(12),g2:P(12),long:P(192),slot:P(256),spec:P(115),al:P(16),len:LP(),rlen:LP()};
M.tree=(a,o,n,v)=>{let m=1;for(let i=n-1;i>=0;i--)m=m*2+bit(a,o+m,v>>i&1);return m-(1<<n)};
M.rtree=(a,o,n,v)=>{let m=1,r=0;for(let i=0;i<n;i++){const b=bit(a,o+m,v>>i&1);m=m*2+b;r|=b<<i}return r};
M.L=(L,ps,v)=>!bit(L.c,0,+(v>=8))?M.tree(L.l,ps*8,3,v):!bit(L.c,1,+(v>=16))?8+M.tree(L.m,ps*8,3,v-8):16+M.tree(L.h,0,8,v-16);
M.lit=(a,base,st,mb,v)=>{if(st<7)return M.tree(a,base,8,v);let m=1,of=256;for(let i=7;i>=0;i--){mb<<=1;const x=mb&of,b=bit(a,base+of+x+m,v>>i&1);m=m*2+b;of&=b?x:~x}return m&255};return M}
const afterLit=s=>s<4?0:s<10?s-3:s-6;
function lzmaDecode(c){let d=c[0];const lc=d%9;d=d/9|0;const lp=d%5,pb=d/5|0,size=(c[5]|c[6]<<8|c[7]<<16|c[8]<<24)>>>0,out=new Uint8Array(size);
let p=10,range=0xFFFFFFFF,code=(c[10]<<24|c[11]<<16|c[12]<<8|c[13])>>>0;p=14;
const norm=()=>{if(range<16777216){range=(range*256)>>>0;code=(code*256+(c[p++]|0))>>>0}};
const M=model((a,i)=>{norm();const b=(range>>>11)*a[i];if(code<b){range=b;a[i]+=(2048-a[i])>>5;return 0}range-=b;code-=b;a[i]-=a[i]>>5;return 1}),bit=(a,i)=>M.rtree(a,i-1,1,0),lit=P(768<<(lc+lp));
let n=0,s=0,r0=0,r1=0,r2=0,r3=0;while(n<size){const ps=n&(1<<pb)-1;
if(!bit(M.match,s*16+ps)){const prev=n?out[n-1]:0;out[n]=M.lit(lit,(((n&(1<<lp)-1)<<lc)+(prev>>8-lc))*768,s,s<7?0:out[n-r0-1],0);n++;s=afterLit(s);continue}
let len;if(bit(M.rep,s)){if(!bit(M.g0,s)){if(!bit(M.long,s*16+ps)){out[n]=out[n-r0-1];n++;s=s<7?9:11;continue}}else{let x;if(!bit(M.g1,s))x=r1;else{if(!bit(M.g2,s))x=r2;else{x=r3;r3=r2}r2=r1}r1=r0;r0=x}len=M.L(M.rlen,ps,0)+2;s=s<7?8:11}
else{r3=r2;r2=r1;r1=r0;len=M.L(M.len,ps,0)+2;s=s<7?7:10;const sl=M.tree(M.slot,Math.min(len-2,3)*64,6,0);
if(sl<4)r0=sl;else{const nd=(sl>>1)-1;r0=(2|sl&1)*2**nd;if(sl<14)r0+=M.rtree(M.spec,r0-sl,nd,0);else{let v=0;for(let i=4;i<nd;i++){norm();range>>>=1;const b=code>=range?1:0;if(b)code-=range;v=v*2+b}r0+=v*16+M.rtree(M.al,0,4,0)}}}
if(r0>=n||n+len>size)throw Error('LZMA');for(;len--;n++)out[n]=out[n-r0-1]}return out}
function lzmaEncode(d){const size=d.length,out=[93,0,0,4,0,size&255,size>>>8&255,size>>>16&255,size>>>24];
let low=0,range=0xFFFFFFFF,cache=0,cs=1;
const shift=()=>{if(low<0xFF000000||low>=4294967296){const carry=low>=4294967296?1:0;let t=cache;do{out.push(t+carry&255);t=255}while(--cs);cache=low>>>24}cs++;low=(low%16777216)*256};
const norm=()=>{while(range<16777216){range*=256;shift()}};
const bit=(a,i,v)=>{const b=(range>>>11)*a[i];if(!v){range=b;a[i]+=(2048-a[i])>>5}else{low+=b;range-=b;a[i]-=a[i]>>5}norm();return v};
const M=model(bit),lit=P(768<<3),head=new Int32Array(65536).fill(-1),prev=new Int32Array(size);
const h=i=>(d[i]<<8^d[i+1]<<4^d[i+2])&65535,add=i=>{if(i+2<size){const k=h(i);prev[i]=head[k];head[k]=i}};
let n=0,s=0,r0=0;while(n<size){const ps=n&3;let best=0,dist=0;const max=Math.min(273,size-n);
if(max>2)for(let j=head[h(n)],t=24;j>=0&&n-j<=262144&&t--;j=prev[j]){let l=0;while(l<max&&d[j+l]===d[n+l])l++;if(l>best){best=l;dist=n-j-1;if(l===max)break}}
if(best<3){bit(M.match,s*16+ps,0);M.lit(lit,(n?d[n-1]>>5:0)*768,s,s<7?0:d[n-r0-1],d[n]);s=afterLit(s);add(n++);continue}
bit(M.match,s*16+ps,1);bit(M.rep,s,0);M.L(M.len,ps,best-2);s=s<7?7:10;r0=dist;
let sl=dist;if(dist>3){const k=31-Math.clz32(dist);sl=k*2+(dist>>>k-1&1)}M.tree(M.slot,Math.min(best-2,3)*64,6,sl);
if(sl>3){const nd=(sl>>1)-1,base=(2|sl&1)*2**nd,v=dist-base;if(sl<14)M.rtree(M.spec,base-sl,nd,v);else{for(let i=nd-1;i>=4;i--){range>>>=1;if(v>>>i&1)low+=range;norm()}M.rtree(M.al,0,4,v&15)}}
while(best--)add(n++)}
for(let i=0;i<5;i++)shift();return Uint8Array.from(out)}
