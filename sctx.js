// textures .sctx : zstd puis ASTC décodé par la carte graphique (la plupart des téléphones Android)
const imageTex=texture3d;
texture3d=async function(file){if(!/\.sctx$/i.test(file.name))return imageTex(file);
const b=new Uint8Array(await file.arrayBuffer()),v=new DataView(b.buffer),t=4+v.getUint32(4,true),vt=t-v.getInt32(t,true),at=i=>t+v.getUint16(vt+4+2*i,true),
type=v.getUint32(at(1),true),w=v.getUint16(at(2),true),h=v.getUint16(at(2)+2,true),b6=type===208,bs=b6?6:type===204||type===186?4:8,fmt={4:0x93b0,6:0x93b4,8:0x93b7}[bs];
if(![186,194,204,208,212].includes(type))throw Error('SCTX : format '+type);
let z=0;while(z<b.length-4&&v.getUint32(z,true)!==0xfd2fb528)z++;
const{decompress}=await import('https://cdn.jsdelivr.net/npm/fzstd@0.1.1/+esm'),data=decompress(b.subarray(z)).subarray(0,Math.ceil(w/bs)*Math.ceil(h/bs)*16);
const cv=Object.assign(document.createElement('canvas'),{width:w,height:h}),gl=cv.getContext('webgl',{premultipliedAlpha:false,preserveDrawingBuffer:true});
if(!gl?.getExtension('WEBGL_compressed_texture_astc')){alert(tr('Cet appareil ne lit pas les .sctx (ASTC). Utilise ton téléphone ou un PNG.|This device cannot read .sctx (ASTC). Use your phone or a PNG.'));throw Error('ASTC')}
const p=gl.createProgram();for(const[k,src]of[[gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 u;void main(){u=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}'],[gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 u;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,u);}']]){const s=gl.createShader(k);gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(p,s)}gl.linkProgram(p);gl.useProgram(p);
gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.compressedTexImage2D(gl.TEXTURE_2D,0,fmt,w,h,0,data);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const l=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);
return createImageBitmap(cv,{premultiplyAlpha:'none'})};
const plainGlb=glb;glb=function(buf){return new DataView(buf).getUint32(16,true)===0x32414c46?odinGlb(buf):plainGlb(buf)};
