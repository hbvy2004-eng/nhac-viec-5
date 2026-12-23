import * as fb from './firebase.js';
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ST={late:'Trễ hạn',due:'Đến hạn hôm nay',soon:'Sắp đến hạn',doing:'Đang thực hiện',done:'Hoàn thành'},ORD=Object.keys(ST);
const T0=['NVCB','ĐA06','NNĐTKD có điều kiện','VKVLN'];let TP=T0.map(name=>({name,lead:''}));
let P=[],PN={};const idx=()=>PN=Object.fromEntries(P.map(p=>[p.id,p.name]));idx();
const CAP='CAP-Chưa phân cán bộ phụ trách',nm=i=>!i?CAP:PN[i]||'Đã xóa';const act=()=>P.filter(p=>!p.off).sort((a,b)=>a.name.localeCompare(b.name,'vi'));
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)},vn=s=>String(s||'').split('-').reverse().join('/');
const left=t=>{const a=String(t.due).split('-').map(Number),n=new Date();return Math.round((Date.UTC(a[0],a[1]-1,a[2])-Date.UTC(n.getFullYear(),n.getMonth(),n.getDate()))/864e5)};
const stat=t=>{if(t.done)return'done';const l=left(t);return l<0?'late':l===0?'due':l<=(t.remind??3)?'soon':'doing'};
const when=t=>{if(t.done)return'Đã xong';const l=left(t);return l<0?`Trễ ${-l} ngày`:l===0?'Hết hạn hôm nay':`Còn ${l} ngày`};
let T=[],col=null,cfg=null,ready=false,pick=false,picks=new Set(),okP=false,okT=false,isA=false,mid=null,my=null,fl='',tab='jobs',cur=null,sel=new Set(),ac=null,last=0,busy=false;
const say=(m,undo)=>{const b=$('msg').lastElementChild;$('msg').firstElementChild.textContent=m;b.hidden=!undo;b.onclick=()=>{$('msg').hidden=true;undo()};$('msg').hidden=false;clearTimeout(say.t);say.t=setTimeout(()=>$('msg').hidden=true,undo?12000:3500)};
const names=t=>[t.lead,...(t.team||[])].map(nm);
const has=(t,p)=>p==='cap'?!t.lead:t.lead===p||(t.team||[]).includes(p),alive=()=>T.filter(t=>!$('who').value||has(t,$('who').value));
const view=()=>{const q=$('q').value.trim().toLowerCase(),tp=$('topic').value;return alive().filter(t=>(!fl||stat(t)===fl)&&(!tp||t.topic===tp)&&(!q||[t.title,t.unit,t.topic,...names(t)].join(' ').toLowerCase().includes(q))).sort((a,b)=>(!!a.done-!!b.done)||String(a.due).localeCompare(String(b.due)))};
const opts=(el,first,list)=>{const v=el.value,h=`<option value="">${first}</option>`+list.map(([k,n])=>`<option value="${esc(k)}">${esc(n)}</option>`).join('');if(el._h!==h){el.innerHTML=el._h=h;el.value=v;if(el.selectedIndex<0)el.value=''}};
const topics=()=>[...new Set([...TP.map(t=>t.name),...T.map(t=>t.topic)])].filter(Boolean).map(x=>[x,x]);
const box=(id,n)=>pick&&id!==mid?`<label class="pk"><input type="checkbox" data-p="${esc(id)}" ${picks.has(id)?'checked':''}>${esc(n)}</label>`:'';
function draw(){
 opts($('who'),'Mọi cán bộ',[['cap',CAP],...act().map(p=>[p.id,p.name])]);opts($('topic'),'Mọi chuyên đề',topics());
 const B=alive(),n=Object.fromEntries(ORD.map(k=>[k,B.filter(t=>stat(t)===k).length]));
 $('stats').innerHTML=ORD.map(k=>`<button class="${k} ${n[k]?'':'zero'}" data-k="${k}" aria-pressed="${fl===k}"><b>${n[k]}</b>${ST[k]}</button>`).join('');
 for(const [i,k] of [['tJobs','jobs'],['tPpl','ppl'],['tTop','top']])$(i).setAttribute('aria-pressed',tab===k);
 const W={jobs:['Thêm công việc từ danh sách','Chọn nhiều để Xem, Sửa, Xóa'],ppl:['Thêm cán bộ theo danh sách','Xóa cán bộ theo danh sách'],top:['Thêm chuyên đề theo danh sách','Xóa chuyên đề theo danh sách']}[tab];
 $('addL').textContent=W[0];$('delL').textContent=W[1];$('delL').className=tab==='jobs'?'v':'red';const un=T.filter(t=>!t.lead&&!t.done).length;$('add').hidden=$('copy').hidden=tab!=='jobs';$('asg').hidden=tab!=='jobs'||!un;$('asg').textContent=`Phân công cán bộ (${un} việc chưa giao)`;$('acts').hidden=pick;bar();
 $('list').hidden=$('fil').hidden=$('stats').hidden=tab!=='jobs';$('ppl').hidden=tab!=='ppl';$('top').hidden=tab!=='top';
 const a=$('alert'),h=n.late+n.due;a.hidden=!h||tab!=='jobs';a.textContent=h?[n.late&&`${n.late} việc trễ hạn`,n.due&&`${n.due} việc hết hạn hôm nay`].filter(Boolean).join(', ')+'. Cần xử lý ngay.':'';
 $('pf').hidden=$('tf').hidden=pick;
 if(!ready)return;
 if(tab==='ppl'){const A=act(),no=A.filter(p=>!p.uid).length;$('mkA').hidden=!no||pick;$('mkA').textContent=`Tạo tài khoản cho ${no} người chưa có`;$('pl').innerHTML=(un&&!pick?`<div class="pr late"><b class="cap">${CAP}</b><div>${un} việc đang chờ phân công</div><div class="row"><button class="v" data-g="">Phân công</button></div></div>`:'')+`<h2>${A.length} cán bộ</h2>`+A.map(p=>{const w=T.filter(t=>has(t,p.id)&&!t.done),l=w.filter(t=>['late','due'].includes(stat(t))).length,av=w.length?Math.round(w.reduce((s,t)=>s+(+t.pct||0),0)/w.length):0;return`<div class="pr ${l?'late':'doing'} ${picks.has(p.id)?'sel':''}"><div>${box(p.id,p.name)||`<b>${esc(p.name)}</b>`}<small>${esc(p.unit)}${p.role==='admin'?' · Quản lý':''}${p.login?` · ${esc(p.login)}`:' · chưa có tài khoản'}</small></div><div>${w.length?`${w.length} việc đang làm, tiến độ ${av}%${l?`<small><b>${l} việc trễ hoặc đến hạn</b></small>`:''}<div class="bar"><i style="width:${av}%"></i></div>`:'<small>Chưa có việc</small>'}</div><div class="row" ${pick?'hidden':''}>${w.length?`<button class="k" data-m="${esc(p.id)}">Sao chép tin nhắc</button>`:''}<button class="b" data-e="${esc(p.id)}">Sửa</button></div></div>`}).join('');return}
 if(tab==='top'){$('tl').innerHTML=TP.map((t,i)=>`<div class="pr ${picks.has(t.name)?'sel':''}">${box(t.name,t.name)||`<b>${esc(t.name)}</b>`}<select id="tl${i}" data-i="${i}" aria-label="Cán bộ chuyên đề ${esc(t.name)}"><option value="">Chưa chọn cán bộ</option>${act().map(p=>`<option value="${esc(p.id)}" ${p.id===t.lead?'selected':''}>${esc(p.name)}</option>`).join('')}</select><button class="red" data-x="${i}" ${pick?'hidden':''}>Xóa</button></div>`).join('')||'<p>Chưa có chuyên đề nào.</p>';return}
 const v=view();
 if(!T.length){$('list').innerHTML='<div class="empty"><h2>Chưa có công việc nào</h2>'+(isA?'<p>Bấm “Giao việc mới” hoặc “Thêm công việc từ danh sách” để bắt đầu.</p>':'<p>Bạn chưa được giao việc nào.</p>')+'</div>';return}
 if(!v.length){$('list').innerHTML='<div class="empty">Không có công việc nào khớp với lựa chọn này.</div>';return}
 const H=['STT','Nội dung báo cáo','Đơn vị nhận','Cán bộ phụ trách','Chuyên đề','Thời hạn','Tiến độ','Kết quả','Ghi chú',...(pick?[]:['Thao tác'])];
 $('list').innerHTML='<table class="jobs"><thead><tr>'+H.map(h=>`<th>${h}</th>`).join('')+'</tr></thead><tbody>'+v.map((t,i)=>{const s=stat(t),p=Math.max(0,Math.min(100,+t.pct||0)),c=[i+1,box(t.id,t.title)||`<button class="t" data-id="${esc(t.id)}">${esc(t.title)}</button>`,esc(t.unit),`<div>${t.lead?`<b>${esc(nm(t.lead))}</b> (phụ trách chung)`:`<span class="cap">${CAP}</span>`}${(t.team||[]).map(x=>'<br>'+esc(nm(x))).join('')}</div>`,esc(t.topic),`<div><span class="dl">${esc(vn(t.due))}</span><small>${when(t)}</small></div>`,`<div><span class="st">${ST[s]}</span> ${p}%<div class="bar"><i style="width:${p}%"></i></div></div>`,esc(t.result),esc(t.note),...(pick?[]:[`<div class="act"><button data-id="${esc(t.id)}">Xem</button><button data-ed="${esc(t.id)}" class="ed">${isA?'Sửa':'Cập nhật'}</button><button data-del="${esc(t.id)}" class="red">Xóa</button></div>`])];
  return `<tr class="${s} ${picks.has(t.id)?'sel':''}">`+c.map((x,j)=>`<td data-l="${H[j]}" class="${j===1?'nm':j===9?'ac':j>6&&!x?'no':''}">${x}</td>`).join('')+'</tr>'}).join('')+'</tbody></table>';
}
function people(){const q=$('pq').value.trim().toLowerCase();$('pn').textContent=sel.size;$('pick').innerHTML=act().filter(p=>p.id!==$('lead').value&&(!q||p.name.toLowerCase().includes(q))).map(p=>`<label><input type="checkbox" value="${p.id}" ${sel.has(p.id)?'checked':''}>${esc(p.name)}</label>`).join('')}
const F=['title','unit','tp','due','remind','lead','pct','result','note'];
let fo=[];
function open(id,d){cur=id;const t=T.find(x=>x.id===id)||{title:'',unit:'',topic:'',due:day(7),remind:3,lead:'',team:[],pct:0,result:'',note:'',log:[]};
 opts($('tp'),'Chọn chuyên đề',topics());const L=act().map(p=>[p.id,p.name]);if(t.lead&&!L.some(x=>x[0]===t.lead))L.push([t.lead,nm(t.lead)]);opts($('lead'),CAP,L);
 const v=d?.v||[t.title,t.unit,t.topic,t.due,t.remind??3,t.lead,t.pct,t.result,t.note];F.forEach((k,i)=>$(k).value=v[i]);sel=new Set(d?.s||t.team);
 $('dt').textContent=id?(isA?'Chỉnh sửa công việc':t.title):'Giao việc mới';$('units').innerHTML=[...new Set(['Công an Phường An Lạc',...T.map(x=>x.unit)])].filter(Boolean).map(x=>`<option value="${esc(x)}">`).join('');
 $('fin').hidden=!id;$('fin').textContent=t.done?'Mở lại việc':'Đánh dấu hoàn thành';$('err').textContent='';$('pq').value='';$('pv').textContent=$('pct').value;
 people();hprev();fo=[...F.map(k=>$(k).value),[...sel].sort().join()];if(!$('dlg').open)$('dlg').showModal();if(!d)$('dlg').scrollTop=0}
async function write(t){const{id,...b}=t;await col.doc(id).set(b)}
const chg=(o,t)=>{const L=[],q=x=>x||'(trống)';if(o.title!==t.title)L.push('sửa nội dung');for(const[k,n]of[['unit','đơn vị nhận'],['topic','chuyên đề']])if((o[k]||'')!==(t[k]||''))L.push(`đổi ${n} từ ${q(o[k])} sang ${q(t[k])}`);if(o.due!==t.due)L.push(`đổi thời hạn từ ${vn(o.due)} sang ${vn(t.due)}`);if((o.lead||'')!==(t.lead||''))L.push(`đổi phụ trách chung từ ${nm(o.lead)} sang ${nm(t.lead)}`);if([...(o.team||[])].sort().join()!==[...t.team].sort().join())L.push('đổi cán bộ cùng thực hiện');if(o.pct!==t.pct)L.push(`tiến độ ${t.pct}%`);if((o.result||'')!==t.result)L.push('sửa kết quả');if((o.note||'')!==t.note)L.push('sửa ghi chú');const x=L.join('; ')||'cập nhật';return x[0].toUpperCase()+x.slice(1)};
async function save(fin){if(busy)return;const old=T.find(x=>x.id===cur);if(cur&&!old){$('err').textContent='Việc này vừa bị xóa.';return}
 const t=old?JSON.parse(JSON.stringify(old)):{id:'v'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),no:T.length+1,log:[],done:false};
 {t.title=$('title').value.trim();t.unit=$('unit').value.trim();t.topic=$('tp').value.trim();t.due=$('due').value;t.remind=Math.max(0,Math.min(60,Math.round(+$('remind').value)||0));t.lead=$('lead').value;t.team=[...sel].filter(x=>x!==t.lead);if(!t.title||!t.due){$('err').textContent='Cần nhập nội dung và thời hạn.';return}}
 t.pct=+$('pct').value;t.result=$('result').value.trim();t.note=$('note').value.trim();if(old){['title','unit','topic','due','remind','lead','pct','result','note'].forEach((k,i)=>{if($(F[i]).value===fo[i]&&old[k]!==undefined)t[k]=old[k]});if([...sel].sort().join()===fo[F.length])t.team=(old.team||[]).filter(x=>x!==t.lead)}if(fin){t.done=!t.done;t.pct=t.done?100:Math.min(t.pct,95)}else t.done=t.pct===100;
 t.log=[...(t.log||[]),{at:Date.now(),text:old?(t.done&&!old.done?'Hoàn thành':old.done&&!t.done?'Mở lại việc':chg(old,t)):'Giao việc'}].slice(-30);
 busy=true;$('save').disabled=true;try{await write(t);$('dlg').close();say('Đã lưu')}catch(e){$('err').textContent=e.code==='permission-denied'?'Bạn chỉ có quyền xem trang này.':'Chưa lưu được. Nội dung vẫn còn đây, hãy thử lại.'}busy=false;$('save').disabled=false}
function beep(){if(!ac)return;[0,.28,.56].forEach((s,i)=>{const o=ac.createOscillator(),g=ac.createGain(),a=ac.currentTime+s;o.frequency.value=i===2?1175:880;g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(.35,a+.02);g.gain.exponentialRampToValueAtTime(.0001,a+.24);o.connect(g).connect(ac.destination);o.start(a);o.stop(a+.25)});last=Date.now()}
let known=null;function tick(){if(!ready)return;const u=T.filter(t=>['late','due','soon'].includes(stat(t))),k=new Set(u.map(t=>t.id+stat(t))),fresh=known&&[...k].some(x=>!known.has(x)),hot=u.some(t=>stat(t)!=='soon');known=k;if(ac&&(fresh||(hot&&Date.now()-last>18e5)))beep()}
$('who').onchange=draw;
$('snd').onclick=async()=>{if(ac){ac.close();ac=null}else try{ac=new(window.AudioContext||webkitAudioContext)();await ac.resume();beep()}catch{ac=null;say('Máy này không phát được chuông')}$('snd').setAttribute('aria-pressed',!!ac);$('snd').textContent=ac?'Tắt chuông':'Bật chuông'};
$('stats').onclick=e=>{const b=e.target.closest('button');if(b){fl=fl===b.dataset.k?'':b.dataset.k;tab='jobs';draw()}};
$('tJobs').onclick=()=>{tab='jobs';endPick()};$('tPpl').onclick=()=>{tab='ppl';endPick()};$('tTop').onclick=()=>{tab='top';endPick()};$('q').oninput=draw;$('topic').onchange=draw;$('add').onclick=()=>open(null);
$('list').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.ed)open(b.dataset.ed);else if(b.dataset.del)del1(b);else if(b.dataset.id)look(b.dataset.id)};
// ---- Cán bộ và chuyên đề
const keep=async(k,list)=>{const o=k==='people'?P:TP;if(k==='people'){P=list;idx()}else TP=list;draw();try{if(cfg)await cfg.doc(k).set({list});return true}catch{if(k==='people'){P=o;idx()}else TP=o;draw();say('Chưa lưu được, hãy thử lại.');return false}};
const nid=()=>'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const addP=async rows=>{if(!ready)return;const seen=new Set(P.filter(p=>!p.off).map(p=>(p.name+'|'+p.unit).toLowerCase())),n=[];for(const [name,unit='']of rows){const k=(name+'|'+unit).toLowerCase();if(!name||seen.has(k))continue;seen.add(k);n.push({id:nid(),name:name.slice(0,80),unit:unit.slice(0,60)})}
 if(!n.length){say('Không có người mới, tên đã có trong danh sách');return false}const ok=await keep('people',[...P,...n]);if(ok){say(`Đã thêm ${n.length} cán bộ, đang tạo tài khoản`);await logins(n.map(p=>p.id))}return ok};
$('pf').onsubmit=async e=>{e.preventDefault();if(await addP([[$('pn1').value.trim(),$('pu1').value.trim()]]))$('pf').reset()};
// ---- Xem, xóa từng việc
let vo=null;
function look(id){const t=T.find(x=>x.id===id);if(!t)return;vo=id;const k=stat(t),p=Math.max(0,Math.min(100,+t.pct||0));$('vt').textContent=t.title;
 $('vb').innerHTML=[['Trạng thái',`<span class="${k}"><span class="st">${ST[k]}</span> ${p}%<span class="bar" style="display:block"><i style="width:${p}%"></i></span></span>`],['Thời hạn',`${esc(vn(t.due))}, ${when(t).toLowerCase()}`],['Phụ trách chung',esc(nm(t.lead))],['Cùng thực hiện',(t.team||[]).map(x=>esc(nm(x))).join('<br>')],['Đơn vị nhận',esc(t.unit)],['Chuyên đề',esc(t.topic)],['Kết quả',esc(t.result)],['Ghi chú',esc(t.note)]].map(([a,b])=>`<dt>${a}</dt><dd>${b||'Chưa có'}</dd>`).join('');
 $('log').innerHTML=(t.log||[]).slice().reverse().map(l=>`<li>${esc(new Date(l.at).toLocaleString('vi-VN'))}: ${l.by?esc(nm(l.by))+', ':''}${esc(l.text)}</li>`).join('');
 $('vF').textContent=t.done?'Mở lại việc':'Đánh dấu hoàn thành';if(!$('vd').open)$('vd').showModal()}
$('vL').onclick=()=>{const t=T.find(x=>x.id===vo);if(!t)return;const u=URL.createObjectURL(new Blob([ics(t)],{type:'text/calendar'})),a=document.createElement('a');a.href=u;a.download='nhac-viec.ics';a.click();setTimeout(()=>URL.revokeObjectURL(u),6e4);say('Mở tệp vừa tải để thêm vào lịch')};
$('vC').onclick=()=>$('vd').close();$('vE').onclick=()=>{$('vd').close();open(vo)};
$('vF').onclick=async()=>{const o=T.find(x=>x.id===vo);if(busy||!o)return;const t=JSON.parse(JSON.stringify(o));t.done=!t.done;t.pct=t.done?100:Math.min(+t.pct||0,95);t.log=[...(t.log||[]),{at:Date.now(),text:t.done?'Hoàn thành':'Mở lại việc'}].slice(-30);busy=true;try{await write(t);$('vd').close();say(t.done?'Đã hoàn thành':'Đã mở lại việc')}catch{say('Chưa lưu được, hãy thử lại.')}finally{busy=false}};
async function del1(b){if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Xóa thật?';setTimeout(()=>{if(b.isConnected){delete b.dataset.ok;b.textContent='Xóa'}},5000);return}
 const t=T.find(x=>x.id===b.dataset.del);if(!t||busy)return;const o=JSON.parse(JSON.stringify(t));busy=true;try{if(col)await col.doc(o.id).delete();else{T=T.filter(x=>x.id!==o.id);draw()}say('Đã xóa công việc',async()=>{try{await write(o);say('Đã khôi phục')}catch{say('Chưa khôi phục được')}})}catch{say('Chưa xóa được, hãy thử lại.')}finally{busy=false}}
function hprev(){const t={due:$('due').value,remind:Math.max(0,Math.round(+$('remind').value)||0)};if(!t.due){$('hp').textContent='';return}const k=stat(t);$('hp').innerHTML=`<span class="${k}"><span class="st">${ST[k]}</span></span> ${when(t)}`}
$('due').oninput=$('remind').oninput=hprev;
$('hq').onclick=e=>{const n=+e.target.dataset?.n;if(!n)return;const a=($('due').value||iso(new Date())).split('-').map(Number);$('due').value=iso(new Date(a[0],a[1]-1,a[2]+n));hprev()};
// ---- Chọn nhiều để xóa
const shown=()=>tab==='jobs'?view().map(t=>t.id):tab==='ppl'?act().filter(p=>p.id!==mid).map(p=>p.id):TP.map(t=>t.name);
function bar(){$('bar').hidden=!pick;if(!pick)return;const all=new Set(tab==='jobs'?T.map(t=>t.id):shown());for(const x of picks)if(!all.has(x))picks.delete(x);const v=shown();$('all').checked=v.length>0&&v.every(x=>picks.has(x));$('cnt').textContent=`Đã chọn ${picks.size}`;const A=pick==='asg',M=pick==='many';for(const i of ['barV','barE']){$(i).hidden=!M;$(i).disabled=!picks.size}$('barW').hidden=!A;$('barX').classList.toggle('red',!A);$('barX').disabled=!picks.size||A&&!$('barW').value;if(A)opts($('barW'),'Chọn cán bộ phụ trách',act().map(p=>[p.id,p.name]));$('barX').textContent=A?`Giao ${picks.size} việc`:bar.ask?`Xóa thật ${picks.size} mục`:M?'Xóa':'Xóa mục đã chọn';$('barM').textContent=bar.ask||''}
function endPick(){pick=false;picks.clear();bar.ask='';draw()}
$('delL').onclick=()=>{if(!ready)return;pick=tab==='jobs'?'many':true;picks.clear();bar.ask='';draw()};$('barC').onclick=endPick;
const startAsg=id=>{if(!ready)return;pick='asg';picks.clear();if(id)picks.add(id);bar.ask='';tab='jobs';fl='';$('q').value='';$('topic').value='';$('who').value='cap';$('barW').value='';draw();$('bar').scrollIntoView({block:'nearest'})};
$('asg').onclick=()=>startAsg();$('barW').onchange=bar;
async function assign(){const to=$('barW').value,old=T.filter(t=>picks.has(t.id)).map(t=>JSON.parse(JSON.stringify(t))),ok=[];for(const o of old)try{const t=JSON.parse(JSON.stringify(o));t.lead=to;t.team=(t.team||[]).filter(x=>x!==to);t.log=[...(t.log||[]),{at:Date.now(),text:'Phân công '+nm(to)}].slice(-30);await write(t);ok.push(o)}catch{}
 $('who').value='';endPick();say(`Đã giao ${ok.length}/${old.length} việc cho ${nm(to)}`,ok.length?async()=>{for(const o of ok)try{const t=T.find(x=>x.id===o.id);if(t)await write({...JSON.parse(JSON.stringify(t)),lead:o.lead,team:o.team||[]})}catch{}say('Đã hoàn tác')}:null)}
$('all').onchange=e=>{bar.ask='';for(const x of shown())e.target.checked?picks.add(x):picks.delete(x);draw()};
for(const k of ['list','pl','tl'])$(k).addEventListener('change',e=>{const id=e.target.dataset.p;if(id===undefined)return;e.stopImmediatePropagation();e.target.checked?picks.add(id):picks.delete(id);bar.ask='';e.target.closest('tr,.pr').classList.toggle('sel',e.target.checked);bar()});
$('barX').onclick=async()=>{if(busy||!picks.size)return;if(pick==='asg'){busy=true;try{await assign()}finally{busy=false}return}const ids=[...picks],n=ids.length;
 if(!bar.ask){const w=tab==='ppl'?T.filter(t=>!t.done&&ids.some(p=>has(t,p))).length:0;bar.ask=tab==='jobs'?`Sẽ xóa ${n} công việc. Bấm lần nữa để xóa.`:tab==='ppl'?`Sẽ xóa ${n} cán bộ.${w?` Còn ${w} việc chưa xong đang giao cho họ.`:''} Bấm lần nữa để xóa.`:`Sẽ xóa ${n} chuyên đề. Việc cũ vẫn giữ tên chuyên đề. Bấm lần nữa để xóa.`;bar();return}
 busy=true;try{
 if(tab==='jobs'){const old=T.filter(t=>picks.has(t.id)).map(t=>JSON.parse(JSON.stringify(t))),gone=[];for(const t of old)try{if(col)await col.doc(t.id).delete();else T=T.filter(x=>x.id!==t.id);gone.push(t)}catch{}
  endPick();say(gone.length===n?`Đã xóa ${n} công việc`:`Đã xóa ${gone.length}/${n} công việc, phần còn lại chưa xóa được`,gone.length?async()=>{let k=0;for(const t of gone)try{await write(t);k++}catch{}say(`Đã khôi phục ${k}/${gone.length} công việc`)}:null)}
 else if(tab==='ppl'){const S=new Set(ids),tp=TP;if(await keep('people',P.map(p=>S.has(p.id)?{...p,off:true}:p))){if(TP.some(t=>S.has(t.lead)))await keep('topics',TP.map(t=>S.has(t.lead)?{...t,lead:''}:t));endPick();say(`Đã xóa ${n} cán bộ`,async()=>{if(await keep('people',P.map(p=>S.has(p.id)?{...p,off:false}:p))){const m=Object.fromEntries(tp.map(t=>[t.name,t.lead]));await keep('topics',TP.map(t=>S.has(m[t.name])&&!t.lead?{...t,lead:m[t.name]}:t));say('Đã khôi phục')}})}}
 else{const S=new Set(ids),old=TP.filter(t=>S.has(t.name));if(await keep('topics',TP.filter(t=>!S.has(t.name)))){endPick();say(`Đã xóa ${n} chuyên đề`,async()=>{if(await keep('topics',[...TP,...old.filter(o=>!TP.some(t=>t.name===o.name))]))say('Đã khôi phục')})}}
 }finally{busy=false}};
// ---- Xem, sửa nhiều việc
const chosen=()=>T.filter(t=>picks.has(t.id)).sort((a,b)=>(!!a.done-!!b.done)||String(a.due).localeCompare(String(b.due)));
$('barV').onclick=()=>{const L=chosen();$('mt').textContent=`Xem ${L.length} công việc`;$('ml').innerHTML=L.map(t=>{const k=stat(t);return`<div class="vl ${k}"><h3>${esc(t.title)}</h3><p><span class="st">${ST[k]}</span> ${+t.pct||0}%, hạn ${esc(vn(t.due))} (${when(t).toLowerCase()})</p>`+[['Phụ trách chung',nm(t.lead)],['Cùng thực hiện',(t.team||[]).map(nm).join(', ')],['Đơn vị nhận',t.unit],['Chuyên đề',t.topic],['Kết quả',t.result],['Ghi chú',t.note]].filter(x=>x[1]).map(([a,b])=>`<p><b>${a}:</b> ${esc(b)}</p>`).join('')+'</div>'}).join('');$('md').showModal();$('md').scrollTop=0};
$('mc').onclick=()=>$('md').close();
const SF=['sL','sT','sU','sP','sD','sN','sR','sC','sK','sG'];$('sC').innerHTML+=Array.from({length:21},(_,i)=>`<option value="${i*5}">${i*5}%${i===20?' (hoàn thành)':''}</option>`).join('');
function openS(v){const A=act().map(p=>[p.id,p.name]);opts($('sL'),'Giữ nguyên',[['cap',CAP],...A]);opts($('sT'),'Không thêm',A);opts($('sP'),'Giữ nguyên',topics());$('units').innerHTML=[...new Set(['Công an Phường An Lạc',...T.map(x=>x.unit)])].filter(Boolean).map(x=>`<option value="${esc(x)}">`).join('');
 SF.forEach((k,i)=>$(k).value=v?.[i]||'');$('se').textContent='';$('st').textContent=`Sửa ${picks.size} công việc`;$('ss').textContent=`Lưu cho ${picks.size} việc`;$('sd').showModal();$('sd').scrollTop=0}
$('barE').onclick=()=>openS();$('sc').onclick=()=>$('sd').close();$('sD').oninput=()=>{if($('sD').value)$('sN').value=''};$('sN').oninput=()=>{if($('sN').value)$('sD').value=''};
$('sf').onsubmit=async e=>{e.preventDefault();if(busy)return;const g=k=>$(k).value.trim();if(!SF.some(g)){$('se').textContent='Bạn chưa điền ô nào để đổi.';return}
 const old=[],fail=[];let same=0;busy=true;$('ss').disabled=true;try{for(const o of chosen().map(t=>JSON.parse(JSON.stringify(t)))){const t={...o,team:[...(o.team||[])]};
  if(g('sL'))t.lead=g('sL')==='cap'?'':g('sL');if(g('sT')&&!t.team.includes(g('sT')))t.team.push(g('sT'));t.team=t.team.filter(x=>x!==t.lead);if(g('sU'))t.unit=g('sU');if(g('sP'))t.topic=g('sP');
  if(g('sD'))t.due=g('sD');else if(g('sN')){const a=o.due.split('-').map(Number);t.due=iso(new Date(a[0],a[1]-1,a[2]+Math.round(+g('sN'))))}if(g('sR'))t.remind=Math.max(0,Math.min(60,Math.round(+g('sR'))));if(g('sC')){t.pct=+g('sC');t.done=t.pct===100}if(g('sK'))t.result=g('sK');if(g('sG'))t.note=g('sG');
  if(JSON.stringify(t)===JSON.stringify({...o,team:o.team||[]})){same++;continue}t.log=[...(o.log||[]),{at:Date.now(),text:chg(o,{...t,result:t.result||'',note:t.note||''})}].slice(-30);
  try{await write(t);old.push(o)}catch{fail.push(o.id)}$('ss').textContent=`Đang lưu ${old.length}`}
 }finally{busy=false;$('ss').disabled=false}
 const undo=old.length?async()=>{let k=0;for(const o of old)try{if(T.some(x=>x.id===o.id)){await write(o);k++}}catch{}say(`Đã hoàn tác ${k} việc`)}:null;
 if(fail.length){picks=new Set(fail);bar();$('st').textContent=`Sửa ${fail.length} công việc`;$('ss').textContent=`Lưu cho ${fail.length} việc`;$('se').textContent=`${fail.length} việc chưa lưu được. Bấm lưu để thử lại.`;if(old.length)say(`Đã sửa ${old.length} việc`,undo);return}
 $('sd').close();endPick();say(old.length?`Đã sửa ${old.length} việc${same?`, ${same} việc không có gì thay đổi`:''}`:'Không có gì thay đổi',undo)};
// ---- Giao việc, thêm theo danh sách
const cells=x=>{const R=[];let r=[],c='',q=false;x=x.replace(/\r\n?/g,'\n');for(let i=0;i<x.length;i++){const h=x[i];if(q){if(h==='"'){if(x[i+1]==='"'){c+='"';i++}else q=false}else c+=h}else if(h==='"'&&!c&&x.indexOf('"',i+1)>0&&/["\t\n]|$/.test(x[i+1]||''))q=true;else if(h==='\t'){r.push(c.trim());c=''}else if(h==='\n'){r.push(c.trim());R.push(r);r=[];c=''}else c+=h}r.push(c.trim());R.push(r);return R.filter(r=>r.some(Boolean))};
const date=x=>{x=String(x||'').trim();let m=x.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}|\d{2})$/),y,mo,d;if(m)[d,mo,y]=[+m[1],+m[2],+m[3]<100?2000+ +m[3]:+m[3]];else if(m=x.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))[y,mo,d]=[+m[1],+m[2],+m[3]];else return null;const o=new Date(y,mo-1,d);return o.getMonth()===mo-1&&o.getDate()===d?iso(o):null};
const HD=[['title',/nội dung|công việc/],['unit',/đơn vị/],['who',/cán bộ|phụ trách/],['topic',/chuyên đề/],['due',/thời hạn|hạn hoàn thành/],['state',/trạng thái/],['pct',/tiến độ/],['result',/kết quả/],['note',/ghi chú/]];
function parse(){let R=cells($('bulk').value),map=null;
 if(R.length){const h=R[0].map(x=>x.toLowerCase());if(h.length>1&&h.filter(x=>HD.some(([,r])=>r.test(x))).length>1){map={};h.forEach((x,i)=>{const f=HD.find(([k,r])=>r.test(x)&&!(k in map));if(f)map[f[0]]=i});R=R.slice(1)}}
 return R.map(r=>{let m=map;if(!m||m.title===undefined){if(r.length>1&&/^\d+\.?$/.test(r[0]))r=r.slice(1);m={title:0,unit:1,who:2,topic:3,due:4,...(r.length>=8?{pct:5,result:6,note:7}:{note:5})}}
  const g=k=>m[k]===undefined?'':r[m[k]]||'',bad=[],add=[],o={title:g('title').replace(/\s+/g,' ').slice(0,300),unit:(g('unit')||$('bU').value.trim()).slice(0,120),topic:(g('topic').replace(/^\d+\.\s*/,'')||$('bT').value).slice(0,80),result:g('result').slice(0,1000),note:g('note').slice(0,1000)};
  const tp=[...TP.map(t=>t.name)].find(x=>x.toLowerCase()===o.topic.toLowerCase());if(tp)o.topic=tp;
  if(!o.title)bad.push('thiếu nội dung');const dt=g('due');o.due=dt?date(dt):$('bD').value;if(!o.due)bad.push(dt?`ngày “${dt}” chưa đúng`:'thiếu thời hạn');
  const w=g('who').replace(/\)(?=\s*[^\s;,\n])/g,');').split(/[;,\n]+/).map(x=>x.trim()).filter(Boolean),ids=[];let lead='';
  for(const x of w){const ch=/phụ trách chung/i.test(x),n=/chưa phân cán bộ/i.test(x)?'':x.replace(/\(.*?\)/g,'').replace(/\s+/g,' ').trim();if(!n)continue;const f=act().filter(p=>p.name.normalize('NFC').toLowerCase()===n.normalize('NFC').toLowerCase());let id;if(f.length>1){bad.push(`có ${f.length} người tên ${n}`);continue}if(f.length)id=f[0].id;else if($('bN').checked){id='+'+n;add.push(n)}else{bad.push(`chưa có cán bộ ${n}`);continue}if(!ids.includes(id))ids.push(id);if(ch&&!lead)lead=id}
  if(!w.length){lead=$('bL').value;if(lead==='tp')lead=TP.find(t=>t.name===o.topic)?.lead||'';if(lead&&!act().some(p=>p.id===lead))lead=''}else lead=lead||ids[0]||'';
  const pc=parseFloat(g('pct'));o.pct=pc>=0&&pc<=100?Math.round(pc):0;o.done=o.pct===100;return{...o,lead,team:ids.filter(x=>x!==lead),bad,add}})}
const lines=()=>cells($('bulk').value).map(r=>r.length>1?r:r[0].split(/[,;]/).map(x=>x.trim())).map(r=>r.length>1&&/^\d+\.?$/.test(r[0])?r.slice(1):r).filter(r=>r[0]&&!/^(họ tên|họ và tên|chuyên đề|tên chuyên đề)$/i.test(r[0]));
let kind='jobs';
function prev(){$('be').textContent='';if(kind!=='jobs'){const n=lines().length;$('bs').textContent=n?`Thêm ${n} ${kind==='ppl'?'cán bộ':'chuyên đề'}`:'Thêm';$('bs').disabled=!n;$('bp').innerHTML='';return}
 const R=parse(),ok=R.filter(r=>!r.bad.length).length;$('bs').disabled=!ok;$('bs').textContent=ok?`Thêm ${ok} việc`:'Thêm việc';const nn=x=>x&&x[0]==='+'?x.slice(1)+' (mới)':nm(x);
 $('bp').innerHTML=R.length?`<p><b>${ok} việc thêm được${R.length>ok?`, ${R.length-ok} dòng cần sửa`:''}</b></p><ol>`+R.map(r=>`<li class="${r.bad.length?'bad':''}">${esc(r.title||'(trống)')}: ${esc(r.bad.length?r.bad.join('; '):[r.lead,...r.team].map(nn).join(', ')+', hạn '+vn(r.due))}</li>`).join('')+'</ol>':''}
function openB(k,d){kind=k;const J=k==='jobs';$('bt').textContent=J?'Thêm công việc từ danh sách':k==='ppl'?'Thêm cán bộ theo danh sách':'Thêm chuyên đề theo danh sách';$('bh').textContent=J?'Mỗi dòng một việc. Có thể chỉ ghi nội dung, hoặc dán từ Excel các cột: nội dung, đơn vị nhận, cán bộ, chuyên đề, thời hạn, ghi chú. Nhiều cán bộ thì cách nhau bằng dấu chấm phẩy, người đầu tiên là phụ trách chung. Việc chưa ghi cán bộ sẽ để ở “'+CAP+'” để phân công sau.':k==='ppl'?'Mỗi dòng một người: họ tên, đội. Có thể dán hai cột từ Excel.':'Mỗi dòng một chuyên đề.';
 $('bl').textContent='Danh sách';$('bulk').placeholder=J?'Báo cáo tuần\nCông văn trả lời đơn vị A':k==='ppl'?'Nguyễn Văn Mẫu, Đội 1':'Tên chuyên đề';$('bo').hidden=!J;opts($('bL'),CAP,[['tp','Cán bộ của chuyên đề (nếu đã chọn)'],...act().map(p=>[p.id,p.name])]);opts($('bT'),'Chọn chuyên đề',topics());
 $('bulk').value=d?.t||'';$('bD').value=d?.d||day(7);$('bL').value=d?.l||'';$('bT').value=d?.p||'';$('bU').value=d?.u||'';$('bN').checked=!!d?.n;prev();if(!$('bd').open)$('bd').showModal()}
$('addL').onclick=()=>{if(ready)openB(tab)};$('bc').onclick=()=>$('bd').close();for(const k of ['bulk','bD','bL','bT','bU','bN'])$(k).addEventListener('input',prev);
$('bf').onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;$('bs').disabled=true;try{
 if(kind==='ppl'){if(await addP(lines().map(r=>[r[0],r[1]||''])))$('bd').close()}
 else if(kind==='top'){const seen=new Set(TP.map(t=>t.name.toLowerCase())),n=[];for(const[x]of lines()){const k=x.toLowerCase();if(!seen.has(k)){seen.add(k);n.push({name:x.slice(0,80),lead:''})}}if(!n.length)$('be').textContent='Các chuyên đề này đã có.';else if(await keep('topics',[...TP,...n])){$('bd').close();say(`Đã thêm ${n.length} chuyên đề`)}}
 else{const R=parse(),G=R.filter(r=>!r.bad.length),nw=[...new Map(G.flatMap(r=>r.add).map(n=>[n.toLowerCase(),n])).values()],id={};
  if(nw.length){const a=nw.map(n=>({id:nid(),name:n.slice(0,80),unit:''}));if(!await keep('people',[...P,...a]))return;a.forEach((p,i)=>id['+'+nw[i].toLowerCase()]=p.id)}
  const f=x=>x&&x[0]==='+'?id[x.toLowerCase()]:x,made=[];let no=T.length;for(const{bad,add,...r}of G){const t={...r,id:'v'+nid(),no:++no,remind:3,lead:f(r.lead),team:r.team.map(f),log:[{at:Date.now(),text:'Giao việc'}]};try{await write(t);made.push(t.id)}catch{break}$('bs').textContent=`Đang thêm ${made.length}/${G.length}`}
  const err=G.length-made.length,badN=R.length-G.length;const undo=made.length?async()=>{for(const i of made)try{if(col)await col.doc(i).delete();else{T=T.filter(t=>t.id!==i);draw()}}catch{}say('Đã hủy lần thêm vừa rồi')}:null;
  if(!err&&!badN)$('bd').close();else{const raw=cells($('bulk').value),hd=raw.length-R.length,left=raw.filter((_,i)=>{if(i<hd)return true;const r=R[i-hd];return r.bad.length||G.indexOf(r)>=made.length});const Q=x=>/[\t\n"]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x;$('bulk').value=left.map(r=>r.map(Q).join('\t')).join('\n');prev();$('be').textContent=err?`${err} việc chưa lưu được, vẫn còn trong danh sách. Hãy thử lại.`:`Còn ${badN} dòng cần sửa ở trên.`}
  if(made.length)say(`Đã thêm ${made.length} việc`,undo)}
 }finally{busy=false;$('bs').disabled=false;if($('bd').open&&!$('be').textContent)prev()}};
let pe=null;
$('pl').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if('g'in b.dataset){startAsg();return}if(b.dataset.m){const id=b.dataset.m,w=T.filter(t=>has(t,id)&&!t.done).sort((a,b)=>a.due.localeCompare(b.due));try{await navigator.clipboard.writeText(`Nhắc việc gửi ${nm(id)}:\n`+w.map((t,i)=>`${i+1}. ${t.title}, hạn ${vn(t.due)} (${when(t).toLowerCase()}), tiến độ ${t.pct}%`).join('\n')+'\nĐề nghị báo lại tiến độ.');say('Đã sao chép. Dán vào Zalo hoặc tin nhắn để gửi.')}catch{say('Trình duyệt không cho sao chép')}return}
 pe=P.find(p=>p.id===b.dataset.e);$('eN').value=pe.name;$('eU').value=pe.unit;$('pm').textContent='';$('px').textContent='Xóa cán bộ';$('px').hidden=$('eP').hidden=$('eR').disabled=pe.id===mid;$('eR').value=pe.role||'member';$('eI').textContent=pe.login?`Tên đăng nhập: ${pe.login}`:'Chưa có tài khoản đăng nhập.';$('eP').textContent=pe.uid?'Cấp lại mật khẩu':'Tạo tài khoản đăng nhập';$('pd').showModal()};
$('pc').onclick=()=>$('pd').close();
$('ef').onsubmit=async e=>{e.preventDefault();const name=$('eN').value.trim();if(name&&await keep('people',P.map(p=>p.id===pe.id?{...p,name,unit:$('eU').value.trim(),role:$('eR').value}:p))){$('pd').close();say('Đã lưu')}};
$('px').onclick=async()=>{if($('px').textContent==='Xóa cán bộ'){const n=T.filter(t=>has(t,pe.id)&&!t.done).length;$('pm').textContent=n?`Người này còn ${n} việc chưa xong. Nên giao lại cho người khác trước.`:'';$('px').textContent='Bấm lần nữa để xóa';return}
 if(await keep('people',P.map(p=>p.id===pe.id?{...p,off:true}:p))){if(TP.some(t=>t.lead===pe.id))await keep('topics',TP.map(t=>t.lead===pe.id?{...t,lead:''}:t));$('pd').close();say('Đã xóa khỏi danh sách')}};
$('tf').onsubmit=async e=>{e.preventDefault();const name=$('tn').value.trim();if(!name||!ready)return;if(TP.some(t=>t.name.toLowerCase()===name.toLowerCase())){say('Chuyên đề này đã có');return}if(await keep('topics',[...TP,{name,lead:''}])){$('tn').value='';say('Đã thêm chuyên đề')}};
$('tl').onchange=e=>keep('topics',TP.map((t,k)=>k===+e.target.dataset.i?{...t,lead:e.target.value}:t));
$('tl').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.textContent==='Xóa'){b.textContent='Xóa thật?';return}keep('topics',TP.filter((_,k)=>k!==+b.dataset.x))};
$('tp').onchange=()=>{const t=TP.find(x=>x.name===$('tp').value);if(!cur&&t?.lead&&act().some(p=>p.id===t.lead)){$('lead').value=t.lead;people()}};
$('copy').onclick=async()=>{const c=x=>{x=String(x??'').replace(/[\t\r\n]+/g,' ');return/^[=+\-@]/.test(x)?"'"+x:x},r=[['STT','Nội dung báo cáo','Đơn vị nhận','Cán bộ phụ trách','Chuyên đề','Thời hạn','Trạng thái','Tiến độ %','Kết quả','Ghi chú'],...view().map((t,i)=>[i+1,t.title,t.unit,names(t).join('; '),t.topic,vn(t.due),ST[stat(t)],t.pct,t.result,t.note])];try{await navigator.clipboard.writeText(r.map(x=>x.map(c).join('\t')).join('\n'));say('Đã sao chép. Mở Excel và bấm Ctrl+V.')}catch{say('Trình duyệt không cho sao chép')}};
$('pct').oninput=()=>$('pv').textContent=$('pct').value;$('pq').oninput=people;$('lead').onchange=people;$('pick').onchange=e=>{e.target.checked?sel.add(e.target.value):sel.delete(e.target.value);$('pn').textContent=sel.size};
$('f').onsubmit=e=>{e.preventDefault();save()};$('f').onkeydown=e=>{if(e.key==='Enter'&&e.target.type==='search')e.preventDefault()};$('fin').onclick=()=>save(true);$('cls').onclick=()=>$('dlg').close();
let today=iso(new Date());setInterval(()=>{const d=iso(new Date());if(d!==today){today=d;draw()}tick()},3e4);
// Tệp lịch: điện thoại tự báo lúc 8:00 vào ngày bắt đầu nhắc và ngày hết hạn
function ics(t){const e=s=>String(s).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/([,;])/g,'\\$1'),d=String(t.due).replace(/-/g,''),r=Math.max(0,Math.round(t.remind??3)),al=n=>['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Nhắc việc',`TRIGGER:${n?`-P${n}D`:'PT0S'}`,'END:VALARM'];
 return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Nhac viec//VI','BEGIN:VEVENT',`UID:${t.id}@nhac-viec`,`DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g,'')}`,`DTSTART:${d}T080000`,`DTEND:${d}T083000`,`SUMMARY:${e('Hết hạn: '+t.title)}`,...(r?al(r):[]),...al(0),'END:VEVENT','END:VCALENDAR',''].join('\r\n')}
if(top!==self){document.body.textContent='';throw new Error('không cho nhúng trang')}
// ==== Kết nối Firebase: đăng nhập, phân quyền, lưu dữ liệu ====
const DOM='nhacviec.example';// đuôi nội bộ cho tên đăng nhập, không phải email thật
const local=['localhost','127.0.0.1'].includes(location.hostname);
let conf=null;for(const u of ['cau-hinh.json'])if(!conf?.apiKey)try{const r=await fetch(u,{cache:'no-cache'});if(r.ok)conf=await r.json()}catch{}
if(local)conf={projectId:'demo-nhacviec',...conf,apiKey:'demo'};
if(!conf?.apiKey){$('wait').textContent='Trang chưa được cài xong. Người quản lý hãy chạy bộ cài ở thư mục 1, rồi tải lại toàn bộ thư mục 2 lên GitHub.';throw new Error('no config')}
const app=fb.initializeApp(conf),auth=fb.getAuth(app),db=fb.getFirestore(app);
if(local){fb.connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});fb.connectFirestoreEmulator(db,'127.0.0.1',8080)}
const show=i=>{for(const k of ['wait','login','newpw','app'])$(k).hidden=k!==i;$('ubar').hidden=i==='login'||i==='wait'&&!auth.currentUser};
const wait=m=>{$('wait').textContent=m;show('wait')};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

// Lưu công việc: chỉ ghi phần đã đổi, để không đè cập nhật của người khác
const MEM=['pct','done','result','note'];
col={doc:id=>({async set(b){const o=T.find(t=>t.id===id),r=fb.doc(db,'tasks',id),n={...b,people:[...new Set([b.lead,...(b.team||[])].filter(Boolean))]},sig=(l=>x=>({by:mid,...x}))();
  if(!o){await fb.setDoc(r,{...n,log:(n.log||[]).map(sig)});return}
  const d={};for(const k in n)if(k!=='log'&&!same(n[k],o[k])&&(isA||MEM.includes(k)))d[k]=n[k];
  const had=new Set((o.log||[]).map(x=>JSON.stringify(x))),add=(n.log||[]).filter(x=>!had.has(JSON.stringify(x))).map(sig);
  if(add.length)d.log=fb.arrayUnion(...add);else if(isA&&!same(n.log,o.log))d.log=n.log;
  if(Object.keys(d).length)await fb.updateDoc(r,d)},
 delete:()=>fb.deleteDoc(fb.doc(db,'tasks',id))})};
let M={};
cfg={doc:k=>({async set({list}){
  if(k==='topics'){await fb.setDoc(fb.doc(db,'settings','topics'),{list});return}
  const w=fb.writeBatch(db);for(const p of list){const m=M[p.id],n={name:p.name,unit:p.unit||'',role:p.role||'member',active:!p.off};if(!m)w.set(fb.doc(db,'members',p.id),{...n,login:'',uid:''});else if(p.id!==mid||n.active){const d={};for(const f in n)if(n[f]!==m[f])d[f]=n[f];if(Object.keys(d).length)w.update(fb.doc(db,'members',p.id),d)}}
  await w.commit()}})};

// Tạo tài khoản, cấp lại mật khẩu
let made=[];
const plain=n=>n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,30)||'canbo';
const pass=()=>{const a='abcdefghjkmnpqrstuvwxyz23456789';return Array.from(crypto.getRandomValues(new Uint32Array(8)),x=>a[x%a.length]).join('')};
async function logins(ids){if(!ids.length)return;const a2=fb.initializeApp(conf,'tao'+Date.now()),au=fb.initializeAuth(a2,{persistence:fb.inMemoryPersistence});if(local)fb.connectAuthEmulator(au,'http://127.0.0.1:9099',{disableWarnings:true});
 $('mkA').disabled=true;let bad=0,why='';for(const [i,id] of ids.entries()){const p=P.find(x=>x.id===id);if(!p)continue;$('msg').hidden=false;say(`Đang tạo tài khoản ${i+1}/${ids.length}`);
  const pw=pass(),b=plain(p.name);let c=null,login='';try{for(let n=1;n<60&&!c;n++){login=b+(n>1?n:'');try{c=await fb.createUserWithEmailAndPassword(au,login+'@'+DOM,pw)}catch(e){if(e.code!=='auth/email-already-in-use')throw e}}if(!c)throw new Error('hết tên');
   const w=fb.writeBatch(db);if(p.uid)w.delete(fb.doc(db,'accounts',p.uid));w.set(fb.doc(db,'accounts',c.user.uid),{m:id,mustChange:true});w.update(fb.doc(db,'members',id),{login,uid:c.user.uid});await w.commit();made=made.filter(m=>m.id!==id).concat({id,name:p.name,login,pw})}
  catch(e){console.error(e);bad++;why=e.code==='auth/too-many-requests'?' Firebase đang giới hạn, hãy thử lại sau một giờ.':'';if(c)try{await fb.deleteUser(c.user)}catch{}if(why)break}}
 await fb.deleteApp(a2);$('mkA').disabled=false;showMade();say(bad?`Có người chưa tạo được tài khoản.${why}`:'Đã tạo tài khoản')}
const tin=m=>`Mời ${m.name} dùng trang Quản lý nhắc việc.\nĐịa chỉ: ${new URL('.',location.href).href}\nTên đăng nhập: ${m.login}\nMật khẩu tạm: ${m.pw}\nLần đầu đăng nhập sẽ đặt mật khẩu mới.`;
function showMade(){$('made').innerHTML=made.length?`<p style="margin-top:0"><b>Mật khẩu tạm chỉ hiện lúc này.</b> Hãy gửi riêng cho từng người, hoặc sao chép cả danh sách để lưu lại.</p>`+made.map((m,i)=>`<div class="pr doing"><b>${esc(m.name)}</b><div>${esc(m.login)}<br><code>${esc(m.pw)}</code></div><button class="b" data-c="${i}">Sao chép tin gửi</button></div>`).join('')+'<div class="row"><button class="main" data-c="all">Sao chép cả danh sách</button><button data-c="x">Đã gửi xong, ẩn đi</button></div>':''}
$('made').onclick=async e=>{const c=e.target.dataset?.c;if(c===undefined)return;if(c==='x'){if(e.target.dataset.ok){made=[];showMade()}else{e.target.dataset.ok=1;e.target.textContent='Bấm lần nữa để ẩn'}return}try{await navigator.clipboard.writeText(c==='all'?'Họ tên\tTên đăng nhập\tMật khẩu tạm\n'+made.map(m=>`${m.name}\t${m.login}\t${m.pw}`).join('\n'):tin(made[+c]));say('Đã sao chép')}catch{say('Trình duyệt không cho sao chép')}};
$('mkA').onclick=async()=>{if(busy)return;busy=true;try{await logins(act().filter(p=>!p.uid).map(p=>p.id))}finally{busy=false}};
$('eP').onclick=async()=>{if(busy)return;if(pe.uid&&$('eP').textContent!=='Bấm lần nữa để cấp lại'){$('pm').textContent='Tên đăng nhập và mật khẩu cũ sẽ không dùng được nữa.';$('eP').textContent='Bấm lần nữa để cấp lại';return}busy=true;try{$('pd').close();await logins([pe.id]);$('made').scrollIntoView({block:'nearest'})}finally{busy=false}};

// Đăng nhập
let subA=[],subD=[];const live=(q,f)=>fb.onSnapshot(q,{includeMetadataChanges:true},f,lost);
const off=a=>{a.forEach(f=>f());a.length=0};
function clear(){off(subD);T=[];P=[];M={};PN={};TP=[];ready=okP=okT=false;known=null;pick=false;picks.clear();fl='';tab='jobs';made=[];showMade();for(const d of document.querySelectorAll('dialog'))if(d.open)d.close();for(const k of ['q','who','topic'])$(k).value='';$('list').innerHTML='<div class="empty">Đang tải danh sách công việc…</div>'}
const lost=e=>{console.warn(e?.code);if(auth.currentUser){clear();wait('Bạn không còn quyền xem hoặc đã mất kết nối. Hãy tải lại trang.')}};
fb.onAuthStateChanged(auth,u=>{off(subA);clear();my=mid=null;$('me').textContent='';if(!u){show('login');return}wait('Đang tải…');
 let cm=null,acc=null,mk1=false;const go=()=>{if(!my)return;if(!my.active){clear();wait('Tài khoản đã bị khóa. Hãy liên hệ quản lý.');return}$('me').textContent=my.name;
  if(acc.mustChange){show('newpw');return}const a=my.role==='admin';if(subD.length&&a===isA)return;clear();isA=a;document.body.classList.toggle('mem',!a);show('app');listen()};
 subA.push(live(fb.doc(db,'accounts',u.uid),async s=>{if(!s.exists()){if(s.metadata.fromCache)return;if(mid){lost();return}if(mk1)return;mk1=true;
   try{const id=nid(),w=fb.writeBatch(db);w.set(fb.doc(db,'members',id),{name:'Quản lý',unit:'',role:'admin',active:true,login:u.email,uid:u.uid});w.set(fb.doc(db,'accounts',u.uid),{m:id,mustChange:false});await w.commit()}catch{wait('Tài khoản này không còn dùng được. Hãy liên hệ quản lý để được cấp lại.')}return}
  acc=s.data();if(cm!==acc.m){cm=mid=acc.m;subA.push(fb.onSnapshot(fb.doc(db,'members',mid),m=>{if(!m.exists())return;my=m.data();go()},lost))}else go()}))});
function listen(){const fin=()=>{if(okT&&okP&&!ready){ready=true}draw();tick()};
 subD.push(live(fb.collection(db,'members'),s=>{if(okP&&!s.docChanges().length)return;M=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));P=s.docs.map(d=>{const{active,...x}=d.data();return{...x,id:d.id,...(active?{}:{off:true})}});idx();if(!s.metadata.fromCache)okP=true;fin()}));
 const c=fb.collection(db,'tasks');subD.push(live(isA?c:fb.query(c,fb.where('people','array-contains',mid)),s=>{if(okT&&!s.docChanges().length)return;T=s.docs.map(d=>({...d.data(),id:d.id}));if(!s.metadata.fromCache)okT=true;fin()}));
 subD.push(live(fb.doc(db,'settings','topics'),s=>{if(!s.exists()&&s.metadata.fromCache)return;TP=s.exists()?s.data().list:T0.map(name=>({name,lead:''}));draw()}))}
const AE={'auth/invalid-credential':'Tên đăng nhập hoặc mật khẩu không đúng.','auth/wrong-password':'Tên đăng nhập hoặc mật khẩu không đúng.','auth/user-not-found':'Tên đăng nhập hoặc mật khẩu không đúng.','auth/invalid-email':'Tên đăng nhập không hợp lệ.','auth/too-many-requests':'Thử sai quá nhiều lần. Hãy chờ vài phút.','auth/network-request-failed':'Không có kết nối mạng.','auth/weak-password':'Mật khẩu quá yếu.','auth/requires-recent-login':'Hãy đăng xuất rồi đăng nhập lại.'},ae=e=>AE[e.code]||'Có lỗi, hãy thử lại.';
const mail=()=>{const x=$('em').value.trim().toLowerCase();return x.includes('@')?x:x+'@'+DOM};
$('login').onsubmit=async e=>{e.preventDefault();$('le').textContent='';try{await fb.signInWithEmailAndPassword(auth,mail(),$('pw').value);$('pw').value=''}catch(x){$('le').textContent=ae(x)}};
$('forgot').onclick=async()=>{if(!$('em').value.includes('@')){$('le').textContent='Hãy báo quản lý bấm “Cấp lại mật khẩu” cho bạn.';return}try{await fb.sendPasswordResetEmail(auth,mail());$('le').textContent='Nếu email này có tài khoản, thư đặt lại mật khẩu đã được gửi.'}catch(x){$('le').textContent=ae(x)}};
$('newpw').onsubmit=async e=>{e.preventDefault();$('ne').textContent='';try{await fb.updatePassword(auth.currentUser,$('np').value);$('np').value='';await fb.updateDoc(fb.doc(db,'accounts',auth.currentUser.uid),{mustChange:false})}catch(x){$('ne').textContent=ae(x)}};
$('out').onclick=()=>fb.signOut(auth);
