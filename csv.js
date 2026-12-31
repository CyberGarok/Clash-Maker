// listes déroulantes visuelles, et TID qui suivent le nom
const VIS=/ExportName|^IconFile$/;let lastEd=null;
const namesEd=editor;editor=function(...a){lastEd=a;return namesEd(...a)};
async function exportList(s){if(s.saved||s.doc){if(!s.doc||s.saved)await(s.wait||=decode(s));return s.doc.ex.map(e=>e[0])}return s.list||=parseMain(await unpack(s.main)).ex.map(e=>e[0])}
const oldInput=input;input=function(t,r,c,label){const node=oldInput(t,r,c,label),head=F[t].rows[0][c].v,ctl=node.matches?.('input,select')?node:node.querySelector('input,select');if(!ctl)return node;
if(head==='FileName')ctl.addEventListener('change',()=>setTimeout(()=>lastEd&&editor(...lastEd)));
if(!VIS.test(head)||ctl.tagName!=='INPUT'||!Object.keys(SCF).length)return node;
const fc=col(t,'FileName'),row=groups(t).find(g=>F[t].rows.slice(g.s,g.s+g.n).includes(r)),file=head==='IconFile'?'ui_spells':((r[fc]?.v||F[t].rows[row?.s]?.[fc]?.v||'').match(/([^/]+)\.sc$/)||[])[1],s=SCF[file];if(!s?.main)return node;
const sel=el('select',{},el('option',{value:ctl.value,textContent:ctl.value||'—'}));ctl.after(sel);ctl.hidden=true;
sel.onchange=()=>{if(sel.value==='\n'){ctl.hidden=false;sel.hidden=true;ctl.focus();return}ctl.value=sel.value;ctl.dispatchEvent(new Event('input',{bubbles:true}));ctl.dispatchEvent(new Event('change',{bubbles:true}))};
exportList(s).then(list=>{const all=new Set(list.filter(Boolean).map(x=>head==='IconFile'?x:x.replace(/_[a-z]+\d+_\d+$/i,'')));if(ctl.value)all.add(ctl.value);
sel.replaceChildren(el('option',{value:'',textContent:'—'}),...[...all].sort((a,b)=>a.localeCompare(b)).map(x=>el('option',{value:x,textContent:x})),el('option',{value:'\n',textContent:tr('✏️ Écrire à la main|✏️ Type it')}));sel.value=ctl.value}).catch(()=>{ctl.hidden=false;sel.remove()});return node};
// donne au nouvel élément ses propres TID, avec les textes copiés
const cellAt=(x,k)=>F[x]?F[x].rows.findIndex((r,i)=>i>1&&r[0]?.v===k):-1;
const tidUses=k=>Object.entries(F).reduce((n,[x,f])=>x==='texts'||x==='texts_patch'?n:n+f.rows.slice(2).reduce((m,r)=>m+r.filter((q,c)=>q?.v===k&&/TID/.test(f.rows[0][c]?.v)).length,0),0);
function retid(t,old,id){const g=find(t,id);if(!g)return;F[t].rows[0].forEach((h,c)=>{if(!/TID/.test(h.v))return;const cell=F[t].rows[g.s][c],v=cell?.v;if(!v)return;
const base=snake(old)&&v.includes(snake(old))?v.replace(snake(old),snake(id)):v+'_'+snake(id);if(base===v)return;let to=base,i=2;while(cellAt('texts',to)>=0||cellAt('texts_patch',to)>=0)to=base+'_'+i++;
const shared=tidUses(v)>1;mark(t);F[t].rows[g.s]=F[t].rows[g.s].slice();F[t].rows[g.s][c]={...cell,v:to};F[t].dirty=true;
for(const x of['texts','texts_patch']){const i=cellAt(x,v);if(i<0)continue;mark(x);const f=F[x],copy=f.rows[i].map(q=>({...q}));copy[0].v=to;if(shared)f.rows.push(copy);else f.rows[i]=copy;f.dirty=true}})}
// copie les textes de l'élément source vers les TID créés par la duplication
function copyTexts(t,from,id){const g=find(t,id);if(!g)return;F[t].rows[0].forEach((h,c)=>{if(!/TID/.test(h.v))return;const a=from[c],b=F[t].rows[g.s][c]?.v;if(!a||!b||a===b)return;
for(const x of['texts','texts_patch']){const i=cellAt(x,a);if(i<0)continue;mark(x);const f=F[x],copy=f.rows[i].map(q=>({...q}));copy[0].v=b;const j=cellAt(x,b);if(j<0)f.rows.push(copy);else f.rows[j]=copy;f.dirty=true}})}
function setCells(test,old,id){for(const[t,f]of Object.entries(F))f.rows[0].forEach((h,c)=>{if(!test(h.v,t))return;f.rows.forEach((r,i)=>{if(i>1&&r[c]?.v===old){mark(t);f.rows[i]=f.rows[i].slice();f.rows[i][c]={...r[c],v:id};f.dirty=true}})})}
function renameRow(t,n){const id=(prompt(tr('Nouveau nom|New name'),n)||'').trim();if(!id||id===n)return;if(!/^[^",\r\n]+$/.test(id)||names(t).includes(id))return alert(L('dupe'));
const g=find(t,n);mark(t);const r=F[t].rows[g.s].slice();r[0]={...r[0],v:id};F[t].rows[g.s]=r;F[t].dirty=true;retid(t,n,id);setCells(h=>REF[h]?.includes(t),n,id);touch(t,id);cache=null;editor(t,id)}
const oldMake=make;make=function(t,id,src){const name=id.trim(),fresh=!names(t).includes(name),from=src&&F[t].rows[src.s].map(q=>q?.v),out=oldMake(t,id,src);if(fresh&&from&&names(t).includes(name)){copyTexts(t,from,name);editor(t,name)}return out};
const tidEd=editor;editor=function(t,n,step){const out=tidEd(t,n,step);if(find(t,n))M.querySelector('h2')?.after(btn(tr('Renommer (nom et TID)|Rename (name and TID)'),()=>renameRow(t,n)));return out};
// renommer un élément d'un .sc met aussi les CSV à jour
const oldRenameItem=renameItem;renameItem=async function(n,name,id){await oldRenameItem(n,name,id);const to=SCF[n].doc.ex.find(e=>e[1]===id)?.[0];if(to&&to!==name&&!SCF[n].doc.ex.some(e=>e[0]===name)){setCells(h=>VIS.test(h),name,to);persist()}};
