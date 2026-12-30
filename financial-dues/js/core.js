'use strict';
/* التوحيد، وقراءة الأوراق، والحساب الكامل: التحليل والأولوية وجودة البيانات */
/* ===== تنظيف وتوحيد ===== */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const AD=s=>String(s??'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const clean=s=>AD(s).replace(/\u0640/g,'').replace(/[\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069\u00a0]/g,' ').replace(/\s+/g,' ').trim();
const HK=s=>clean(s).replace(/[\s:]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
const keyNo=s=>clean(s).replace(/\s/g,'').replace(/[–—_\\\/]/g,'-').replace(/\.0+$/,'').toUpperCase();
const keyName=s=>clean(s).replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة(?=\s|$)/g,'ه').replace(/[«»"'().،,\-]/g,' ').replace(/\s+/g,' ').trim();
const shape=s=>keyNo(s).replace(/\d/g,'9').replace(/[A-Z]/g,'A').replace(/[\u0600-\u06FF]/g,'ع');
const BLANK=new Set(['','-','—','لا يوجد','غير معروف','غيرمعروف','n/a','na','null','0']);
const isBlankName=s=>BLANK.has(clean(s).toLowerCase());
function money(v){ if(typeof v==='number') return isFinite(v)?v:null; let s=AD(v).replace(/[\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').replace(/[٬،,\s]/g,'').replace('٫','.').replace('−','-').replace(/ر\.?س\.?|ريال|SAR|\u20c1/gi,''); if(/^\(.*\)$/.test(s)) s='-'+s.slice(1,-1); if(s===''||!/^-?\d*\.?\d+$/.test(s)) return null; return Number(s); }
const r2=x=>Math.round(x*100)/100;

/* ===== قراءة الورقة الخام ===== */
function headScore(row){ const all=Object.values(FIELDS).flat().flatMap(f=>f[3]).map(HK); return (row||[]).filter(c=>clean(c)&&all.includes(HK(c))).length; }
function findHeader(rows){ let best=-1,bs=0; for(let i=0;i<Math.min(25,rows.length);i++){ const s=headScore(rows[i]); if(s>bs){bs=s;best=i;} } if(bs>=3) return best; return rows.findIndex(r=>r&&r.some(c=>clean(c))); }
function detectType(head){ const h=head.map(HK), has=x=>h.includes(HK(x)); const a=['الرقم المرجعي لأمر الصرف','قيمة أمر الصرف','حالة أمر الصرف','المقاول المستفيد','الرقم المرجعي للعقد'].filter(has).length, b=['رقم المطالبة','قيمة المطالبة','اسم الجهة المستفيدة','البند','رقم العقد'].filter(has).length; return a>b?'A':b>a?'B':''; }
function autoMap(head,src){ const m={}; FIELDS[src].forEach(([k,,,syn])=>{ m[k]=head.findIndex(h=>clean(h)&&syn.some(s=>HK(s)===HK(h))); }); return m; }
function rawFrom(book,fileName){
  let best=null;
  for(const [name,rows] of Object.entries(book)){ const hr=findHeader(rows); if(hr<0) continue; const sc=headScore(rows[hr]); if(!best||sc>best.sc) best={name,rows,hr,sc}; }
  if(!best) throw Error('لم يُعثر على صف عناوين في الملف');
  const {name,rows,hr}=best, w=Math.max(...rows.slice(hr,hr+50).map(r=>r.length),0);
  const head=Array.from({length:w},(_,i)=>clean(rows[hr][i]));
  const data=rows.slice(hr+1).filter(r=>r.some(c=>clean(c)!==''));
  return {file:fileName,sheet:name,title:rows.slice(0,hr).map(r=>r.map(clean).filter(Boolean).join(' ')).filter(Boolean),head,hrow:rows[hr].n||hr+1,
    rows:data.map(r=>Array.from({length:w},(_,i)=>r[i]??'')),rn:data.map(r=>r.n),at:new Date().toISOString()};
}

/* ===== الحساب الكامل ===== */
function compute(D){
  const S=D.set, E=D.edits||(D.edits={add:[],mod:{},del:{}}); let recs=[]; const Q=[], q=(lvl,cat,msg,src,rows)=>Q.push({lvl,cat,msg,src,rows:rows||[]});
  for(const src of ['A','B']){ const R=D.raw[src]; if(!R) continue; const m=D.map[src]||{}; const g=(r,k)=>m[k]>=0?r[m[k]]:'';
    R.rows.forEach((r,j)=>{ const o={src,type:TYPES[src],n:R.rn[j],key:src+':'+R.rn[j],seq:clean(g(r,'seq')),idRaw:clean(g(r,'id')),contract:clean(g(r,'contract')),conSpell:String(g(r,'contract')??'').trim(),cname:clean(g(r,'cname')),ctrRaw:clean(g(r,'contractor')),valRaw:g(r,'value'),
      order:src==='A'?(clean(g(r,'order'))||'غير مذكورة'):'لم يصدر أمر صرف'};
      if(src==='A'){o.inNo=clean(g(r,'itemNo'));o.inName=clean(g(r,'itemName'));} else {o.inAny=clean(g(r,'item'));}
      recs.push(o); }); }
  /* أساس المطابقة قبل التعديلات اليدوية */
  const base={}; for(const s of ['A','B']){ const a=recs.filter(r=>r.src===s); base[s]={n:a.length,v:a.reduce((t,r)=>t+(money(r.valRaw)??0),0)}; }
  /* التعديلات اليدوية: طبقة فوق البيانات الأصلية دون تغييرها */
  for(const r of recs){ const m=E.mod[r.key]; if(m){ for(const k in m) if(k[0]!=='_') r[k]=m[k]; r.edited=true; } }
  E.add.forEach(a=>{ if(!D.raw[a.src]) return; recs.push({...a,type:TYPES[a.src],n:'إضافة',added:true,edited:true,seq:''}); });
  const gone=recs.filter(r=>E.del[r.key]); recs=recs.filter(r=>!E.del[r.key]);
  recs.forEach(r=>{ r.value=money(r.valRaw); if(r.src==='A'&&!r.order) r.order='غير مذكورة'; });
  const ne={mod:recs.filter(r=>r.edited&&!r.added).length,add:recs.filter(r=>r.added).length,del:gone.length};
  if(ne.mod+ne.add+ne.del) q('معلومة','التعديلات اليدوية',`تعديلات يدوية مطبقة: معدّل ${ne.mod}، مضاف ${ne.add}، محذوف ${ne.del}. البيانات الأصلية لم تتغير`,'',[...recs.filter(r=>r.edited),...gone]);
  /* قاموس البنود: رقم ↔ اسم */
  const n2t=new Map(), t2n=new Map(), addPair=(no,name)=>{ if(!no||!name) return; const a=keyNo(no),b=keyName(name); if(!n2t.has(a)) n2t.set(a,name); if(!t2n.has(b)) t2n.set(b,no); };
  (S.items||[]).forEach(p=>addPair(clean(p.no),clean(p.name)));
  recs.filter(r=>r.src==='A').forEach(r=>addPair(r.inNo,r.inName));
  const looksNo=s=>/^[\d\-\.\/\s]+$/.test(AD(s));
  for(const r of recs){ let no=r.src==='A'?r.inNo:'', nm=r.src==='A'?r.inName:'';
    if(r.src==='B'||!no||!nm){ const x=r.src==='B'?r.inAny:(no||nm);
      if(x){ if(n2t.has(keyNo(x))&&looksNo(x)){no=x;nm=n2t.get(keyNo(x));} else if(t2n.has(keyName(x))){nm=x;no=t2n.get(keyName(x));} else if(n2t.has(keyNo(x))){no=x;nm=n2t.get(keyNo(x));} else if(looksNo(x)){no=x;} else nm=x; } }
    r.itemNo=no; r.itemName=nm; r.itemOk=!!(no&&nm); r.ik=no?'N:'+keyNo(no):nm?'T:'+keyName(nm):'∅'; }
  /* أسماء العرض الأكثر تكرارًا */
  const pick=(key,val)=>{ const c=new Map(); recs.forEach(r=>{ const k=key(r),v=val(r); if(!v) return; const m=c.get(k)||new Map(); m.set(v,(m.get(v)||0)+1); c.set(k,m); }); const o=new Map(); c.forEach((m,k)=>o.set(k,[...m.entries()].sort((a,b)=>b[1]-a[1])[0][0])); return [o,c]; };
  recs.forEach(r=>{ r.xk=isBlankName(r.ctrRaw)?'∅':keyName(r.ctrRaw); r.ck=r.contract&&!isBlankName(r.contract)?keyNo(r.contract):'∅'; });
  const [ctrName,ctrSp]=pick(r=>r.xk,r=>r.xk==='∅'?'':r.ctrRaw), [conNo]=pick(r=>r.ck,r=>r.ck==='∅'?'':r.contract), [,conSp]=pick(r=>r.ck,r=>r.ck==='∅'?'':r.conSpell), [conName]=pick(r=>r.ck,r=>r.cname), [itName]=pick(r=>r.ik,r=>r.itemName), [itNo]=pick(r=>r.ik,r=>r.itemNo);
  recs.forEach(r=>{ r.contractor=r.xk==='∅'?'مقاول غير معروف':ctrName.get(r.xk); r.conNo=r.ck==='∅'?'بدون رقم عقد':conNo.get(r.ck); r.conName=conName.get(r.ck)||r.cname||'—';
    r.itNo=itNo.get(r.ik)||r.itemNo||''; r.itName=itName.get(r.ik)||r.itemName||''; r.itLabel=r.ik==='∅'?'بند غير محدد':[r.itNo,r.itName].filter(Boolean).join(' — '); });
  /* المحذوف خارج الحساب، وتُعبأ حقوله للعرض في سجل التعديلات وجودة البيانات فقط */
  gone.forEach(r=>{ r.value=money(r.valRaw); r.uid=r.idRaw||`${r.src==='A'?'F1':'F2'}-${String(r.n).padStart(4,'0')}`; r.gen=!r.idRaw; r.contractor=isBlankName(r.ctrRaw)?'مقاول غير معروف':r.ctrRaw; r.conNo=isBlankName(r.contract)?'بدون رقم عقد':r.contract; r.itLabel=(r.src==='A'?[r.inNo,r.inName].filter(Boolean).join(' — '):r.inAny)||'بند غير محدد'; });
  /* المعرف الفريد */
  for(const src of ['A','B']){ const c=new Map(); recs.filter(r=>r.src===src).forEach(r=>{ const k=r.idRaw?keyNo(r.idRaw):''; if(k) c.set(k,(c.get(k)||0)+1); });
    const seen=new Map(), lab=src==='A'?'الرقم المرجعي لأمر الصرف':'رقم المطالبة';
    recs.filter(r=>r.src===src).forEach(r=>{ const k=r.idRaw?keyNo(r.idRaw):''; if(!k){ r.uid=r.added?`${src==='A'?'F1':'F2'}-ADD-${r.key.split('+')[1]}`:`${src==='A'?'F1':'F2'}-${String(r.n).padStart(4,'0')}`; r.gen=true; return; }
      const i=(seen.get(k)||0)+1; seen.set(k,i); r.uid=i>1?`${r.idRaw}·${i}`:r.idRaw; r.gen=i>1; });
    const dups=[...c.entries()].filter(x=>x[1]>1);
    if(dups.length) q('خطأ','المطالبات المكررة',`${lab} مكرر في أكثر من صف، عدد الأرقام المكررة: ${dups.length}`,src,recs.filter(r=>r.src===src&&r.idRaw&&c.get(keyNo(r.idRaw))>1));
    const gen=recs.filter(r=>r.src===src&&!r.idRaw); if(gen.length) q('معلومة','المعرف الفريد',`${lab} فارغ، وأُنشئ معرف تلقائي من رقم الصف`,src,gen);
    const sameRow=new Map(); recs.filter(r=>r.src===src&&r.value!==null).forEach(r=>{ const k=[r.ck,r.xk,r.value,r.ik].join('|'); sameRow.set(k,[...(sameRow.get(k)||[]),r]); });
    const twins=[...sameRow.values()].filter(a=>a.length>1&&new Set(a.map(r=>r.idRaw)).size>1).flat(); if(twins.length) q('تنبيه','المطالبات المكررة','صفوف متطابقة في العقد والمقاول والبند والقيمة بأرقام مختلفة',src,twins); }
  const inA=new Set(recs.filter(r=>r.src==='A'&&r.value!==null&&r.ck!=='∅').map(r=>r.ck+'|'+r.value)); const both=recs.filter(r=>r.src==='B'&&inA.has(r.ck+'|'+r.value));
  if(both.length) q('تنبيه','المطالبات المكررة','قد تكون المطالبة نفسها في الملفين: العقد والقيمة متطابقان','B',both);
  /* فحوصات الحقول */
  const rule=(lvl,cat,msg,f)=>['A','B'].forEach(src=>{ const a=recs.filter(r=>r.src===src&&f(r)); if(a.length) q(lvl,cat,msg,src,a); });
  rule('خطأ','بيانات ناقصة','لا يوجد رقم عقد',r=>r.ck==='∅');
  rule('خطأ','المقاولون غير المعروفين','اسم المقاول فارغ أو غير معروف',r=>r.xk==='∅');
  rule('خطأ','القيم','القيمة فارغة أو ليست رقمًا',r=>r.value===null);
  rule('خطأ','القيم','قيمة سالبة',r=>r.value!==null&&r.value<0);
  rule('تنبيه','القيم','قيمة صفرية تحتاج تبريرًا',r=>r.value===0);
  rule('تنبيه','البنود','البند غير موجود في قاموس البنود، فلم يُربط رقمه باسمه',r=>r.ik!=='∅'&&!r.itemOk);
  rule('تنبيه','بيانات ناقصة','البند فارغ',r=>r.ik==='∅');
  /* العقود والمقاولون */
  const conCtr=new Map(); recs.filter(r=>r.ck!=='∅'&&r.xk!=='∅').forEach(r=>{ const s=conCtr.get(r.ck)||new Set(); s.add(r.xk); conCtr.set(r.ck,s); });
  const multi=[...conCtr.entries()].filter(x=>x[1].size>1).map(x=>x[0]); if(multi.length) q('تنبيه','العقود المكررة',`رقم العقد نفسه مسجل لأكثر من مقاول، عدد العقود: ${multi.length}`,'',recs.filter(r=>multi.includes(r.ck)));
  const nm2c=new Map(); recs.filter(r=>r.ck!=='∅'&&r.cname).forEach(r=>{ const k=keyName(r.cname); const s=nm2c.get(k)||new Set(); s.add(r.ck); nm2c.set(k,s); });
  const nmMulti=[...nm2c.entries()].filter(x=>x[1].size>1).map(x=>x[0]); if(nmMulti.length) q('تنبيه','العقود المكررة',`اسم العقد نفسه بأرقام عقود مختلفة، عدد الأسماء: ${nmMulti.length}`,'',recs.filter(r=>r.cname&&nmMulti.includes(keyName(r.cname))));
  const spell=[...conSp.entries()].filter(x=>x[0]!=='∅'&&x[1].size>1).map(x=>x[0]); if(spell.length) q('تنبيه','صيغ الأرقام',`رقم العقد مكتوب بأكثر من صيغة ووُحّد، عدد العقود: ${spell.length}`,'',recs.filter(r=>spell.includes(r.ck)));
  const ctrS=[...ctrSp.entries()].filter(x=>x[0]!=='∅'&&x[1].size>1).map(x=>x[0]); if(ctrS.length) q('تنبيه','المقاولون غير المعروفين',`اسم المقاول مكتوب بأكثر من صيغة ووُحّد، عدد المقاولين: ${ctrS.length}`,'',recs.filter(r=>ctrS.includes(r.xk)));
  for(const src of ['A','B']) for(const [f,lab] of [['contract','رقم العقد'],['idRaw',src==='A'?'الرقم المرجعي لأمر الصرف':'رقم المطالبة']]){
    const a=recs.filter(r=>r.src===src&&r[f]&&!isBlankName(r[f])), c=new Map(); a.forEach(r=>c.set(shape(r[f]),(c.get(shape(r[f]))||0)+1)); if(a.length<5) continue;
    const top=[...c.entries()].sort((x,y)=>y[1]-x[1])[0][0], odd=a.filter(r=>shape(r[f])!==top); if(odd.length&&odd.length<=a.length*.3) q('تنبيه','صيغ الأرقام',`${lab} بصيغة تختلف عن الغالبة في الملف (${top.replace(/9/g,'#')})`,src,odd); }
  /* أولوية الصرف */
  const vals=recs.filter(r=>r.value!==null).map(r=>r.value).sort((a,b)=>a-b), N=vals.length;
  const lo=v=>{let a=0,b=N;while(a<b){const m=a+b>>1;vals[m]<v?a=m+1:b=m;}return a;}, hi=v=>{let a=0,b=N;while(a<b){const m=a+b>>1;vals[m]<=v?a=m+1:b=m;}return a;};
  const pct=v=>N<2?100:((lo(v)+(hi(v)-lo(v)-1)/2)/(N-1))*100;
  const cc=new Map(); recs.forEach(r=>{ if(r.xk!=='∅') cc.set(r.xk,(cc.get(r.xk)||0)+1); });
  const cv=[...cc.values()].sort((a,b)=>a-b), cpct=v=>{ const n=cv.length; if(n<2) return 100; const l=cv.filter(x=>x<v).length, e=cv.filter(x=>x===v).length; return (l+(e-1)/2)/(n-1)*100; };
  const W=S.w, totW=Object.values(W).reduce((a,b)=>a+(+b||0),0);
  for(const r of recs){ const f={}, im=S.imp[r.ck]||{};
    f.value=r.value!==null&&r.value>0?pct(r.value):r.value===0?0:null; f.order=+S.pts[r.src]; f.accum=r.xk!=='∅'?cpct(cc.get(r.xk)):null;
    f.imp=LEVEL[im.i]??null; f.eff=LEVEL[im.e]??null; r.f=f; r.cnt=r.xk!=='∅'?cc.get(r.xk):null;
    let sw=0,ss=0; for(const k in W){ if(f[k]===null||f[k]===undefined||!(+W[k])) continue; sw+=+W[k]; ss+=+W[k]*f[k]; }
    if(r.value===null||r.value<0||!totW||sw/totW*100<+S.minW){ r.score=null; r.pri='غير محددة'; r.why=r.value===null?'القيمة فارغة أو غير صالحة':r.value<0?'القيمة سالبة':'بيانات المعايير غير كافية'; continue; }
    r.score=Math.round(ss/sw*10)/10; r.pri=r.score>=+S.th.crit?'حرجة':r.score>=+S.th.high?'عالية':r.score>=+S.th.mid?'متوسطة':'منخفضة';
    const ph=[]; const c=k=>(+W[k]||0)*(f[k]??0);
    const why={value:f.value>=90?'قيمة ضمن أعلى 10%':f.value>=70?'قيمة مرتفعة':'',order:r.src==='A'&&f.order>=60?'أمر صرف معتمد بانتظار السيولة':r.src==='B'&&f.order>=60?'مطالبة معتمدة تحتاج أمر صرف':'',accum:f.accum>=60?`${r.cnt} ${r.cnt%100>=3&&r.cnt%100<=10?'مطالبات':'مطالبة'} متراكمة للمقاول`:'',imp:f.imp>=100?'عقد عالي الأهمية':'',eff:f.eff>=100?'أثر مرتفع على استمرارية الأعمال':''};
    Object.keys(why).filter(k=>why[k]&&f[k]!==null&&+W[k]).sort((a,b)=>c(b)-c(a)).slice(0,3).forEach(k=>ph.push(why[k]));
    r.why=ph.length?ph.join('، '):f.value!==null&&f.value<30?'قيمة منخفضة ولا عوامل ضاغطة':'لا عوامل ضاغطة'; }
  /* المطابقة بين البيانات الأصلية والملخصات */
  const checks=[];
  for(const src of ['A','B']){ const R=D.raw[src]; if(!R) continue; const vi=(D.map[src]||{}).value; const rawSum=vi>=0?R.rows.reduce((s,row)=>{const v=money(row[vi]);return v===null?s:s+v;},0):null, rawN=R.rows.length;
    checks.push([`عدد صفوف ${SRCN[src]}`,rawN,base[src].n]); checks.push([`إجمالي قيمة ${SRCN[src]}`,rawSum===null?null:r2(rawSum),r2(base[src].v)]); }
  const tot=r2(recs.reduce((s,r)=>s+(r.value??0),0)), grp=k=>{const m=new Map();recs.forEach(r=>m.set(r[k],(m.get(r[k])||0)+(r.value??0)));return r2([...m.values()].reduce((a,b)=>a+b,0));};
  checks.push(['الإجمالي الموحد مقابل تحليل المقاولين',tot,grp('xk')],['الإجمالي الموحد مقابل تحليل العقود',tot,grp('ck')],['الإجمالي الموحد مقابل تحليل البنود',tot,grp('ik')],['الإجمالي الموحد مقابل توزيع الأولوية',tot,grp('pri')]);
  checks.forEach(c=>{ if(c[1]===null||Math.abs(c[1]-c[2])>0.005) q('خطأ','المطابقة',`اختلاف: ${c[0]} (${c[1]} مقابل ${c[2]})`,'',[]); });
  return {recs,Q,checks,gone,ne};
}
/* تجميع حسب مفتاح */
function agg(recs,key){ const m=new Map(); for(const r of recs){ const k=r[key]; let g=m.get(k); if(!g){g={k,recs:[],n:0,sum:0,nv:0,A:0,B:0,nA:0,nB:0,con:new Set(),ctr:new Set(),it:new Set(),ord:new Set()}; m.set(k,g);} g.recs.push(r); g.n++; if(r.value!==null){g.sum+=r.value;g.nv++;} g[r.src]+=r.value??0; g['n'+r.src]++; if(r.ck!=='∅')g.con.add(r.ck); if(r.xk!=='∅')g.ctr.add(r.xk); if(r.ik!=='∅')g.it.add(r.ik); g.ord.add(r.order); }
  return [...m.values()].map(g=>({...g,avg:g.nv?g.sum/g.nv:null,r0:g.recs[0]})); }
