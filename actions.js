// action frames : nom posé sur une image (tag 11 : nombre d'éléments puis texte)
const ACTS=['action_frame','action_frame1','action_frame2'],ACTN={action_frame:'⚡ Attaque / tir|⚡ Attack / shot',action_frame1:'👣 Pas 1|👣 Step 1',action_frame2:'👣 Pas 2|👣 Step 2'};
const getAct=q=>q.sub&&str(q.sub.b,2)[0]||'';
function withAct(q,label){const t=new TextEncoder().encode(label),b=q.sub?q.sub.b:[0,0];return{...q,sub:{t:11,b:new Uint8Array([b[0],b[1],...(label?[t.length,...t]:[255])])}}}
const actMark=q=>{const l=getAct(q);return l==='action_frame'?' ⚡':/^action_frame[12]$/.test(l)?' 👣':l?' •':''};
const actKey=x=>x.replace(/_enemy(?=_|$)/i,'').replace(/_\d+$/,'');
// pose (on) ou retire un nom à l'image f, en le déplaçant s'il était ailleurs
function moveAct(frames,f,label,old){return frames.map((q,i)=>i===f?withAct(q,label):label&&getAct(q)===label?withAct(q,''):q)}
