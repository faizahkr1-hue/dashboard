'use strict';
/* ===== الأولوية اليدوية، والتعديل والإضافة والحذف ===== */
/* المدخل الوحيد لكتابة الأولوية وسببها. لا تُكتب من أي مكان آخر ولا تُحسب */
function setPri(key,v,typing){ const r=M.byKey.get(key); if(!r) return; const p=PRI.includes(v.p)?v.p:r.pri, w=v.w===undefined?r.why:readWhy(String(v.w).slice(0,300));
  if(p===r.fp&&w===r.fw) delete D.pri[key]; else D.pri[key]={p,w,t:new Date().toISOString()}; r.pri=p; r.why=w; typing?saveSoon():save(); }
const editRows=()=>{ const rows=[], d=(k,r)=>r?`${r.uid}، ${r.contractor}، ${fmtS(r.value)} ر.س`:k, get=k=>M.byKey.get(k);
  for(const [k,p] of Object.entries(D.pri)) if(get(k)) rows.push({t:p.t,a:'أولوية',k,r:get(k),d:`${d(k,get(k))} ← ${p.p}، السبب: ${p.w||NOWHY}`,rev:'pri|'+k});
  for(const [k,m] of Object.entries(D.edits.mod)) rows.push({t:m._t,a:'تعديل',k,r:get(k),d:d(k,get(k)),rev:'mod|'+k});
  for(const a of D.edits.add) rows.push({t:a._t,a:'إضافة',k:a.key,r:get(a.key),d:d(a.key,get(a.key)),rev:'add|'+a.key});
  for(const [k,t] of Object.entries(D.edits.del)) rows.push({t,a:'حذف',k,r:get(k),d:d(k,get(k)),rev:'del|'+k});
  return rows; };
function editsPanel(){ const rows=editRows(), np=rows.filter(x=>x.a==='أولوية').length;
  return panel(`التعديلات اليدوية: ${rows.length}`,rows.length?tbl('eds','التعديلات اليدوية',[{k:'t',l:'الوقت',t:'txt',html:x=>fmtDT(x.t),c:'nw'},{k:'a',l:'العملية',t:'txt'},{k:'d',l:'المستحق',t:'txt'},{k:'k',l:'المصدر',t:'txt',html:x=>{const [s,n]=x.k.split(':');return `${SRCN[s]||''}، ${String(n).startsWith('+')?'إضافة يدوية':'صف '+esc(n)}`;},c:'nw'},{k:'rv',l:'',t:'txt',x:0,html:x=>`<button class="btn sm ghost" data-rev="${esc(x.rev)}">تراجع</button>`}],rows,{sort:{k:'t',d:-1},lim:15,noExp:1})+`<div class="tools">${rows.length>np?'<button class="btn ghost danger" data-act="clearEdits">إلغاء الإضافات والتعديلات والحذف</button>':''}${np?'<button class="btn ghost danger" data-act="clearPri">مسح كل الأولويات اليدوية</button>':''}</div>`:none('لا تعديلات بعد.'),'تُحفظ منفصلة عن البيانات الأصلية، ويمكن التراجع عن أي منها.'); }
function editForm(key,src,typed){ const r=key?M.byKey.get(key):null; src=r?r.src:(src||'A'); const o=r?{...r,why:r.why}:typed||{}, v=k=>esc(o[k]??''), hasDate=(D.map[src]||{}).date>=0||v('date');
  const fld=(k,l,req,extra='')=>`<label><span>${l}${req?' <b class="bad">*</b>':''}</span><input name="${k}" value="${v(k)}" ${extra}></label>`;
  $('#dlg').innerHTML=`<header class="dh"><div><h2>${r?`تعديل المستحق <bdi>${esc(r.uid)}</bdi>`:'إضافة مستحق'}</h2><p class="muted">${r&&!r.added?`${SRCN[r.src]}، صف ${r.n}. `:''}لا يتغير الملف الأصلي.</p></div><button class="btn ghost" type="button" data-act="close">إغلاق</button></header>
  <form id="ef" autocomplete="off" data-key="${esc(key||'')}"><fieldset>${r?`<input type="hidden" name="src" value="${src}">`:`<label><span>نوع المستحق <b class="bad">*</b></span><select name="src" id="esrc">${['A','B'].filter(s=>D.raw[s]).map(s=>`<option value="${s}" ${s===src?'selected':''}>${TYPES[s]}</option>`).join('')}</select></label>`}
   ${fld('idRaw',src==='A'?'الرقم المرجعي لأمر الصرف':'رقم المستحق',0,'placeholder="يُنشأ تلقائيًا إن تُرك فارغًا"')}${fld('contract','رقم العقد',1)}${fld('cname','اسم العقد',0)}${fld('ctrRaw','المقاول',1)}${fld('valRaw','القيمة (ر.س)',1,'inputmode="decimal"')}
   ${src==='A'?fld('inNo','رقم البند',0)+fld('inName','اسم البند',0)+fld('order','حالة أمر الصرف',0):fld('inAny','البند (رقم أو اسم)',0)}${hasDate?fld('date','تاريخ الاعتماد',0):''}
   <label><span>أولوية الصرف</span>${priSel({pri:o.pri||NOPRI},'pri')}</label><label class="grow"><span>سبب الأولوية</span><input name="why" value="${v('why')}" placeholder="${NOWHY}" maxlength="300"></label></fieldset><div id="eerr"></div><div class="tools"><button class="btn" type="submit">حفظ</button><button class="btn ghost" type="button" data-act="close">إلغاء</button></div></form>`;
  if(!$('#dlg').open) $('#dlg').showModal(); $('#ef [name=idRaw]').focus(); }
function saveEdit(f){ const o=Object.fromEntries([...new FormData(f)].map(([k,x])=>[k,String(x)])), src=o.src, key=f.dataset.key, E=D.edits, er=[];
  if(!D.raw[src]) er.push('ارفعوا ملف هذا النوع أولًا'); if(money(o.valRaw)===null) er.push('القيمة يجب أن تكون رقمًا'); if(!clean(o.contract)) er.push('رقم العقد مطلوب'); if(!clean(o.ctrRaw)) er.push('اسم المقاول مطلوب');
  if(er.length){ $('#eerr').innerHTML=`<div class="err" role="alert"><b>لم يُحفظ</b><ul>${er.map(x=>`<li>${x}</li>`).join('')}</ul></div>`; return; }
  const keep=['idRaw','contract','cname','ctrRaw','valRaw',...(src==='A'?['inNo','inName','order']:['inAny']),...(o.date===undefined?[]:['date'])], rec={}; keep.forEach(k=>rec[k]=k==='valRaw'?String(o[k]).trim():clean(o[k])); rec._t=new Date().toISOString();
  const r=key?M.byKey.get(key):null, log=(a,d)=>D.log.unshift({t:rec._t,src,a,f:d,n:1,v:money(rec.valRaw)}); let k2=key;
  if(!r){ E.seq=(E.seq||0)+1; k2=src+':+'+E.seq; E.add.push({key:k2,src,...rec}); log('إضافة مستحق يدويًا',rec.idRaw); }
  /* تغيير الأولوية وحدها لا يُسجل تعديلًا على بيانات المستحق */
  else if(keep.some(k=>k==='valRaw'?money(r[k])!==money(rec[k]):clean(r[k])!==rec[k])){ if(r.added){ const i=E.add.findIndex(a=>a.key===key); E.add[i]={...E.add[i],...rec}; } else E.mod[key]=rec; log('تعديل مستحق يدويًا',r.uid); }
  $('#dlg').close(); recompute(); setPri(k2,{p:o.pri,w:o.why}); render(); toast(r?'حُفظ التعديل':'أُضيف المستحق'); }
function delRec(key){ const r=M.byKey.get(key); if(!r||!confirm(`حذف المستحق ${r.uid} (${r.contractor}، ${fmtS(r.value)} ر.س) من التحليل؟ ${r.added?'هذا مستحق مضاف يدويًا، فيُحذف نهائيًا ولا يمكن التراجع.':'لن يتغير الملف الأصلي، ويمكن التراجع من صفحة تحديث البيانات.'}`)) return;
  const E=D.edits, t=new Date().toISOString(); if(r.added){ E.add=E.add.filter(a=>a.key!==key); delete D.pri[key]; } else E.del[key]=t; D.log.unshift({t,src:r.src,a:'حذف مستحق يدويًا',f:r.uid,n:1,v:r.value}); recompute(); render(); toast('حُذف المستحق من التحليل'); }
