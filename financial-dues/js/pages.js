'use strict';
/* الحالة، والتصفية، والجداول، والرسوم، والصفحات */
/* ===== الحالة ===== */
/* نسخة المشاركة تحمل بياناتها داخل الملف، ولها خانة حفظ مستقلة فلا تمس بيانات أخرى على الجهاز */
const KEY0='financial_dues_v1', SHEL=document.getElementById('share'), SHARE=(()=>{ try{ const o=JSON.parse(SHEL.textContent); return o.kind==='share'&&/^[0-9a-f]+$/.test(o.id)?o:null; }catch{ return null; } })();
const KEY=KEY0+(SHARE?':'+SHARE.id:'');
let D=null, M=null;
const F0=()=>({type:'',ctr:'',con:'',itm:'',ord:'',pri:'',q:''});
const isEmpty=()=>!D.raw.A&&!D.raw.B;
const V={tab:'dash',f:F0(),sort:{},more:{},pend:{},auto:true};
let T=[]; /* جداول الصفحة المعروضة، ومنها يُبنى تصدير الصفحة */
const $=s=>document.querySelector(s), J=o=>esc(JSON.stringify(o));
const fmtN=n=>n===null||n===undefined?'—':Number(n).toLocaleString('en-US');
const fmtS=v=>v===null||v===undefined?'—':Number(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const bigM=v=>v===null||v===undefined?'—':Math.abs(v)>=1e6?`${(v/1e6).toLocaleString('en-US',{maximumFractionDigits:2})}<small class="u"> مليون</small>`:Math.round(v).toLocaleString('en-US');
const fmtM=v=>v===null||v===undefined?'—':Math.abs(v)>=1e6?(v/1e6).toLocaleString('en-US',{maximumFractionDigits:2})+' مليون':Math.round(v).toLocaleString('en-US');
const pc=(a,b)=>b?Math.round(a/b*1000)/10:0;
const MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const fmtD=iso=>{ if(!iso) return '—'; const d=new Date(iso); return isNaN(d)?'—':`${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
const fmtDT=iso=>{ if(!iso) return '—'; const d=new Date(iso); return isNaN(d)?'—':`${fmtD(iso)}، ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; };
const chip=(p,n)=>`<span class="chip ${PRIK[p]}">${p}${n===undefined?'':` <b>${fmtN(n)}</b>`}</span>`;
const tchip=s=>`<span class="tchip t${s}">${s==='A'?'بلا سيولة':'بلا أمر صرف'}</span>`;
const none=t=>`<p class="muted">${t}</p>`;
const panel=(t,b,sub='',c='')=>`<section class="panel ${c}"><header><h2>${t}</h2>${sub?`<p>${sub}</p>`:''}</header>${b}</section>`;
const cell=(n,l,s,cls,go)=>{ const t=go?'button':'div'; return `<${t} class="kc ${cls||''}" ${go?`data-go="${J(go)}"`:''}><b>${n}</b><span>${l}</span><small>${s||'&nbsp;'}</small></${t}>`; };
const strip=a=>`<div class="strip" style="--n:${a.length}">${a.join('')}</div>`;
/* تمييز العدد: 3 إلى 10 جمع، و11 إلى 99 منصوب، و100 ومضاعفاتها مفرد */
const bare=w=>w[3].replace(/اً$/,''), noun=(n,w)=>{ const r=n%100; return r>=3&&r<=10?w[2]:r>=11?w[3]:bare(w); };
const plural=(n,w)=>n===1?w[0]:n===2?w[1]:`${fmtN(n)} ${noun(n,w)}`;
const QL=['مطالبة واحدة','مطالبتان','مطالبات','مطالبة'], CL=['مستحق واحد','مستحقان','مستحقات','مستحقاً'], CN=['عقد واحد','عقدان','عقود','عقداً'], CT=['مقاول واحد','مقاولان','مقاولين','مقاولاً'], CI=['بند واحد','بندان','بنود','بنداً'], CR=['صف واحد','صفان','صفوف','صفاً'], CO=['عمود واحد','عمودان','أعمدة','عموداً'];
/* أرقام البطاقات: الطول يحدد أكبر حجم يتسع له عرض البطاقة، فلا يُقص رقم. والنسبة معزولة الاتجاه حتى لا تنعكس علامتها */
const pctT=(a,b)=>`<bdi dir="ltr">${pc(a,b)}%</bdi>`;
const lenOf=n=>{ const s=String(n), p=(s.match(/[.,]/g)||[]).length; return s.length-p*.5; };
const big=(n,u)=>`<i class="nm" style="--len:${lenOf(n)}"><bdi>${n}</bdi></i>${isEmpty()?'':` <small class="u">${u}</small>`}`;
const bigV=v=>Math.abs(v)>=1e6?big((v/1e6).toLocaleString('en-US',{maximumFractionDigits:2}),'مليون ر.س'):big(fmtN(Math.round(v)),'ر.س');
const bigN=(n,w)=>big(fmtN(n),noun(n,w));
const det=(t,len=10)=>`<i class="dt" style="--len:${len}">${t}</i>`;
const whyT=r=>r.why||NOWHY, isHigh=r=>r.pri==='حرجة'||r.pri==='عالية', byPri=(a,b)=>PRI.indexOf(a.pri)-PRI.indexOf(b.pri);
const sumOf=rs=>rs.reduce((s,r)=>s+(r.value??0),0);
function counts(rs){ const u=k=>new Set(rs.filter(r=>r[k]!=='∅').map(r=>r[k])).size; return {n:rs.length,v:sumOf(rs),con:u('ck'),ctr:u('xk'),it:u('ik')}; }

/* ===== التصفية ===== */
/* تصفية بقيمة لم تعد موجودة بعد رفع أو حذف أو تعديل تُزال، حتى لا تظهر الصفحات فارغة */
function pruneF(){ for(const [k,key] of [['ctr','xk'],['con','ck'],['itm','ik'],['ord','order']]) if(V.f[k]&&!M.recs.some(r=>r[key]===V.f[k])) V.f[k]=''; }
function scoped(fix){ const f={...V.f,...(fix||{})}, q=f.q?keyName(f.q).toLowerCase():'', qn=f.q?keyNo(f.q):'';
  return M.recs.filter(r=>(!f.type||r.src===f.type)&&(!f.ctr||r.xk===f.ctr)&&(!f.con||r.ck===f.con)&&(!f.itm||r.ik===f.itm)&&(!f.ord||r.order===f.ord)&&(!f.pri||(f.pri==='high'?isHigh(r):r.pri===f.pri))
    &&(!q||[r.uid,r.idRaw,r.conNo,r.contract,r.itNo,r.itemNo].some(x=>x&&keyNo(x).includes(qn))||[r.conName,r.contractor,r.itName,r.itemName,r.inAny,r.why].some(x=>x&&keyName(x).toLowerCase().includes(q)))); }
function filters(fixType){ const all=M.recs, f=V.f;
  const opts=(k,lab,list,cur)=>`<label><span>${lab}</span><select data-f="${k}"><option value="">الكل</option>${list.map(([v,t])=>`<option value="${esc(v)}" ${v===cur?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  const u=(key,lab)=>[...new Map(all.map(r=>[r[key],r[lab]])).entries()].sort((a,b)=>String(a[1]).localeCompare(String(b[1]),'ar',{numeric:true}));
  const cn=new Map(all.map(r=>[r.ck,r.conName])), on=Object.entries(f).filter(([k,v])=>v&&!(fixType&&k==='type')).length;
  return `<section class="filters" aria-label="أدوات التصفية">${fixType?'':opts('type','نوع المستحق',[['A',TYPES.A],['B',TYPES.B]],f.type)}${opts('ctr','المقاول',u('xk','contractor'),f.ctr)}${opts('con','العقد',u('ck','conNo').map(([k,v])=>[k,k==='∅'?v:`${v} ${cn.get(k)}`]),f.con)}${opts('itm','البند المالي',u('ik','itLabel'),f.itm)}${opts('ord','حالة أمر الصرف',[...new Set([...all.filter(r=>!fixType||r.src===fixType).map(r=>r.order),...(f.ord?[f.ord]:[])])].sort().map(x=>[x,x]),f.ord)}${opts('pri','أولوية الصرف',[...PRI.map(p=>[p,p]),['high','حرجة أو عالية']],f.pri)}
   <label class="grow"><span>بحث برقم أو اسم (البند، العقد، المقاول، المستحق)</span><input id="q" type="search" value="${esc(f.q)}" placeholder="مثال: 221101 أو اسم البند"></label>${on?`<button class="btn ghost" data-act="clear">مسح التصفية (${on})</button>`:''}</section>`; }

/* ===== الجداول =====
   العمود: k المفتاح، l العنوان، t النوع (txt أو num أو money)، get القيمة للفرز، html العرض، exp قيمة التصدير، c الصنف، x:0 لا يُصدَّر */
const colV=(c,r)=>c.get?c.get(r):r[c.k], isNum=c=>c.t==='money'||c.t==='num';
function sortRows(id,cols,rows,def){ const s=V.sort[id]||def; if(!s) return rows; const c=cols.find(c=>c.k===s.k); if(!c) return rows;
  return [...rows].sort((a,b)=>{ const x=colV(c,a), y=colV(c,b); return s.d*(isNum(c)||typeof x==='number'&&typeof y==='number'?(x??-Infinity)-(y??-Infinity)||0:String(x??'').localeCompare(String(y??''),'ar',{numeric:true})); }); }
function tbl(id,title,cols,rows,opt={}){ cols=cols.filter(Boolean); const s=V.sort[id]||opt.sort, rs=sortRows(id,cols,rows,opt.sort), show=V.more[id]?rs:rs.slice(0,opt.lim||300);
  const fv=(c,v)=>c.t==='money'?fmtS(v):c.t==='num'?fmtN(v):esc(v===''||v===null||v===undefined?'—':v);
  if(!opt.noExp) T.push({id,name:title,cols:cols.filter(c=>c.x!==0),rows:rs});
  const foot=opt.foot?`<tfoot><tr>${cols.map((c,i)=>`<td class="${isNum(c)?'n':''} ${c.c||''}">${i===0?'<b>الإجمالي</b>':opt.foot[c.k]!==undefined?`<b>${fv(c,opt.foot[c.k])}</b>`:''}</td>`).join('')}</tr></tfoot>`:'';
  const th=c=>c.x===0&&!c.get?`<th scope="col" class="${c.c||''}">${c.l}</th>`:`<th scope="col" class="${isNum(c)?'n':''} ${c.c||''}" ${s&&s.k===c.k?`aria-sort="${s.d>0?'ascending':'descending'}"`:''}><button class="sh" data-sort="${id}|${c.k}" ${isNum(c)?'data-num':''}>${c.l}<i>${s&&s.k===c.k?(s.d>0?'▲':'▼'):'↕'}</i></button><span class="po">${c.l}</span></th>`;
  return `<div class="tw ${opt.cls||''}" data-tw="${id}"><table><thead><tr>${cols.map(th).join('')}</tr></thead>
  <tbody>${show.map(r=>`<tr>${cols.map(c=>`<td class="${isNum(c)?'n':''} ${c.c||''}">${c.html?c.html(r):fv(c,colV(c,r))}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${cols.length}" class="muted">لا نتائج ضمن التصفية الحالية.</td></tr>`}</tbody>${foot}</table></div>${rs.length>show.length?`<button class="btn ghost more" data-more="${id}">عرض كل الصفوف (${fmtN(rs.length)})</button>`:''}`; }

/* حقلا الأولوية اليدوية: يُكتبان في D.pri وحده، وتقرأ منه كل الصفحات */
const priSel=(r,name='')=>`<select class="ps ${PRIK[r.pri]}" ${name?`name="${name}"`:`data-pri="${esc(r.key)}"`} aria-label="أولوية الصرف">${PRI.map(p=>`<option ${p===r.pri?'selected':''}>${p}</option>`).join('')}</select>`;
const C={
  uid:{k:'uid',l:'رقم المستحق أو المعرف',t:'txt',html:r=>`<bdi>${esc(r.uid)}</bdi>${r.gen?'<small>معرف تلقائي</small>':''}`,c:'nw id'},
  pri:{k:'pri',l:'أولوية الصرف',t:'txt',get:r=>PRI.indexOf(r.pri),exp:r=>r.pri,html:r=>`${priSel(r)}<span class="po">${chip(r.pri)}</span>`,c:'nw'},
  why:{k:'why',l:'سبب الأولوية',t:'txt',exp:whyT,html:r=>`<input class="wi" data-why="${esc(r.key)}" value="${esc(r.why)}" placeholder="${NOWHY}" maxlength="300" aria-label="سبب الأولوية"><span class="po">${esc(whyT(r))}</span>`,c:'wy'},
  priV:{k:'pri',l:'أولوية الصرف',t:'txt',get:r=>PRI.indexOf(r.pri),exp:r=>r.pri,html:r=>chip(r.pri),c:'nw'},
  whyV:{k:'why',l:'سبب الأولوية',t:'txt',get:whyT},
  type:{k:'type',l:'نوع المستحق',t:'txt',html:r=>tchip(r.src),c:'nw'}, ctr:{k:'contractor',l:'اسم المقاول',t:'txt'}, conNo:{k:'conNo',l:'رقم العقد',t:'txt',html:r=>`<bdi>${esc(r.conNo)}</bdi>`,c:'nw'},
  conRef:{k:'conRef',l:'الرقم المرجعي للعقد',t:'txt',html:r=>`<bdi>${esc(r.conRef||'—')}</bdi>`,c:'nw'}, conName:{k:'conName',l:'اسم العقد',t:'txt'}, item:{k:'itLabel',l:'البند المالي',t:'txt'},
  value:{k:'value',l:'قيمة المستحق (ر.س)',t:'money'}, ord:{k:'order',l:'حالة أمر الصرف',t:'txt'}, date:{k:'date',l:'تاريخ الاعتماد',t:'txt',html:r=>`<bdi>${esc(r.date||'—')}</bdi>`,c:'nw'},
  src:{k:'n',l:'المصدر',t:'txt',get:r=>r.src+(r.added?'~':'')+String(r.added?r.key.split('+')[1]:r.n).padStart(7,'0'),exp:r=>r.added?`${SRCN[r.src]}، إضافة يدوية`:`${SRCN[r.src]}، صف ${r.n}${r.edited?'، معدّل يدويًا':''}`,html:r=>`${SRCN[r.src]}، ${r.added?'إضافة يدوية':'صف '+r.n}${r.edited&&!r.added?'<small>معدّل يدويًا</small>':''}`,c:'nw'},
  act:{k:'act',l:'إجراءات',t:'txt',x:0,html:r=>`<span class="acts"><button class="btn sm ghost" data-ed="${esc(r.key)}">تعديل</button><button class="btn sm ghost danger" data-del="${esc(r.key)}">حذف</button></span>`,c:'nw np'}};
const dateCol=()=>M.recs.some(r=>r.date)&&C.date;
const detailCols=t=>[C.uid,t&&C.type,C.ctr,C.conNo,C.conName,C.item,C.value,C.ord,C.pri,C.why,dateCol(),C.src,C.act];
const claims=(id,title,rs,opt={})=>tbl(id,title,opt.cols||detailCols(1),rs,{foot:{value:sumOf(rs)},cls:'wide',...opt});
/* ملخص الأولوية اليدوية وأسبابها لأي مجموعة (مقاول أو عقد أو بند) */
const grpPri=x=>PRI.map(p=>[p,x.recs.filter(r=>r.pri===p).length]).filter(a=>a[1]);
const grpWhy=x=>[...new Set(x.recs.map(r=>r.why).filter(Boolean))];
const PRC={k:'gp',l:'أولوية الصرف',t:'txt',get:x=>Math.min(...x.recs.map(r=>PRI.indexOf(r.pri))),exp:x=>grpPri(x).map(a=>`${a[0]}: ${a[1]}`).join('، '),html:x=>`<span class="chips">${grpPri(x).map(a=>chip(a[0],a[1])).join('')}</span>`};
const WYC={k:'gw',l:'سبب الأولوية',t:'txt',get:x=>grpWhy(x).join('، ')||NOWHY,html:x=>{ const w=grpWhy(x); return w.length?esc(w.slice(0,3).join('، '))+(w.length>3?`<small>و${w.length-3} غيرها</small>`:''):`<span class="muted">${NOWHY}</span>`; }};
const lnk=(go,t,b)=>`<button class="link" data-go="${J(go)}">${b?`<bdi>${esc(t)}</bdi>`:esc(t)}</button>`;
const nAB=[{k:'nA',l:'بلا سيولة',t:'num'},{k:'nB',l:'بلا أمر صرف',t:'num'}], cN={k:'n',l:'عدد المستحقات',t:'num'}, cS={k:'sum',l:'إجمالي القيمة (ر.س)',t:'money'}, cC={k:'c',l:'عدد العقود',t:'num',get:x=>x.con.size};
const footG=rs=>({n:rs.length,nA:rs.filter(r=>r.src==='A').length,nB:rs.filter(r=>r.src==='B').length,sum:sumOf(rs)}), SUMD={k:'sum',d:-1};
/* من صفحة ملف واحد ينتقل الرابط إلى مستحقات ذلك الملف فقط، حتى يطابق الرقم المعروض */
const goF=(f,src)=>({f:src?{...f,type:src}:f});
const ctrTable=(id,rs,src)=>tbl(id,'تحليل المقاولين',[{k:'l',l:'المقاول',t:'txt',get:x=>x.r0.contractor,html:x=>lnk(goF({ctr:x.k},src),x.r0.contractor)},cC,cN,...(src?[]:nAB),cS,PRC,WYC],agg(rs,'xk'),{sort:SUMD,foot:{...footG(rs),c:counts(rs).con}});
const conTable=(id,rs,src)=>tbl(id,'تحليل العقود',[{k:'l',l:'رقم العقد',t:'txt',get:x=>x.r0.conNo,html:x=>lnk(goF({con:x.k},src),x.r0.conNo,1),c:'nw'},{k:'nm',l:'اسم العقد',t:'txt',get:x=>x.r0.conName},{k:'ct',l:'المقاول',t:'txt',get:x=>[...new Set(x.recs.map(r=>r.contractor))].join('، ')},{k:'it',l:'البند المالي',t:'txt',get:x=>[...new Set(x.recs.map(r=>r.itLabel))].join('، ')},cN,...(src?[]:nAB),cS,{k:'or',l:'حالة أمر الصرف',t:'txt',get:x=>[...x.ord].join('، ')},PRC,WYC],agg(rs,'ck'),{sort:SUMD,foot:footG(rs)});
const itmTable=(id,rs,src)=>tbl(id,'تحليل البنود المالية',[{k:'no',l:'رقم البند',t:'txt',get:x=>x.r0.itNo,html:x=>`<bdi>${esc(x.r0.itNo||'—')}</bdi>`,c:'nw'},{k:'nm',l:'اسم البند',t:'txt',get:x=>x.r0.itName||(x.k==='∅'?'بند غير محدد':'بلا اسم'),html:x=>lnk(goF({itm:x.k},src),x.r0.itName||(x.k==='∅'?'بند غير محدد':'بلا اسم'))},cC,cN,...(src?[]:nAB),cS,PRC,WYC],agg(rs,'ik'),{sort:SUMD,foot:footG(rs)});
const ordTable=(id,rs)=>tbl(id,'حسب حالة أمر الصرف',[{k:'k',l:'حالة أمر الصرف',t:'txt'},cN,cS,PRC],agg(rs,'order'),{sort:SUMD,foot:footG(rs)});
/* قائمة ما حدده المستخدم حرجًا أو عاليًا */
const highList=(id,rs,small)=>{ const h=rs.filter(isHigh).sort(byPri); return h.length?tbl(id,'محددة يدويًا حرجة أو عالية',small?[C.priV,{...C.uid,l:'المستحق وسبب أولويته',html:r=>`<bdi>${esc(r.uid)}</bdi><small>${esc(whyT(r))}</small>`,c:''},{...C.value,l:'القيمة (ر.س)'}]:[C.uid,C.ctr,C.conNo,C.value,C.priV,C.whyV],h,{lim:small?7:15,foot:{value:sumOf(h)}}):none('لم تُحدد مستحقات بأولوية حرجة أو عالية.'); };

/* ===== الرسوم ===== */
const hbars=(rows,w=150)=>{ const mx=Math.max(1e-9,...rows.map(r=>r.v)); return rows.length?`<div class="bars" style="--lw:${w}px">${rows.map(r=>`<button class="bar" data-go="${J(r.go||{})}" data-tip="${esc(r.tip||r.l)}"><span>${esc(r.l)}</span><i class="tr">${(r.seg||[[r.v,r.c||'g']]).map(([v,c])=>`<em class="${c}" style="width:${v/mx*100}%"></em>`).join('')}</i><b><bdi>${r.t}</bdi></b></button>`).join('')}</div>`:none('لا بيانات ضمن التصفية'); };
const legendT=()=>`<div class="legend"><span><i class="sw tA"></i>${TYPES.A}</span><span><i class="sw tB"></i>${TYPES.B}</span></div>`;
function typeSplit(rs){ const a=sumOf(rs.filter(r=>r.src==='A')), b=sumOf(rs.filter(r=>r.src==='B')), t=a+b||1, na=rs.filter(r=>r.src==='A').length, nb=rs.length-na;
  return `<div class="split"><i class="tA" style="width:${a/t*100}%" data-tip="${esc(TYPES.A)}"></i><i class="tB" style="width:${b/t*100}%" data-tip="${esc(TYPES.B)}"></i></div><div class="g g11 tight">${[['A',a,na],['B',b,nb]].map(([s,v,n])=>`<button class="tcard" data-go="${J({f:{type:s}})}"><span><i class="sw t${s}"></i>${TYPES[s]}</span><b>${fmtM(v)} <small>ر.س</small></b><small>${plural(n,CL)}</small></button>`).join('')}</div>`; }
function priBars(rs){ const t=sumOf(rs)||1; return `<div class="bars" style="--lw:110px">${PRI.map(p=>{ const a=rs.filter(r=>r.pri===p), v=sumOf(a); return `<button class="bar" data-go="${J({f:{pri:p}})}" data-tip="${esc(`${p}: ${fmtS(v)} ر.س في ${plural(a.length,CL)}`)}"><span>${chip(p)}</span><i class="tr"><em class="b${PRIK[p]}" style="width:${v/t*100}%"></em></i><b><bdi>${fmtM(v)} · ${fmtN(a.length)}</bdi></b></button>`; }).join('')}</div><p class="muted">القيمة بالريال، ثم عدد المستحقات.</p>`; }

/* ===== الصفحات ===== */
/* قبل رفع أي ملف: الواجهة نفسها بمؤشرات صفرية، دون أي بيانات افتراضية */
const NEEDS=['dash','sum','all','ctr','con','itm','pri'];
const NODATA='لم تُرفع بيانات بعد', FULL={dash:'لوحة المعلومات التنفيذية',sum:'الملخص الموحد للمستحقات',pri:'ترتيب المستحقات حسب أولوية الصرف',upd:'تحديث بيانات المستحقات'};
const eyeOf=t=>FULL[t]||TITLE[t];
function emptyPage(tab){ const body=panel('لا بيانات',`<p>ارفعوا الملفين من صفحة تحديث البيانات لتظهر المؤشرات والرسوم.</p><div class="tools"><button class="btn" data-tab="upd">تحديث البيانات</button></div>`); return tab==='dash'?{...PAGES.dash(),h1:NODATA,body}:{eye:eyeOf(tab),h1:NODATA,body}; }
function fileAnalysis(src){ const R=D.raw[src]; if(!R) return {eye:FILEN[src],h1:`${SRCN[src]} لم يُرفع بعد`,body:panel('لا بيانات',`<p>ارفعوا الملف من صفحة تحديث البيانات.</p><button class="btn" data-tab="upd">تحديث البيانات</button>`)};
  const rs=scoped({type:src}), k=counts(rs), hi=rs.filter(isHigh);
  let body=filters(src)+strip([cell(fmtN(k.it),'البنود المالية','',''),cell(fmtN(k.con),'العقود','',''),cell(fmtN(k.ctr),'المقاولون','',''),cell(fmtN(k.n),src==='B'?'مستحقات لم يصدر لها أمر صرف':'مستحقات بأوامر صرف','',''),cell(bigM(k.v),'إجمالي القيمة (ر.س)',fmtS(k.v),'c-g')]);
  if(src==='B') body+=panel(`محددة يدويًا حرجة أو عالية: ${hi.length}`,highList('urg',rs));
  body+=panel('حسب المقاول',ctrTable('c'+src,rs,src))+panel('حسب البند المالي',itmTable('i'+src,rs,src))+panel('حسب العقد',conTable('k'+src,rs,src))+`<div class="g g11">${panel('حسب حالة أمر الصرف',ordTable('o'+src,rs))}${panel('حسب أولوية الصرف',priBars(rs))}</div>`+panel('الكشف التفصيلي',claims('d'+src,TITLE[src==='A'?'fa':'fb'],rs,{cols:detailCols(0)}),'اختاروا الأولوية واكتبوا سببها من الجدول مباشرة. رتّبوا أي عمود بالضغط على عنوانه.');
  return {eye:`${SRCN[src]}: ${FILEN[src]}`,h1:src==='A'?`${plural(k.n,CL)} بأوامر صرف معتمدة بلا سيولة، بقيمة ${fmtM(k.v)} ريال`:`${plural(k.n,CL)} معتمدة لم يصدر لها أمر صرف، بقيمة ${fmtM(k.v)} ريال`,body}; }
const PAGES={
/* عناوين البطاقات ثابتة بطلب الجهة ولا تُغيَّر */
dash(){ const rs=scoped(), k=counts(rs), a=rs.filter(r=>r.src==='A'), b=rs.filter(r=>r.src==='B'), h=rs.filter(isHigh);
  const top=(key,lab,n)=>agg(rs,key).sort((x,y)=>y.sum-x.sum).slice(0,n), sub=x=>det(plural(x.length,QL)+(k.v>0?` · ${pctT(sumOf(x),k.v)}`:''));
  return {eye:FULL.dash,big:1,h1:`${fmtM(k.v)} ريال في ${plural(k.n,QL)}، منها ${fmtM(sumOf(h))} ريال بأولوية حرجة أو عالية`,
   top:strip([cell(bigV(k.v),'إجمالي قيمة المطالبات (ر.س)',det(`<bdi>${fmtS(k.v)}</bdi>${isEmpty()?'':' ر.س'}`,lenOf(fmtS(k.v))),'c-g',{tab:'all'}),cell(bigN(k.n,QL),'إجمالي عدد المطالبات','','c-g',{tab:'all'}),cell(bigN(k.con,CN),'عدد العقود','','c-g',{tab:'con'}),cell(bigN(k.ctr,CT),'عدد المقاولين','','c-g',{tab:'ctr'}),
     cell(bigV(sumOf(a)),'أوامر صرف بلا سيولة (ر.س)',sub(a),'c-A',{f:{type:'A'}}),cell(bigV(sumOf(b)),'معتمدة بلا أوامر صرف (ر.س)',sub(b),'c-B',{f:{type:'B'}}),cell(bigV(sumOf(h)),'ذات أولوية حرجة أو عالية (ر.س)',sub(h),'c-p1',{tab:'pri',f:{pri:'high'}})]),
   body:filters()+`<div class="g g11">${panel('قيمة المطالبات حسب نوع المطالبة',typeSplit(rs))}${panel('توزيع المطالبات حسب أولوية الصرف',priBars(rs))}</div>
   <div class="g g11">${panel('قيمة المطالبات حسب المقاول',legendT()+hbars(top('xk','contractor',10).map(x=>({l:x.r0.contractor,v:x.sum,t:fmtM(x.sum),seg:[[x.A,'tA'],[x.B,'tB']],tip:`${x.r0.contractor}: ${fmtS(x.sum)} ر.س في ${plural(x.n,QL)}`,go:{f:{ctr:x.k}}}))),'أعلى 10 مقاولين بالريال.')}${panel('عدد المطالبات حسب البند المالي',hbars(agg(rs,'ik').sort((x,y)=>y.n-x.n).slice(0,10).map(x=>({l:x.r0.itLabel,v:x.n,t:fmtN(x.n),c:'nv',tip:`${x.r0.itLabel}: ${plural(x.n,QL)} بقيمة ${fmtS(x.sum)} ر.س`,go:{f:{itm:x.k}}})),220),'أعلى 10 بنود بالعدد.')}</div>
   <div class="g g11">${panel('أعلى 10 عقود من حيث قيمة المطالبات',hbars(top('ck','conNo',10).map(x=>({l:`${x.r0.conNo} ${x.r0.conName}`,v:x.sum,t:fmtM(x.sum),seg:[[x.A,'tA'],[x.B,'tB']],tip:`${x.r0.conName}، ${x.r0.contractor}: ${fmtS(x.sum)} ر.س`,go:{f:{con:x.k}}})),220))}${panel('محددة يدويًا حرجة أو عالية',highList('hd',rs,1),'الأولوية وسببها كما حددهما المستخدم.')}</div>`}; },
sum(){ const rs=scoped(), k=counts(rs), byT=['A','B'].map(s=>({s,recs:rs.filter(r=>r.src===s),...counts(rs.filter(r=>r.src===s))}));
  const pt=PRI.map(p=>{ const a=rs.filter(r=>r.pri===p), A=a.filter(r=>r.src==='A'), B=a.filter(r=>r.src==='B'); return {p,recs:a,nA:A.length,vA:sumOf(A),nB:B.length,vB:sumOf(B),n:a.length,v:sumOf(a)}; });
  return {eye:FULL.sum,h1:`${plural(k.n,CL)} لدى ${plural(k.ctr,CT)} في ${plural(k.con,CN)}`,
   body:filters()+panel('حسب نوع المستحق',tbl('st','حسب نوع المستحق',[{k:'s',l:'نوع المستحق',t:'txt',get:x=>TYPES[x.s],html:x=>`<span class="sw t${x.s}"></span> ${TYPES[x.s]}`},{k:'n',l:'عدد المستحقات',t:'num'},{k:'con',l:'العقود',t:'num'},{k:'ctr',l:'المقاولون',t:'num'},{k:'it',l:'البنود',t:'num'},{k:'v',l:'إجمالي القيمة (ر.س)',t:'money'},{...PRC,get:x=>x.s}],byT,{foot:k}),'العقود والمقاولون في الإجمالي يُعدّون مرة واحدة وإن ظهروا في الملفين.')+
   panel('أولوية الصرف حسب نوع المستحق',tbl('sp','أولوية الصرف حسب النوع',[{k:'p',l:'الأولوية',t:'txt',get:x=>PRI.indexOf(x.p),exp:x=>x.p,html:x=>chip(x.p)},{k:'nA',l:'عدد بلا سيولة',t:'num'},{k:'vA',l:'قيمة بلا سيولة (ر.س)',t:'money'},{k:'nB',l:'عدد بلا أمر صرف',t:'num'},{k:'vB',l:'قيمة بلا أمر صرف (ر.س)',t:'money'},{k:'n',l:'العدد',t:'num'},{k:'v',l:'القيمة (ر.س)',t:'money'},WYC],pt,{foot:{nA:byT[0].n,vA:byT[0].v,nB:byT[1].n,vB:byT[1].v,n:k.n,v:k.v}}))+
   panel('حسب حالة أمر الصرف',ordTable('so',rs))}; },
all(){ const rs=scoped(); return {eye:TITLE.all,h1:`${plural(rs.length,CL)} بقيمة ${fmtM(sumOf(rs))} ريال`,sub:'الملفان معًا، مع نوع المستحق ومصدره وأولوية الصرف وسببها.',
   body:filters()+`<div class="tools"><button class="btn" data-act="addClaim">إضافة مستحق</button><button class="btn ghost" data-act="expPage">تصدير الكشف المعروض إلى إكسل</button><span class="muted">يُصدَّر ما يطابق التصفية الحالية فقط. التعديل والحذف لا يغيّران البيانات الأصلية.</span></div>`+panel('الكشف التفصيلي',claims('all','تفاصيل المستحقات',rs),'اختاروا الأولوية واكتبوا سببها من الجدول مباشرة، وتُحفظ فورًا.')}; },
fa(){ return fileAnalysis('A'); }, fb(){ return fileAnalysis('B'); },
ctr(){ const rs=scoped(), g=agg(rs,'xk').filter(x=>x.k!=='∅').sort((a,b)=>b.sum-a.sum), t=g[0];
  return {eye:TITLE.ctr,h1:t?`${esc(t.r0.contractor)} الأعلى قيمة: ${fmtM(t.sum)} ريال في ${plural(t.n,CL)}`:'لا مقاولين ضمن التصفية',body:filters()+panel(`المقاولون: ${fmtN(g.length)}`,ctrTable('ctr',rs),'اضغطوا الاسم لتصفية بقية الصفحات عليه.')}; },
con(){ const rs=scoped(), g=agg(rs,'ck').filter(x=>x.k!=='∅'); return {eye:TITLE.con,h1:`${plural(g.length,CN)}، أعلاها ${g.length?fmtM(Math.max(...g.map(x=>x.sum))):0} ريال`,body:filters()+panel('العقود',conTable('con',rs),'الرقم المرجعي للعقد في الملف الأول ورقم العقد في الملف الثاني يُعاملان معرفًا واحدًا بعد توحيد الصيغة.')}; },
itm(){ const rs=scoped(), g=agg(rs,'ik').filter(x=>x.k!=='∅'); return {eye:TITLE.itm,h1:`${plural(g.length,CI)} عليها مستحقات بقيمة ${fmtM(sumOf(rs))} ريال`,body:filters()+panel('البنود المالية',itmTable('itm',rs),'يُربط رقم البند باسمه من الملف الأول ومن قاموس البنود في الإعدادات، فيُجمع البند المكتوب مرة رقمًا ومرة اسمًا في صف واحد.')}; },
pri(){ const rs=scoped().sort(byPri); return {eye:FULL.pri,h1:`${plural(rs.filter(r=>r.pri==='حرجة').length,CL)} حرجة، و${plural(rs.filter(r=>r.pri==='عالية').length,CL)} عالية`,sub:'ترتيب للعرض حسب التصنيف الذي يحدده المستخدم يدويًا.',
   body:filters()+strip(PRI.map(p=>{const a=rs.filter(r=>r.pri===p);return cell(fmtN(a.length),chip(p),fmtM(sumOf(a))+' ر.س','',{tab:'pri',f:{pri:p}});}))+panel('الترتيب',claims('pri','ترتيب أولوية الصرف',rs,{cols:[C.pri,C.why,C.uid,C.type,C.ctr,C.conNo,C.conRef,C.item,C.value,dateCol()]}))}; },
upd(){ const card=src=>{ const R=D.raw[src], rs=M.recs.filter(r=>r.src===src);
    return `<section class="panel up"><header><h2>${SRCN[src]}: ${FILEN[src]}</h2><p>${TYPES[src]}</p></header>${R?`<dl class="facts in"><div><dt>الملف</dt><dd>${esc(R.file)}</dd></div><div><dt>الصفوف</dt><dd>${fmtN(R.rows.length)}</dd></div><div><dt>الأعمدة</dt><dd>${fmtN(R.head.length)}</dd></div><div><dt>الإجمالي (ر.س)</dt><dd>${fmtS(sumOf(rs))}</dd></div><div><dt>صف العناوين</dt><dd>${R.hrow}</dd></div><div><dt>وقت الرفع</dt><dd>${fmtDT(R.at)}</dd></div></dl>${M.skip[src]?none(`${plural(M.skip[src],CR)} إجمالي في الملف لا يُحسب مستحقًا.`):''}`:'<p class="flag">لم يُرفع هذا الملف بعد.</p>'}
     <div class="tools"><label class="btn">رفع ملف إكسل<input type="file" accept=".xlsx" data-up="${src}"></label><button class="btn ghost" data-tpl="${src}">تنزيل قالب فارغ</button>${D.prev[src]!==undefined?`<button class="btn ghost" data-undo="${src}">إلغاء آخر تحديث</button>`:''}</div></section>`; };
  const ps=['A','B'].filter(s=>V.pend[s]), miss=s=>FIELDS[s].filter(f=>f[2]&&!(V.pend[s].map[f[0]]>=0));
  const pv=ps.map(s=>{ const {raw:R,map}=V.pend[s], P=planSwap(D,s,R,map), ms=miss(s), pn=P.kept+P.lost.length, nn=P.news.filter(r=>r.fp!==NOPRI).length, sk=R.rows.length-P.news.length;
    const pairT=ms.length?`<div class="flag">أعمدة لم يُتعرف عليها. اختاروا العمود المقابل:<div class="tools">${ms.map(([k,l])=>`<label class="fld">${l}<select data-pmap="${s}|${k}"><option value="-1">اختاروا العمود</option>${R.head.map((h,i)=>`<option value="${i}">${esc(h||`عمود ${i+1}`)}</option>`).join('')}</select></label>`).join('')}</div></div>`:'';
    const notes=[sk?`${plural(sk,CR)} إجمالي لا يُحسب مستحقًا.`:'',pn?`تُنقل الأولوية اليدوية إلى ${plural(P.kept,CL)} من ${fmtN(pn)}.`:'',P.lost.length?`لم يُعثر في الملف الجديد على: ${P.lost.slice(0,15).map(r=>`<bdi>${esc(r.uid)}</bdi>`).join('، ')}${P.lost.length>15?'…':''}.`:'',P.add.length?`تبقى ${plural(P.add.length,CL)} مضافة يدويًا.`:'',nn?`في الملف أولوية مكتوبة لعدد ${plural(nn,CL)}.`:''].filter(Boolean);
    return `<div class="pvw"><h3>${SRCN[s]}: <bdi>${esc(R.file)}</bdi></h3><p>${plural(R.rows.length,CR)}، ${plural(R.head.length,CO)}، بإجمالي ${fmtS(sumOf(P.news))} ر.س</p>${pairT}${notes.length?`<ul class="plain">${notes.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}<div class="tw"><table><thead><tr>${R.head.map((h,i)=>`<th scope="col">${esc(h||`عمود ${i+1}`)}</th>`).join('')}</tr></thead><tbody>${R.rows.slice(0,8).map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${R.rows.length>8?none(`أول 8 صفوف من ${fmtN(R.rows.length)}.`):''}</div>`; }).join('');
  return {eye:FULL.upd,h1:isEmpty()?'لم تُرفع بيانات بعد: ارفعوا الملفين لعرض بياناتكم':`آخر تحديث للبيانات: ${fmtDT(D.updated)}`,sub:'يُقرأ الملف داخل المتصفح على هذا الجهاز، ولا يُرسل إلى أي مكان.',
   body:(ps.length?panel('معاينة قبل الاعتماد',pv+`<div class="tools"><button class="btn" data-act="approve" ${ps.some(s=>miss(s).length)?'disabled':''}>اعتماد وتحديث التحليل</button><button class="btn ghost" data-act="cancelPend">إلغاء</button></div>`,'لم تتغير البيانات الحالية بعد.'):'')+
   `<div class="g g11">${card('A')}${card('B')}</div>`+panel('خطوات التحديث',`<ol class="steps2"><li>صدّروا الملفين من النظام بصيغة xlsx، بنفس الأعمدة المعتادة. لا يهم وجود صف عنوان فوق العناوين.</li><li>اضغطوا «رفع ملف إكسل» في خانة كل ملف، ثم راجعوا المعاينة.</li><li>إذا تغير اسم عمود إلزامي، اختاروا العمود المقابل من المعاينة.</li><li>اضغطوا «اعتماد وتحديث التحليل»، فتتحدث المؤشرات والرسوم والجداول.</li><li>لنقل البيانات إلى جهاز آخر، صدّروا نسخة مشاركة وافتحوها هناك.</li></ol>`)+
   editsPanel()+`<div class="g g11">${panel('التصدير والطباعة',`<div class="tools"><button class="btn" data-act="expAll">تصدير المصنف الكامل إلى إكسل</button><button class="btn ghost" data-act="csvAll">تصدير الكشف الموحد CSV</button><button class="btn ghost" data-act="printDash">طباعة لوحة المعلومات أو حفظها PDF</button></div><p class="muted">يضم المصنف الكشف الموحد والتحليلات وأولوية الصرف اليدوية وسببها، والبيانات الأصلية كما هي في ورقتين مستقلتين.</p>`)}${panel('الحفظ والمشاركة',saveBox())}</div>`}; },
raw(src){ const R=D.raw[src]; if(!R) return {eye:`البيانات الأصلية ل${SRCN[src]}`,h1:'لم يُرفع الملف بعد',body:panel('لا بيانات','<button class="btn" data-tab="upd">تحديث البيانات</button>')};
  const rows=R.rows.map((r,j)=>({n:R.rn[j],r,m:M.byKey.get(src+':'+R.rn[j])}));
  return {eye:`البيانات الأصلية ل${SRCN[src]}: ${FILEN[src]}`,h1:`${plural(R.rows.length,CR)} كما وردت في الملف، دون أي تعديل`,sub:`الملف: ${esc(R.file)}، الورقة: ${esc(R.sheet)}${R.title.length?`، العنوان: ${esc(R.title.join(' / '))}`:''}.`,
   body:panel('البيانات الأصلية',tbl('raw'+src,TITLE[src==='A'?'ra':'rb'],[{k:'n',l:'صف الملف',t:'num'},...R.head.map((h,i)=>({k:'c'+i,l:esc(h||`عمود ${i+1}`),le:h||`عمود ${i+1}`,t:'txt',get:x=>x.r[i]})),{k:'mp',l:'أولوية الصرف (يدوية)',t:'txt',get:x=>x.m?PRI.indexOf(x.m.pri):9,exp:x=>x.m?x.m.pri:'',html:x=>x.m?chip(x.m.pri):'—'},{k:'mw',l:'سبب الأولوية (يدوي)',t:'txt',get:x=>x.m?whyT(x.m):''}],rows,{lim:500}),'هذه الورقة للعرض فقط. آخر عمودين من تحديد المستخدم وليسا من الملف.')}; },
ra(){ return PAGES.raw('A'); }, rb(){ return PAGES.raw('B'); },
set(){ const mapT=src=>{ const R=D.raw[src]; if(!R) return none('ارفعوا الملف أولًا لربط أعمدته.'); const m=D.map[src]||{};
    return `<div class="tw"><table><thead><tr><th scope="col">الحقل المعتمد</th><th scope="col">إلزامي</th><th scope="col">العمود في الملف</th><th scope="col">مثال من أول صف</th></tr></thead><tbody>${FIELDS[src].map(([k,l,req])=>`<tr><td><b>${l}</b></td><td>${req?'نعم':'لا'}</td><td><select data-map="${src}|${k}"><option value="-1">غير مربوط</option>${R.head.map((h,i)=>`<option value="${i}" ${m[k]===i?'selected':''}>${esc(h||`عمود ${i+1}`)}</option>`).join('')}</select></td><td><bdi>${m[k]>=0?esc(R.rows[0]?.[m[k]]):'—'}</bdi></td></tr>`).join('')}</tbody></table></div><div class="tools"><button class="btn ghost" data-remap="${src}">إعادة الربط التلقائي</button></div>`; };
  return {eye:TITLE.set,h1:'ربط الأعمدة وقاموس البنود',sub:'كل تعديل هنا يُطبق فورًا على كل الصفحات، ويُحفظ على هذا الجهاز.',
   body:`<div class="g">${panel(`ربط أعمدة ${SRCN.A}`,mapT('A'),FILEN.A)}${panel(`ربط أعمدة ${SRCN.B}`,mapT('B'),FILEN.B)}</div>`+
   panel('قاموس البنود المالية',`<p class="muted">يُبنى تلقائيًا من رقم البند واسمه في الملف الأول. أضيفوا هنا ما لا يظهر فيه، بصيغة: الرقم | الاسم، سطرًا لكل بند.</p><textarea id="dict" rows="5" placeholder="رقم البند | اسم البند">${esc((D.set.items||[]).map(p=>`${p.no} | ${p.name}`).join('\n'))}</textarea><div class="tools"><button class="btn" data-act="dict">حفظ القاموس</button></div>`)}; },
ver(){ return {eye:TITLE.ver,h1:`الإصدار ${VER}، بتاريخ ${fmtD(VDATE)}`,body:panel('الإصدارات',tbl('ver','الإصدارات',[{k:'v',l:'الإصدار',t:'txt',get:x=>x[0]},{k:'d',l:'التاريخ',t:'txt',get:x=>x[1],html:x=>fmtD(x[1]),c:'nw'},{k:'t',l:'المحتوى',t:'txt',get:x=>x[2]}],VERSIONS))+panel('سجل تحديث البيانات',D.log.length?tbl('log','سجل التحديث',[{k:'t',l:'الوقت',t:'txt',html:x=>fmtDT(x.t),c:'nw'},{k:'src',l:'الملف',t:'txt',get:x=>SRCN[x.src]||'—'},{k:'a',l:'العملية',t:'txt'},{k:'f',l:'التفاصيل',t:'txt'},{k:'n',l:'الصفوف',t:'num'},{k:'v',l:'الإجمالي (ر.س)',t:'money',get:x=>x.v===''?null:x.v}],D.log,{sort:{k:'t',d:-1}}):none('لا عمليات بعد.'))}; },
guide(){ const ol=a=>`<ol class="steps2">${a.map(x=>`<li>${x}</li>`).join('')}</ol>`; return {eye:TITLE.guide,h1:'كيف تستخدمون النظام وتحدّثونه',body:`<div class="g g11">${panel('رفع الملفين وتحديث البيانات',ol(['افتحوا <b>تحديث البيانات</b>.','ارفعوا كل ملف في خانته بصيغة <b>xlsx</b>.','راجعوا المعاينة. إن لم يُتعرف على عمود إلزامي، اختاروه من القائمة.','اضغطوا <b>اعتماد وتحديث التحليل</b>.','للرجوع عن ملف: <b>إلغاء آخر تحديث</b>.']))}${panel('تحديد أولوية الصرف يدويًا',ol(['افتحوا <b>تفاصيل المستحقات</b> أو صفحة أي من الملفين أو صفحة ترتيب الأولوية.','اختاروا الأولوية من القائمة في صف المستحق.','اكتبوا السبب في الحقل المجاور ثم اضغطوا Enter.','تُحفظ القيمة فورًا وتظهر في كل الصفحات والتصدير.','للمسح: اختاروا «غير محددة» وامسحوا السبب، أو استخدموا «تراجع» من صفحة التحديث.']))}
   ${panel('نقل النظام والبيانات إلى جهاز آخر',ol(['من <b>تحديث البيانات</b> اضغطوا <b>تصدير نسخة مشاركة كاملة</b>.','انقلوا الملف إلى الجهاز الآخر وافتحوه بنقرة مزدوجة. تظهر البيانات والأولويات فورًا.','واصلوا التعديل هناك، ثم اضغطوا <b>تصدير نسخة محدثة</b> وأرسلوا الملف الجديد.','لمن يعمل على نسخته الحالية: <b>استيراد نسخة مشاركة</b>. الاستيراد يستبدل البيانات ولا يدمجها.']))}${panel('الإضافة والتعديل والحذف',ol(['من <b>تفاصيل المستحقات</b> استخدموا «إضافة مستحق» أو «تعديل» أو «حذف».','«حفظ» يعتمد التعديل، و«إلغاء» يتركه.','الملف الأصلي لا يتغير، ويمكن التراجع من صفحة التحديث.']))}${panel('التصدير والطباعة',ol(['من <b>تحديث البيانات</b> صدّروا المصنف الكامل أو ملف CSV.','من <b>تفاصيل المستحقات</b> صدّروا الكشف المعروض حسب التصفية الحالية.','لملف PDF: اضغطوا «طباعة لوحة المعلومات» ثم اختاروا «حفظ كـ PDF».']))}</div>`+
   panel('عند رفع نسخة أحدث من الملف',`<ul class="plain"><li>تنتقل الأولوية وسببها إلى المستحق نفسه بمطابقة رقمه، وإن لم يوجد رقم فبالعقد والمقاول والقيمة معًا.</li><li>ما تعذرت مطابقته تظهر أرقامه في المعاينة قبل الاعتماد.</li><li>إن كانت الأولوية مكتوبة في الملف ومحددة هنا أيضًا، يُعتمد ما حُدد هنا.</li></ul>`)+
   panel('الخصوصية والحفظ',`<ul class="plain"><li>تعمل الصفحة دون إنترنت، ولا تُرسل أي بيانات خارج الجهاز.</li><li>تُحفظ البيانات في متصفح هذا الجهاز. صدّروا نسخة احتياطية قبل نقل الملف أو مسح بيانات المتصفح.</li><li>نسخة المشاركة تحمل البيانات داخل الملف، ومن يحصل عليه يستطيع قراءتها.</li></ul>`)}; }
};
