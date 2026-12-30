#!/usr/bin/env python3
"""اختبار شامل في متصفح كروم دون واجهة، على المشروع وعلى نسخة الملف الواحد.
المتطلبات: pip install playwright openpyxl  ثم  playwright install chromium  (أو ضبط CHROME على مسار كروم المثبت)
التشغيل: python3 tests/test_app.py"""
import csv, hashlib, http.server, json, os, re, shutil, sys, tempfile, threading, urllib.request, zipfile, openpyxl
from concurrent.futures import ProcessPoolExecutor
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
X=json.load(open(os.path.join(R,'tests','expected.json'),encoding='utf8')); TOT=round(X['A']+X['B'],2)
A=os.path.join(R,'samples','عينة_الملف_الأول_أوامر_صرف_بلا_سيولة.xlsx'); B=os.path.join(R,'samples','عينة_الملف_الثاني_المطالبات_المعتمدة.xlsx'); BR=os.path.join(R,'tests','عينة_عمود_معاد_تسميته.xlsx')
PAGES=['dash','sum','all','fa','fb','ctr','con','itm','pri','upd','ra','rb','set','ver','guide']
BANNED=['الأوزان','الوزن','درجة الأولوية','درجات','النقاط','المعايير','المعيار','التقييم','الحصة','متوسط المطالبة','متوسط المستحق','متوسط القيمة','جودة البيانات','مطابقة الإجماليات','القيمة المحسوبة','القيمة الأصلية','تنبيه','الأخطاء','مدة الانتظار','المخطط الزمني','90 يوم','الإدارة أو الجهة','مطالبات متراكمة','قيمة مرتفعة','الذكاء الاصطناعي','undefined','NaN','افتراضية']
SUM="r2(sumOf(M.recs))"
class S:
    """جلسة متصفح مع مساعدات"""
    def __init__(s,pw,url):
        s.b=pw.chromium.launch(**({'executable_path':os.environ['CHROME']} if os.environ.get('CHROME') else {})); s.c=s.b.new_context(accept_downloads=True); s.lines=[]; s.fails=[]; s.er=[]; s.req=[]; s.url=url; s.tmp=tempfile.mkdtemp(); s.base=url.split('/index')[0]; s.open()
    def open(s):
        p=s.p=s.c.new_page(); p.set_default_timeout(8000); p.on('pageerror',lambda e:s.er.append(str(e))); p.on('console',lambda m:s.er.append(m.text) if m.type=='error' else None); p.on('dialog',lambda d:d.accept())
        p.on('request',lambda r:s.req.append(r.url) if not r.url.startswith(('file:','data:','blob:')) else None); p.goto(s.url)
    def ok(s,n,a,b=True): s.lines.append(('نجح ' if a==b else 'فشل ')+n+('' if a==b else f': {a} != {b}')); a==b or s.fails.append(n)
    def ev(s,x,*a): return s.p.evaluate(x,*a)
    def go(s,t): s.ev(f"go('{t}')")
    def pend(s,src,f):
        s.go('upd'); s.p.set_input_files(f'[data-up={src}]',f); s.p.wait_for_selector('.pvw')
    def up(s,src,f): s.pend(src,f); s.p.click('[data-act=approve]')
    def both(s): s.up('A',A); s.up('B',B)
    def dl(s,sel):
        with s.p.expect_download() as d: s.p.click(sel)
        f=os.path.join(s.tmp,str(len(os.listdir(s.tmp)))+'_'+d.value.suggested_filename); d.value.save_as(f); return f
    def setp(s,key,p,w):
        s.p.select_option(f'[data-pri="{key}"]',p); i=s.p.locator(f'[data-why="{key}"]'); i.fill(w); i.press('Enter')
    def end(s): s.ok('لا أخطاء في الصفحة',s.er,[]); s.ok('لا اتصال بأي خادم خارجي',s.req,[]); s.b.close(); return s.lines,s.fails
def variant(tmp,name,src,edit):
    wb=openpyxl.load_workbook(src); ws=wb.active; key='قيمة أمر الصرف' if src==A else 'قيمة المطالبة'; h=next(c.row for row in ws.iter_rows() for c in row if c.value and str(c.value).strip()==key)
    col={str(c.value).strip():c.column for c in ws[h] if c.value}; edit(ws,h,col); f=os.path.join(tmp,name+'.xlsx'); wb.save(f); return f

HEADS=['إجمالي قيمة المطالبات (ر.س)','إجمالي عدد المطالبات','عدد العقود','عدد المقاولين','أوامر صرف بلا سيولة (ر.س)','معتمدة بلا أوامر صرف (ر.س)','ذات أولوية حرجة أو عالية (ر.س)'] # ثابتة بطلب الجهة
LOOK="""()=>{const c=(q,...k)=>{const e=document.querySelector(q);if(!e)return [q,null];const x=getComputedStyle(e);return [q,...k.map(y=>x[y])]};go('dash');
 return [c('body','backgroundColor','fontSize','direction'),c('.rail','backgroundColor','width'),c('.logo','backgroundColor','borderBottomColor'),c('#nav [aria-current]','backgroundColor','color','fontSize'),c('#band','backgroundColor','backgroundSize','borderBottomColor','paddingTop'),c('.pt0','display'),c('h1','fontSize','color','fontWeight'),c('.strip','gridTemplateColumns','borderRadius'),c('.kc','backgroundColor'),c('#band .kc b','fontSize','color'),c('.panel','backgroundColor','borderRadius','paddingTop'),c('.foot img','display'),getComputedStyle(document.querySelector('#band')).backgroundImage.length>20,[...document.querySelectorAll('#band .kc')].map(e=>Math.round(e.getBoundingClientRect().x)).every((x,i,a)=>!i||x<a[i-1])]}"""
LOOKREF=[['body','rgb(243, 245, 246)','15px','rtl'],['.rail','rgb(48, 65, 90)','262px'],['.logo','rgb(255, 255, 255)','rgb(147, 192, 69)'],['#nav [aria-current]','rgb(255, 255, 255)','rgb(48, 65, 90)','14.5px'],['#band','rgb(58, 86, 93)','cover','rgb(147, 192, 69)','26px'],['.pt0','block'],['h1','33px','rgb(255, 255, 255)','700'],None,['.kc','rgb(255, 255, 255)'],['#band .kc b','30px','rgb(4, 118, 74)'],['.panel','rgb(255, 255, 255)','4px','22px'],['.foot img','block'],True,True]
def look(s,p,n):
    """يطابق مرجع التصميم الثابت. لا تُعدَّل القيم إلا بطلب صريح من المستخدم"""
    a=p.evaluate(LOOK); s.ok(n,[x for i,x in enumerate(a) if i!=7 and x!=LOOKREF[i]],[]); s.ok(n+': سبع بطاقات في صف واحد',len(a[7][1].split()),7)
def pages(s):
    """المحتوى والممنوعات والمؤشرات"""
    p=s.p; s.ok('الفتح الأول بلا أي بيانات',s.ev('[M.recs.length,D.raw.A,D.raw.B,typeof demoRaw]'),[0,None,None,'undefined'])
    for t in PAGES: s.go(t); s.ok(f'صفحة {t} قبل الرفع ليست فارغة',len(p.inner_text('#main'))>15)
    s.ok('ملفات التصميم لم تتغير',[l.split()[1] for l in open(os.path.join(R,'tests','design.sha256')) if hashlib.sha256(open(os.path.join(R,l.split()[1]),'rb').read()).hexdigest()!=l.split()[0]],[])
    s.go('dash'); s.ok('عناوين اللوحة الثابتة دون بيانات',[p.locator('#band .kc>span').all_inner_texts(),p.locator('#band .kc small').all_inner_texts(),p.inner_text('#band .eb>span')],[HEADS,['0.00','\xa0','\xa0','\xa0','0 مطالبة','0 مطالبة','0 مطالبة'],'لوحة المعلومات التنفيذية'])
    look(s,p,'التصميم دون بيانات'); s.ok('حالة عدم وجود بيانات',[p.inner_text('h1'),p.locator('#band .nm').all_inner_texts(),p.is_visible('#demo'),p.inner_text('#demo')],['لم تُرفع بيانات بعد',['0']*7,True,'لم تُرفع بيانات بعد. ارفعوا ملفيكم من صفحة «تحديث البيانات».'])
    s.both(); bad=[]; look(s,p,'التصميم بعد رفع البيانات')
    for t in PAGES:
        s.go(t); x=p.inner_text('body'); bad+=[(t,w) for w in BANNED if w in x]
        s.ok(f'صفحة {t} بعد الرفع',len(p.inner_text('#main'))>100 and p.locator('h1').inner_text()!='')
    s.ok('لا أوزان ولا درجات ولا حصة ولا متوسط ولا جودة بيانات ولا ملاحظات ملغاة',bad,[])
    src=''.join(open(os.path.join(R,'js',f),encoding='utf8').read() for f in os.listdir(os.path.join(R,'js')))
    s.ok('لا بقايا للتقييم في الكود',[w for w in ['score','CRIT','DEFSET','minW','LEVEL','.pts','avg','PAGES.qa','checks'] if w in src],[])
    s.ok('القائمة 15 صفحة دون شارات',[s.ev("[...document.querySelectorAll('#nav [data-tab]')].map(b=>b.dataset.tab)"),p.locator('#nav i').count()],[PAGES,0])
    s.ok('كل روابط الصفحات صالحة',s.ev("PAGES_=>{const bad=[];for(const t of PAGES_){go(t);document.querySelectorAll('[data-tab],[data-go],[data-act]').forEach(e=>{const d=e.dataset,g=d.go?JSON.parse(d.go):{};if(d.tab&&!PAGES[d.tab]||g.tab&&!PAGES[g.tab]||d.act&&!ACT[d.act])bad.push(t+e.outerHTML.slice(0,80))})}return bad}",PAGES),[])
    s.ok('الأولوية غير محددة للجميع بعد الرفع',s.ev("M.recs.every(r=>r.pri==='غير محددة'&&r.why==='')"))
    s.go('all'); s.ok('السبب الفارغ يظهر «غير محدد»',p.get_attribute('.wi','placeholder'),'غير محدد')
    s.ok('الإجماليات تطابق حسابًا مستقلًا',[s.ev(SUM),s.ev("r2(sumOf(M.recs.filter(r=>r.src==='A')))"),s.ev("r2(sumOf(M.recs.filter(r=>r.src==='B')))")],[TOT,X['A'],X['B']])
    s.ok('المقاولون',s.ev("Object.fromEntries(agg(M.recs,'xk').map(g=>[g.r0.contractor,r2(g.sum)]))"),X['ctr'])
    s.ok('البنود رقمًا واسمًا',s.ev("Object.fromEntries(agg(M.recs,'ik').map(g=>[g.r0.itNo,r2(g.sum)]))"),X['it'])
    s.ok('العقود',s.ev("Object.fromEntries(agg(M.recs,'ck').map(g=>[g.r0.conNo,g.n]))"),X['con'])
    s.go('dash'); k=p.locator('#band .kc').all_inner_texts(); s.ok('سبع بطاقات وستة مربعات',[len(k),p.locator('#main .panel').count()],[7,6])
    s.ok('البطاقات من البيانات',[f'{TOT:,.2f}' in k[0],str(X['n']) in k[1],str(X['ncon']) in k[2],str(X['nctr']) in k[3],'40' in k[4],'55' in k[5]],[True]*6)
    s.ok('كل بطاقة تفتح التفاصيل',p.locator('#band button.kc[data-go]').count(),7)
    s.ok('تسميات البطاقات',p.locator('#band .kc>span').all_inner_texts(),HEADS)
    s.ok('صيغة الأرقام والنسب',[k[4].split('\n')[-1],s.ev("[1,2,3,11,57,86,100,152,211].map(n=>plural(n,CL))")],['40 مطالبة · 38.1%',['مستحق واحد','مستحقان','3 مستحقات','11 مستحقاً','57 مستحقاً','86 مستحقاً','100 مستحق','152 مستحقاً','211 مستحقاً']])
    READ="""()=>{const bad=[];for(const c of document.querySelectorAll('#band .kc')){const r=c.getBoundingClientRect();let prev=-1e9;for(const e of c.querySelectorAll('.nm,.u,:scope>span,.dt')){const g=document.createRange();g.selectNodeContents(e);const q=[...g.getClientRects()],x=Math.min(...q.map(a=>a.left)),y=Math.max(...q.map(a=>a.right)),t=Math.min(...q.map(a=>a.top)),b=Math.max(...q.map(a=>a.bottom));if(x<r.left+4||y>r.right-4||b>r.bottom||t<prev-6||parseFloat(getComputedStyle(e).fontSize)<(e.className==='dt'?11:15))bad.push([innerWidth,e.className,e.textContent,Math.round(x-r.left),Math.round(r.right-y),Math.round(t-prev)]);prev=b}
      for(const b of c.querySelectorAll('.dt bdi[dir=ltr]')){const n=b.firstChild,g=document.createRange(),z=n.length;g.setStart(n,z-1);g.setEnd(n,z);const p=g.getBoundingClientRect().left;g.setStart(n,0);g.setEnd(n,1);if(p<=g.getBoundingClientRect().left)bad.push(['نسبة منعكسة',b.textContent])}}
      for(const e of document.querySelectorAll('#band h1,#band .eb>span,#band .meta i'))if(e.scrollWidth>e.clientWidth+1)bad.push([innerWidth,e.textContent]);return bad}"""
    # القيم الكبيرة تُختبر أيضًا: مئات الملايين وآلاف الملايين
    for f in (1,4.4768,125):
        s.ev(f"M.recs.forEach(r=>{{r.v0=r.v0??r.value;r.value=r.v0*{f}}});go('dash')")
        for w in (1920,1440,1280,1180,1024,820,600,390,340): p.set_viewport_size({'width':w,'height':900}); s.ok(f'نصوص البطاقات بعرض {w} ومعامل {f}: لا قص ولا تداخل ولا انعكاس',p.evaluate(READ),[])
    s.ev("recompute();go('dash')"); p.set_viewport_size({'width':1280,'height':720})
    foot={}
    for t,i in [('all','all'),('ctr','ctr'),('con','con'),('itm','itm'),('sum','st')]: s.go(t); foot[t]=p.inner_text(f'[data-tw={i}] tfoot')
    s.ok('البطاقات تطابق إجماليات الجداول',[t for t,x in foot.items() if f'{TOT:,.2f}' not in x],[])
    for w in (1024,820,390):
        p.set_viewport_size({'width':w,'height':900}); s.ok(f'لا تجاوز أفقي بعرض {w}',s.ev("P=>P.filter(t=>{go(t);return document.documentElement.scrollWidth>innerWidth})",PAGES),[])

def priority(s):
    """الأولوية اليدوية: الإدخال والانعكاس والحفظ والمطابقة"""
    p=s.p; s.both(); s.go('all'); ka=s.ev("M.recs.find(r=>r.src==='A').key"); kb=s.ev("M.recs.find(r=>r.src==='B').key"); W='توجيه الإدارة'; W2='عقد تشغيلي'
    s.setp(ka,'حرجة',W); s.setp(kb,'عالية',W2)
    s.ok('إدخال الأولوية وسببها',s.ev(f"['{ka}','{kb}'].map(k=>[M.byKey.get(k).pri,M.byKey.get(k).why])"),[['حرجة',W],['عالية',W2]])
    miss=[]
    for t in ['dash','sum','all','fa','fb','ctr','con','itm','pri','ra','rb']:
        s.go(t); x=p.inner_text('#main')+' '.join(s.ev("[...document.querySelectorAll('.wi')].map(e=>e.value)")); w=W2 if t in('fb','rb') else W
        if w not in x or ('عالية' if t in('fb','rb') else 'حرجة') not in x: miss.append(t)
    s.ok('الأولوية وسببها يظهران في كل الصفحات',miss,[])
    v=s.ev(f"['{ka}','{kb}'].map(k=>M.byKey.get(k).value).reduce((a,b)=>a+b)"); s.go('dash'); k=p.locator('#band .kc').nth(6).inner_text(); s.ok('بطاقة حرجة أو عالية',['مطالبتان' in k,s.ev(f"r2(sumOf(M.recs.filter(isHigh)))")],[True,round(v,2)])
    p.locator('#band .kc').nth(6).click(); s.ok('رابط البطاقة يفتح المستحقين',[s.ev('V.tab'),p.locator('[data-tw=pri] tbody tr').count()],['pri',2])
    s.ev('V.f=F0()'); s.go('pri'); s.ok('الترتيب حسب التصنيف اليدوي',s.ev("[...document.querySelectorAll('[data-pri]')].slice(0,3).map(e=>e.value)"),['حرجة','عالية','غير محددة'])
    s.ok('أعمدة صفحة الترتيب',p.locator('[data-tw=pri] thead th').all_inner_texts().__len__(),9)
    # نقر مباشر على قائمة أخرى بعد الكتابة دون Enter
    s.go('all'); k3=s.ev('M.recs[4].key'); i=p.locator(f'[data-why="{k3}"]'); i.click(); p.keyboard.type('سبب مكتوب'); p.click('.btn[data-act=addClaim]'); s.ok('السبب يُحفظ بمغادرة الحقل ولا يضيع النقر',[s.ev(f"M.byKey.get('{k3}').why"),s.ev("$('#dlg').open")],['سبب مكتوب',True]); p.click('#ef [data-act=close]')
    p.locator(f'[data-why="{k3}"]').fill(''); p.keyboard.press('Enter'); s.ok('المسح يعيد «غير محدد»',s.ev(f"[D.pri['{k3}']??null,whyT(M.byKey.get('{k3}'))]"),[None,'غير محدد'])
    p.wait_for_timeout(400); p.reload(); s.ok('الحفظ بعد تحديث الصفحة',s.ev(f"[M.byKey.get('{ka}').pri,M.byKey.get('{ka}').why,M.recs.length]"),['حرجة',W,X['n']])
    s.go('all'); s.p.locator(f'[data-why="{kb}"]').fill(W2+' 2'); p.close(run_before_unload=False); s.open(); p=s.p; s.ok('الحفظ بعد إغلاق النظام وفتحه',s.ev(f"[M.byKey.get('{kb}').pri,M.byKey.get('{ka}').why]"),['عالية',W])
    s.go('all'); s.setp(kb,'عالية',W2)
    # النموذج: حفظ وإلغاء، والأولوية وحدها ليست تعديلًا على البيانات
    s.ev(f"editForm('{ka}')"); p.select_option('#ef [name=pri]','منخفضة'); p.click('#ef [data-act=close]'); s.ok('إلغاء النموذج لا يغير',s.ev(f"M.byKey.get('{ka}').pri"),'حرجة')
    s.ev(f"editForm('{ka}')"); p.select_option('#ef [name=pri]','متوسطة'); p.click('#ef button[type=submit]'); s.ok('حفظ الأولوية من النموذج',s.ev(f"[M.byKey.get('{ka}').pri,Object.keys(D.edits.mod).length]"),['متوسطة',0]); s.go('all'); s.setp(ka,'حرجة',W)
    ida,idb=s.ev(f"['{ka}','{kb}'].map(k=>M.byKey.get(k).idRaw)")
    # نسخة أحدث: صف جديد في الأعلى، وحذف مستحق له أولوية
    k4,id4=s.ev("(()=>{const r=M.recs.filter(r=>r.src==='A')[7];setPri(r.key,{p:'عالية',w:'سيختفي'});return [r.key,r.idRaw]})()")
    def newer(ws,h,c):
        idc=c['الرقم المرجعي لأمر الصرف']; row=next(r for r in range(h+1,ws.max_row+1) if str(ws.cell(r,idc).value).strip()==id4); ws.delete_rows(row); ws.insert_rows(h+1); ws.cell(h+1,idc).value='NEW-1'; ws.cell(h+1,c['الرقم المرجعي للعقد']).value='999'; ws.cell(h+1,c['المقاول المستفيد']).value='مقاول جديد'; ws.cell(h+1,c['قيمة أمر الصرف']).value=10
    s.pend('A',variant(s.tmp,'newer',A,newer)); s.ok('المعاينة تذكر ما تعذرت مطابقته',id4 in p.inner_text('.pvw')); s.ok('المعاينة لا تغير البيانات',s.ev('M.recs.length'),X['n'])
    p.click('[data-act=approve]'); s.ok('الأولوية تنتقل للمستحق نفسه رغم تغير الصف',s.ev(f"[M.recs.filter(r=>r.src==='A'&&r.pri!=='غير محددة').map(r=>[r.idRaw,r.pri,r.why]),M.recs.find(r=>r.idRaw==='{ida}').key!=='{ka}']"),[[[ida,'حرجة',W]],True])
    s.ok('أولوية الملف الآخر لا تتأثر',s.ev(f"M.recs.find(r=>r.idRaw==='{idb}').pri"),'عالية')
    s.go('all'); s.setp(s.ev(f"M.recs.find(r=>r.idRaw==='{ida}').key"),'منخفضة',W); s.go('upd'); p.click('[data-undo=A]')
    s.ok('إلغاء آخر تحديث يعيد البيانات ويُبقي أحدث أولوية',s.ev(f"[{SUM},M.byKey.get('{ka}').pri,M.byKey.get('{k4}').pri]"),[TOT,'منخفضة','عالية'])
    # أولوية مكتوبة في الملف
    def withp(ws,h,c):
        n=ws.max_column; ws.cell(h,n+1).value='أولوية الصرف'; ws.cell(h,n+2).value='سبب الأولوية'; ws.cell(h,n+3).value='تاريخ الاعتماد'; ws.cell(h+2,n+1).value='متوسطة'; ws.cell(h+2,n+2).value='من الملف'; ws.cell(h+3,n+1).value='عاجل جدا'; ws.cell(h+2,n+3).value=45658
    s.ev("D.pri={}"); s.up('A',variant(s.tmp,'withp',A,withp)); s.ok('أولوية الملف تُقرأ وغير المعتمد يبقى غير محدد',s.ev("M.recs.slice(1,3).map(r=>[r.pri,r.why])"),[['متوسطة','من الملف'],['غير محددة','']])
    s.go('pri'); s.ok('تاريخ الاعتماد يظهر عند وجوده',['تاريخ الاعتماد' in p.inner_text('[data-tw=pri] thead'),s.ev('M.recs[1].date')],[True,'2025-01-01'])

def editing(s):
    """الإضافة والتعديل والحذف والبحث والتصفية وحالات الملفات"""
    p=s.p; s.go('upd'); p.set_input_files('[data-up=A]',B); p.wait_for_selector('.pvw'); s.ok('ملف في خانة خاطئة يُنقل لخانته',s.ev('Object.keys(V.pend)'),['B']); p.click('[data-act=cancelPend]'); s.ok('إلغاء المعاينة',s.ev('[isEmpty(),Object.keys(V.pend).length]'),[True,0])
    s.both(); s.ok('اسم الملف والصفوف والأعمدة',all(x in p.inner_text('#main') for x in [os.path.basename(A),os.path.basename(B),'40','55','9','10']))
    s.go('all'); q=lambda t:(p.fill('#q',t),s.ev('scoped().length'))[1]; n=q('3205'); s.ok('البحث بالرقم يساوي البحث بالاسم',[n>0,q('بند الاستشارات')],[True,n]); s.ok('التركيز يبقى في البحث',s.ev("document.activeElement.id"),'q'); p.click('[data-act=clear]')
    s.ev(f"setPri(M.recs[2].key,{{p:'حرجة',w:'سبب مميز'}});render()"); s.ok('البحث بسبب الأولوية',q('سبب مميز'),1); p.click('[data-act=clear]')
    for f,k,v in [('type','src',"'B'"),('pri','pri',"'حرجة'"),('ctr','xk','M.recs[0].xk'),('con','ck','M.recs[0].ck'),('itm','ik','M.recs[0].ik'),('ord','order','M.recs[0].order')]:
        v=s.ev(v); p.select_option(f'[data-f={f}]',v); s.ok('التصفية: '+f,p.locator('[data-tw=all] tbody tr').count(),s.ev(f"v=>M.recs.filter(r=>r.{k}===v).length",v)); p.click('[data-act=clear]')
    p.click('[data-sort="all|value"]'); v=s.ev("sortRows('all',detailCols(1),scoped()).map(r=>r.value)"); s.ok('الفرز تنازليًا',v,sorted(v,reverse=True)); s.ok('جدول معروض مفروز',float(p.locator('[data-tw=all] tbody tr').first.locator('td.n').first.inner_text().replace(',','')),v[0])
    s.go('dash'); p.locator('.bars .bar').nth(7).click(); s.ok('الرسم يفتح الكشف مصفًى',s.ev("V.tab==='all'&&Object.values(V.f).some(Boolean)")); s.ev('V.f=F0()')
    s.go('all'); p.click('[data-act=addClaim]'); p.click('#ef button[type=submit]'); s.ok('النموذج الناقص لا يُحفظ',p.is_visible('.err')); p.fill('#ef [name=contract]','C-1'); p.fill('#ef [name=ctrRaw]','ABC Trading'); p.fill('#ef [name=valRaw]','1,000.50'); p.select_option('#ef [name=pri]','عالية'); p.fill('#ef [name=why]','مضاف'); p.select_option('#esrc','B'); s.ok('تغيير النوع يحفظ ما كُتب',[p.input_value('#ef [name=ctrRaw]'),p.input_value('#ef [name=pri]'),p.input_value('#ef [name=why]')],['ABC Trading','عالية','مضاف']); p.click('#ef button[type=submit]')
    s.ok('إضافة مستحق بأولويته',s.ev(f"[M.recs.length,{SUM},M.recs.at(-1).pri,M.recs.at(-1).why]"),[X['n']+1,round(TOT+1000.5,2),'عالية','مضاف']); s.ok('البحث لا يفرق بين حالة الأحرف',s.ev("scoped({q:'abc'}).length"),1)
    s.up('B',B); s.ok('المستحق المضاف يبقى بعد رفع ملف جديد',s.ev("[M.recs.length,M.recs.at(-1).pri]"),[X['n']+1,'عالية'])
    k=s.ev("M.recs.find(r=>r.src==='B'&&!r.added).key"); old=s.ev(f"M.byKey.get('{k}').value"); s.ev(f"editForm('{k}')"); p.fill('#ef [name=valRaw]','0.5'); p.click('#ef button[type=submit]'); s.ok('التعديل',s.ev(SUM),round(TOT+1000.5-old+.5,2))
    s.ev(f"delRec('{k}')"); s.go('upd'); s.ok('الحذف وسجله',[s.ev('M.recs.length'),'undefined' in p.inner_text('#main'),s.ev('D.raw.B.rows.length')],[X['n'],False,55])
    p.click(f'[data-rev="del|{k}"]'); s.ok('التراجع عن الحذف',s.ev('M.recs.length'),X['n']+1); p.click('[data-act=clearEdits]'); s.ok('إلغاء كل التعديلات يُبقي أولويات الملف',s.ev(f"[M.recs.length,{SUM},Object.keys(D.pri).length]"),[X['n'],TOT,1])
    p.click('[data-act=clearPri]'); s.ok('مسح كل الأولويات',s.ev("M.recs.every(r=>r.pri==='غير محددة')"))
    s.pend('B',BR); s.ok('عمود إلزامي غير معروف يوقف الاعتماد',p.is_disabled('[data-act=approve]')); p.select_option('[data-pmap="B|value"]',label='المبلغ'); p.click('[data-act=approve]'); s.ok('الإجمالي بعد ربط العمود',s.ev("r2(sumOf(M.recs.filter(r=>r.src==='B')))"),X['B'])
    s.pend('B',BR); s.ok('الربط يُحفظ للمرة التالية',p.is_enabled('[data-act=approve]')); p.click('[data-act=cancelPend]')
    def total(ws,h,c): n=ws.max_row+1; ws.cell(n,1).value='الإجمالي'; ws.cell(n,c['قيمة أمر الصرف']).value=X['A']
    s.up('A',variant(s.tmp,'total',A,total)); s.ok('صف الإجمالي لا يضاعف المجموع',s.ev(f"[M.recs.length,{SUM},D.raw.A.rows.length]"),[X['n'],TOT,41])
    def grp(ws,h,c): ws.cell(h+1,c['المقاول المستفيد']).value='المجموعة المتحدة'; ws.cell(h+1,c['الرقم المرجعي للعقد']).value=None
    s.up('A',variant(s.tmp,'grp',A,grp)); s.ok('مقاول اسمه «المجموعة» لا يُستبعد',s.ev('M.recs.length'),X['n'])
    def odd(ws,h,c): ws.cell(h+1,c['قيمة أمر الصرف']).value='\u200f1,234.50 ر.س\u200f'; ws.cell(h,ws.max_column+1).value='<img src=x onerror="window.PWN=1">'
    s.up('A',variant(s.tmp,'odd',A,odd)); s.ok('قيمة برموز اتجاه خفية تُقرأ',s.ev('M.recs[0].value'),1234.5); s.go('ra'); p.wait_for_timeout(150); s.ok('عنوان عمود به وسوم يُعرض نصًا',[p.locator('#main img').count(),s.ev('window.PWN||0')],[0,0])

def export(s):
    """التصدير والنسخ الاحتياطي والمسح والانتقال من النسخة السابقة"""
    p=s.p; s.both(); s.go('all'); k=s.ev('M.recs[0].key'); s.setp(k,'حرجة','سبب، "خاص"')
    p.select_option('[data-f=type]','B'); f=s.dl('[data-act=expPage]'); s.ok('تصدير الصفحة يتبع التصفية',openpyxl.load_workbook(f).active.max_row-1,55); p.click('[data-act=clear]')
    s.go('upd'); rows=list(csv.reader(open(s.dl('[data-act=csvAll]'),encoding='utf-8-sig',newline=''))); s.ok('CSV: الصفوف والأولوية والسبب',[len(rows)-1,any('حرجة' in r and 'سبب، "خاص"' in r for r in rows)],[X['n'],True])
    names=[]
    for t in ['dash','sum','fa','fb','ctr','con','itm','pri','ra','rb']:
        s.go(t)
        if t=='dash': continue
        s.ev("document.querySelector('#main').insertAdjacentHTML('beforeend','<button id=xx data-act=expPage>x</button>')"); wb=openpyxl.load_workbook(s.dl('#xx')); hd=[str(c.value) for ws in wb for c in ws[1]]; names+=[t] if not any('أولوية' in h for h in hd) else []
    s.ok('تصدير كل صفحة يضم الأولوية',names,[])
    s.go('upd'); s.p.click('[data-act=saveNow]'); s.ok('زر حفظ البيانات','حُفظت البيانات' in p.inner_text('#toast')); wb=openpyxl.load_workbook(s.dl('[data-act=expAll]')); ws=wb['تفاصيل المستحقات']; h=[c.value for c in ws[1]]; vi=h.index('قيمة المستحق (ر.س)'); s.ok('المصنف: الصفوف والإجمالي',[ws.max_row-1,round(sum(r[vi].value or 0 for r in ws.iter_rows(min_row=2)),2)],[X['n'],TOT])
    s.ok('المصنف: الأولوية وسببها',[r[h.index('سبب الأولوية')].value for r in ws.iter_rows(min_row=2) if r[h.index('أولوية الصرف')].value=='حرجة'],['سبب، "خاص"'])
    allt=' '.join(str(c.value) for w in wb for r in w.iter_rows() for c in r if c.value is not None); s.ok('المصنف بلا أوزان أو درجات أو حصة أو متوسط أو جودة',[w for w in BANNED if w in allt],[]); s.ok('المصنف يضم البيانات الأصلية',{'البيانات الأصلية 1','البيانات الأصلية 2'}<=set(wb.sheetnames))
    s.go('upd'); t=openpyxl.load_workbook(s.dl('[data-tpl=A]')).active; s.ok('القالب يضم حقلي الأولوية',[c.value for c in t[1]][-2:],['أولوية الصرف','سبب الأولوية'])
    bk=s.dl('[data-act=bak]'); p.click('[data-act=wipe]'); p.wait_for_timeout(300); s.ok('حذف البيانات المحلية: لا يبقى شيء في المتصفح',s.ev('[M.recs.length,Object.keys(localStorage).length]'),[0,0]); p.reload(); s.ok('لا تعود البيانات بعد الحذف وإعادة الفتح',s.ev('[M.recs.length,Object.keys(localStorage).filter(k=>localStorage[k].includes("5500")).length]'),[0,0]); s.go('upd')
    p.locator('[data-imp]').last.set_input_files(bk); p.click('[data-act=doImport]'); s.ok('استيراد النسخة الاحتياطية بالأولوية',s.ev(f"[M.recs.length,{SUM},M.recs[0].pri]"),[X['n'],TOT,'حرجة'])
    bad=os.path.join(s.tmp,'bad.json'); open(bad,'w').write('{"raw":{"A":{"head":["x"],"rows":[[1]]}},"set":{},"log":[]}'); s.go('upd'); p.locator('[data-imp]').last.set_input_files(bad); p.wait_for_timeout(200); s.ok('نسخة تالفة لا تمس البيانات',s.ev('M.recs.length'),X['n'])
    # حفظ من النسخة السابقة ذات التقييم الآلي
    s.ev("(()=>{clearTimeout(sv);sv=0;const o=JSON.parse(JSON.stringify(D));delete o.pri;o.set={w:{value:35},pts:{A:80,B:40},th:{crit:80},minW:50,imp:{},items:[]};for(const s of 'AB')for(const k of ['pri','why','date'])delete o.map[s][k];localStorage.setItem(KEY,JSON.stringify(o))})()"); p.reload()
    s.ok('بيانات النسخة السابقة تُفتح بلا أوزان ولا أولوية آلية',s.ev(f"[{SUM},Object.keys(D.set),M.recs.every(r=>r.pri==='غير محددة')]"),[TOT,['items'],True])
    s.ev("window.print=()=>window.PR=V.tab"); s.go('upd'); p.click('[data-act=printDash]'); p.wait_for_timeout(300); s.ok('طباعة اللوحة',s.ev('PR'),'dash')

STATE="(()=>JSON.stringify({n:M.recs.length,v:r2(sumOf(M.recs)),r:M.recs.map(r=>[r.uid,r.contractor,r.conNo,r.itLabel,r.value,r.order,r.pri,r.why,!!r.edited]),gone:M.gone.length,items:D.set.items,up:D.updated,files:['A','B'].map(s=>D.raw[s].file)}))()"
class Dev:
    """جهاز مستقل: ملف تعريف متصفح خاص به ومجلد خاص به. يُغلق المتصفح ويُعاد تشغيله فعليًا"""
    def __init__(d,pw,s,name,**opt): d.opt=opt; d.pw=pw; d.s=s; d.dir=os.path.join(s.tmp,name); os.makedirs(d.dir); d.c=None
    def open(d,f):
        if d.c: d.c.close()
        d.c=d.pw.chromium.launch_persistent_context(os.path.join(d.dir,'profile'),accept_downloads=True,**d.opt,**({'executable_path':os.environ['CHROME']} if os.environ.get('CHROME') else {})); p=d.p=d.c.new_page(); p.set_default_timeout(8000)
        p.on('pageerror',lambda e:d.s.er.append(str(e))); p.on('dialog',lambda x:x.accept()); p.on('request',lambda r:d.s.req.append(r.url) if not r.url.startswith(('file:','data:','blob:')) else None); p.goto('file://'+f); return p
    def take(d,f):
        t=os.path.join(d.dir,os.path.basename(f)); shutil.copy(f,t)
        if not t.endswith('.zip'): return t
        o=t[:-4]; zipfile.ZipFile(t).extractall(o); return next(os.path.join(o,n) for n in os.listdir(o) if n.endswith('.html'))
    def export(d,k):
        d.p.evaluate("go('upd')"); d.p.click(f'[data-ask={k}]')
        with d.p.expect_download() as x: d.p.click('[data-share]:not([data-html])')
        f=os.path.join(d.dir,x.value.suggested_filename); x.value.save_as(f); d.msg=d.p.inner_text('#toast'); return f
def share(s):
    """النقل بين جهازين: ملفا تعريف متصفح منفصلان"""
    if 'dist' not in s.url: s.go('upd'); s.ok('أزرار الحفظ والمشاركة الخمسة',[x for x in ['حفظ البيانات','تصدير نسخة مشاركة كاملة','استيراد نسخة مشاركة','تصدير نسخة محدثة','حذف البيانات المحلية'] if s.p.locator('.btn',has_text=x).count()!=1],[]); s.ok('أزرار المشاركة في صفحة التحديث وحدها',s.ev("P=>P.filter(t=>{go(t);return !!document.querySelector('[data-ask],[data-imp],[data-act=saveNow]')})",PAGES),['upd']); return
    pw=s.pw; d1=Dev(pw,s,'device1'); d2=Dev(pw,s,'device2',offline=True,locale='en-US',timezone_id='America/New_York'); main=d1.take(s.url[7:]); p=d1.open(main); p.evaluate("go('upd')")
    p.click('[data-ask=full]'); s.ok('لا تُنشأ نسخة فارغة',['لا توجد بيانات مضمّنة للتصدير. يرجى رفع الملفات واعتماد تحديث البيانات أولاً.' in p.inner_text('#dlg'),p.locator('[data-share]').count()],[True,0]); p.click('#dlg [data-act=close]')
    for k,f in (('A',A),('B',B)): p.set_input_files(f'[data-up={k}]',f); p.wait_for_selector('.pvw'); p.click('[data-act=approve]')
    p.evaluate("go('all')"); W='سبب <b>خاص</b> </script><!-- "اقتباس" \\u003c'
    keys=p.evaluate("[0,3,45,60].map(i=>M.recs[i].key)")
    for k,(a,w) in zip(keys,[('حرجة',W),('عالية','توجيه'),('منخفضة',''),('غير محددة','سبب بلا أولوية')]): p.select_option(f'[data-pri="{k}"]',a); i=p.locator(f'[data-why="{k}"]'); i.fill(w); i.press('Enter')
    p.evaluate("editForm(M.recs[7].key)"); p.fill('#ef [name=valRaw]','12345.67'); p.click('#ef button[type=submit]'); p.evaluate("delRec(M.recs[9].key)")
    p.click('[data-act=addClaim]'); p.fill('#ef [name=contract]','C-9'); p.fill('#ef [name=ctrRaw]','مقاول مضاف'); p.fill('#ef [name=valRaw]','5000'); p.select_option('#ef [name=pri]','متوسطة'); p.click('#ef button[type=submit]')
    p.evaluate("go('set')"); p.fill('#dict','7777 | بند يدوي'); p.click('[data-act=dict]'); a=p.evaluate(STATE)
    f1=d1.export('full'); s.ok('اسم النسخة ورسالتها',[os.path.basename(f1),d1.msg],['المستحقات_المالية_نسخة_مشاركة_كاملة.zip','تم إنشاء نسخة مشاركة كاملة تحتوي على البيانات والتعديلات الحالية.'])
    z=zipfile.ZipFile(f1); s.ok('الحزمة سليمة وفيها ثلاثة ملفات',[z.testzip(),sorted(n.split('.')[-1] for n in z.namelist())],[None,['html','json','txt']]); j=json.loads(z.read('بيانات_النسخة.json')); s.ok('البيانات داخل الحزمة فعليًا',[j['sum']['n'],len(j['unified']['rows']),len(j['data']['raw']['A']['rows']),len(j['data']['raw']['B']['rows']),j['data']['raw']['A']['file'],j['ver'],bool(j['data']['updated']),len(j['data']['pri'])],[X['n'],X['n'],40,55,os.path.basename(A),'1.1',True,5])
    p=d1.open(main); s.ok('الجهاز الأول: الحفظ بعد إغلاق المتصفح وتشغيله',p.evaluate(STATE)==a)
    # الجهاز الثاني: لا شيء محفوظ عليه
    g=d2.take(f1); f0=os.path.join(s.tmp,'keep.zip'); shutil.copy(f1,f0); d1.c.close(); d1.c=None; os.rename(d1.dir,d1.dir+'_away') # الجهاز الأول غير متاح إطلاقًا
    p=d2.open(g); s.ok('الجهاز الثاني: البيانات والتعديلات والأولويات مطابقة عند الفتح مباشرة',[p.evaluate('localStorage.length'),p.evaluate(STATE)==a],[0,True]); s.ok('السبب بنصه الحرفي',p.evaluate(f"M.byKey.get('{keys[0]}').why"),W)
    p.evaluate("window.DL=0;const o=dl;dl=(...a)=>{DL++;return o(...a)};0"); p.mouse.click(600,5); p.click('h1'); p.wait_for_timeout(300); s.ok('النقر على مساحة فارغة لا يفعل شيئًا',p.evaluate('DL'),0)
    s.ok('اللوحة والرسوم على الجهاز الثاني',[p.locator('#band .kc').count(),p.locator('.bar').count()>20,'حرجة' in p.inner_text('#main')],[7,True,True]); look(s,p,'التصميم نفسه على الجهاز الثاني'); p.evaluate("go('upd')"); s.ok('اسم النسخة ورقمها والإصدار',[w for w in ['المستحقات_المالية_نسخة_مشاركة_كاملة','رقم 1','الإصدار 1.1'] if w not in p.inner_text('#main')],[])
    s.ok('كل الصفحات تعمل على الجهاز الثاني',p.evaluate("P=>P.filter(t=>{go(t);return document.querySelector('#main').innerText.length<100})",PAGES),[])
    p.evaluate("go('all')"); k=p.evaluate('M.recs[20].key'); p.select_option(f'[data-pri="{k}"]','عالية'); i=p.locator(f'[data-why="{k}"]'); i.fill('من الجهاز الثاني'); i.press('Enter'); p.wait_for_timeout(400); b=p.evaluate(STATE); p=d2.open(g); s.ok('الجهاز الثاني: التعديل الجديد يبقى بعد إعادة تشغيل المتصفح',[p.evaluate(STATE)==b,b!=a],[True,True])
    f2=d2.export('new'); s.ok('اسم النسخة المحدثة','نسخة_محدثة' in f2)
    os.rename(d1.dir+'_away',d1.dir); p=d1.open(d1.take(f2)); s.ok('النسخة المحدثة تحمل التعديل الجديد إلى الجهاز الأول',[p.evaluate(STATE)==b,p.evaluate('SHARE.rev')],[True,2])
    p.evaluate("setPri(M.recs[1].key,{p:'حرجة'});flush()"); p=d1.open(main); s.ok('فتح نسخة مشاركة لا يمس بيانات الجهاز الأصلية',p.evaluate(STATE)==a)
    # الاستيراد داخل النظام
    p.evaluate("go('upd')"); p.locator('[data-imp]').first.set_input_files(f2); p.wait_for_selector('[data-act=doImport]'); x=p.inner_text('#dlg'); k=json.loads(b); s.ok('بطاقة الاستيراد تعرض تفاصيل النسخة',[w for w in ['اسم النسخة','نسخة_محدثة','تاريخ إنشائها','رقم الإصدار','1.1','عدد المستحقات',str(k['n']),'عدد العقود','عدد المقاولين',f"{k['v']:,.2f}",'عدد الأولويات اليدوية','آخر تحديث','اعتماد واستيراد البيانات'] if w not in x],[])
    s.ok('المعاينة لا تغير البيانات',p.evaluate(STATE)==a); p.click('[data-act=doImport]'); s.ok('الاستيراد ينقل كل شيء',p.evaluate(STATE)==b); p.wait_for_timeout(400); p.evaluate("go('upd')"); p.click('[data-act=undoImport]'); s.ok('التراجع عن الاستيراد',p.evaluate(STATE)==a)
    p.locator('[data-imp]').first.set_input_files(f2); p.click('[data-act=doImport]'); p.wait_for_timeout(400); p=d1.open(main); s.ok('المستورد يُحفظ على الجهاز',p.evaluate(STATE)==b)
    # كل الصيغ تُستورد: HTML المستخرج، وJSON، وحزمة أعاد المستخدم ضغطها داخل مجلد
    h2=d1.take(f2); js=os.path.join(h2[:h2.rindex(os.sep)],'بيانات_النسخة.json'); rz=os.path.join(s.tmp,'again.zip')
    with zipfile.ZipFile(rz,'w',zipfile.ZIP_DEFLATED) as zz: zz.write(h2,'مجلد/x.html'); zz.writestr('__MACOSX/مجلد/._x.html','junk')
    for n,f in [('HTML',h2),('JSON',js),('ZIP معاد ضغطه',rz)]: p.evaluate("clearMemory()"); p.locator('[data-imp]').first.set_input_files(f); p.click('[data-act=doImport]'); s.ok('استيراد '+n,p.evaluate(STATE)==b)
    # ما كان يفتح فارغًا بصمت
    t=open(h2,encoding='utf8').read(); cut=os.path.join(s.tmp,'cut.html'); open(cut,'w',encoding='utf8').write(re.sub(r'<script type="application/json" id="share">.*?</script>','',t,count=1,flags=re.S)); sv=os.path.join(s.tmp,'saved.html'); open(sv,'w',encoding='utf8').write('<!DOCTYPE html>'+p.evaluate('document.documentElement.outerHTML'))
    for n,f,w in [('بيانات أُزيلت أثناء النقل',cut,'أُزيلت من الملف'),('صفحة محفوظة من المتصفح',sv,'حُفظت هذه الصفحة')]:
        d3=Dev(pw,s,'d_'+os.path.basename(f)[:3]); q=d3.open(f); s.ok(n+': تنبيه صريح',w in q.inner_text('#dlg')); q.locator('#dlg [data-imp]').set_input_files(f2); q.click('[data-act=doImport]'); s.ok(n+': الاستيراد من التنبيه يعيد البيانات',q.evaluate(STATE)==b); d3.c.close()
    d3=Dev(pw,s,'d_blk'); d3.open(h2); d3.c.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}});addEventListener('DOMContentLoaded',()=>{},1)"); d3.p.reload(); s.ok('تظهر البيانات حتى إن منع الجهاز التخزين المحلي',d3.p.evaluate(STATE)==b); d3.c.close()
    # ملف HTML واحد على أجهزة جديدة: تخزين فارغ أو معطوب لا يحجب البيانات المضمّنة
    p.evaluate("go('upd')"); p.click('[data-ask=full]')
    with p.expect_download() as x: p.click('[data-html]')
    h1=os.path.join(s.tmp,x.value.suggested_filename); x.value.save_as(h1); s.ok('اسم ملف HTML الواحد',os.path.basename(h1),'المستحقات_المالية_الإصدار_1.1_مع_البيانات.html'); b1=p.evaluate(STATE)
    # معاينة البريد: بلا أكواد، ثم بلا أكواد ولا تنسيق ولا أزرار، ثم إطار معزول
    k=json.loads(b1); need=[f"{k['v']:,.2f}",'إجمالي قيمة المطالبات (ر.س)','حرجة','من الجهاز الثاني','شركة اختبار 1','5500100']; b0=pw.chromium.launch(**({'executable_path':os.environ['CHROME']} if os.environ.get('CHROME') else {}))
    q=b0.new_context(java_script_enabled=False).new_page(); q.goto('file://'+h1); s.ok('نسخة المشاركة بلا الملاحظة المحذوفة','الذكاء' in open(h1,encoding='utf8').read(),False); x=q.inner_text('body'); s.ok('معاينة بلا أكواد: البيانات ظاهرة',[w for w in need if w not in x],[]); s.ok('المعاينة لا تقول إن البيانات غير مرفوعة','لم تُرفع بيانات بعد' in x,False)
    s.ok('لا أزرار ولا خانات في العرض الجاهز',q.locator('#band button,#main button,#main select,#main input').count(),0); s.ok('بطاقات العرض الجاهز',q.locator('#band .kc').count(),7)
    strip=re.sub(r'(?is)<(script|style|noscript|button|select)\b.*?</\1>|<(meta|link|input|img)\b[^>]*>','',open(h1,encoding='utf8').read()); q.set_content('<meta charset=utf-8>'+strip); x=q.inner_text('body'); s.ok('بعد تنقية برنامج البريد للملف: البيانات مقروءة',[w for w in need if w not in x],[])
    for box in ('','allow-scripts'):
        o=os.path.join(s.tmp,'mail.html'); open(o,'w',encoding='utf8').write(f'<iframe sandbox="{box}" style="width:1300px;height:800px" src="{os.path.basename(h1)}"></iframe>'); q=b0.new_page(); q.goto('file://'+o); q.wait_for_timeout(500); x=q.frame_locator('iframe').locator('body').inner_text(); s.ok(f'إطار معزول ({box or "بلا أكواد"}): البيانات ظاهرة',[f"{k['v']:,.2f}" in x,'لم تُرفع بيانات بعد' in x],[True,False])
    b0.close()
    d3=Dev(pw,s,'d_new',offline=True); q=d3.open(h1); s.ok('جهاز جديد بلا بيانات محلية: كل شيء يظهر تلقائيًا',[q.evaluate('localStorage.length'),q.evaluate(STATE)==b1,q.locator('.bar').count()>20],[0,True,True]); look(s,q,'التصميم في ملف HTML الواحد')
    for n,v in [('فارغ','JSON.stringify(fresh())'),('معطوب',"'{x'"),('ناقص',"'{\"raw\":{\"A\":{\"head\":[null],\"rows\":[[1]],\"rn\":[2]}},\"set\":{},\"log\":[],\"edits\":{\"mod\":5,\"add\":[{\"src\":\"A\",\"key\":7}]}}'")]:
        q.evaluate(f"localStorage.setItem(KEY0,{v});localStorage.setItem(KEY,{v})"); q.reload(); 
        if n!='ناقص': s.ok(f'تخزين محلي {n} لا يحجب البيانات',q.evaluate(STATE)==b1)
        else: s.ok('تخزين محلي ناقص لا يفتح واجهة فارغة',q.evaluate('M.recs.length')>0)
        q.evaluate("localStorage.clear()")
    q.reload(); q.evaluate("setPri(M.recs[2].key,{p:'منخفضة',w:'تعديل جديد'})"); n1=q.evaluate(STATE); q=d3.open(h1); s.ok('التعديل الجديد يبقى على الجهاز الجديد',[q.evaluate(STATE)==n1,n1!=b1],[True,True]); d3.c.close()
    p.keyboard.press('Control+s'); s.ok('Ctrl+S يفتح تصدير نسخة المشاركة',p.locator('[data-share]').count(),2); p.click('#dlg [data-act=close]')
    # ملفات غير صالحة
    bad=os.path.join(s.tmp,'bad.html'); open(bad,'w',encoding='utf8').write(t.replace('من الجهاز الثاني','محرّف')); p.evaluate("go('upd')")
    for n,f,w in [('نسخة محرّفة',bad,'تالف'),('ملف النظام الفارغ',s.url[7:],'لا يحتوي على بيانات')]: p.locator('[data-imp]').first.set_input_files(f); p.wait_for_timeout(300); s.ok(f'رفض {n}',[w in p.inner_text('#toast'),p.evaluate(STATE)==b],[True,True])
    p=d2.open(g); p.evaluate("go('upd')"); p.click('[data-act=wipe]'); s.ok('حذف البيانات داخل نسخة مشاركة',p.evaluate('[Object.keys(localStorage).length,M.recs.length]'),[0,0]); s.ok('والتنبيه إلى أن الملف نفسه يحمل بياناته','احذفوا الملف نفسه' in p.inner_text('#toast'))
    p=d2.open(bad); s.ok('ملف تغيّر أثناء النقل: البيانات ظاهرة مع تحذير',['تغيّر محتوى الملف' in p.inner_text('#dlg'),p.evaluate('M.recs.length')],[True,json.loads(b)['n']])
    d1.c.close(); d2.c.close()

def privacy(s):
    """الخصوصية: لا إرسال، ولا أثر بعد الحذف"""
    src={f:open(os.path.join(R,'js',f),encoding='utf8').read() for f in os.listdir(os.path.join(R,'js'))}
    s.ok('لا أوامر اتصال شبكي في الكود',[(f,m) for f,t in src.items() for m in re.findall(r'\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|RTCPeer|serviceWorker|importScripts|\bimport\s*\(|new Image',t)],[])
    s.ok('الملاحظة المحذوفة لا تظهر في أي ملف',[f for f,t in src.items() if 'الذكاء' in t or 'الاصطناعي' in t],[])
    s.ok('لا روابط خارجية في الكود',[(f,u) for f,t in src.items() for u in re.findall(r'https?://[^\'"`<> ]+',t) if 'schemas.openxmlformats.org' not in u],[])
    # خادم حقيقي على الجهاز يعد ما يصله. الاتصال به من خارج الصفحة ينجح، ومن داخلها يجب ألا يصل شيء
    p=s.p; got=[]
    class H(http.server.BaseHTTPRequestHandler):
        def do_GET(h): got.append(h.path); h.send_response(200); h.send_header('Access-Control-Allow-Origin','*'); h.end_headers()
        do_POST=do_GET
        def log_message(h,*a): pass
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start(); u=f'http://127.0.0.1:{srv.server_port}'
    urllib.request.build_opener(urllib.request.ProxyHandler({})).open(u+'/ctl').read(); s.ok('خادم الاختبار يستقبل',got,['/ctl'])
    s.ev("""async u=>{const w=ms=>new Promise(r=>setTimeout(r,ms));try{await fetch(u+'/fetch',{method:'POST',mode:'no-cors',body:'t'})}catch{}try{const x=new XMLHttpRequest();x.open('POST',u+'/xhr');x.send('t')}catch{}try{navigator.sendBeacon(u+'/beacon','t')}catch{}new Image().src=u+'/img?d=t';for(const [t,k] of [['script','src'],['iframe','src']]){const e=document.createElement(t);e[k]=u+'/'+t;document.body.append(e);e.remove}const f=document.createElement('form');f.action=u+'/form';f.method='post';document.body.append(f);try{f.submit()}catch{}await w(700)}""",u)
    s.ok('سياسة الصفحة تمنع كل محاولات الإرسال: لم يصل شيء',got,['/ctl']); srv.shutdown(); p.reload(); s.er.clear(); s.req.clear()
    s.ok('منع الترجمة والتدقيق السحابي',s.ev("['translate','spellcheck','writingsuggestions'].map(a=>document.documentElement.getAttribute(a))"),['no','false','false'])
    s.go('upd'); x=p.inner_text('#main'); s.ok('رسالتا الخصوصية',[m in x for m in ['تتم معالجة البيانات وحفظها محلياً داخل هذا الجهاز والمتصفح فقط.','عند نقل البيانات إلى جهاز آخر، يجب استخدام نسخة مشاركة أو نسخة احتياطية؛ لأن التخزين المحلي مرتبط بالجهاز والمتصفح الحالي.']],[True,True])
    s.both(); s.go('all'); s.ok('الخانات لا تُحفظ في سجل النماذج',[p.get_attribute('#q','autocomplete'),p.get_attribute('.wi','autocomplete')],['off','off'])
    s.ev("go('all',{ctr:M.recs[0].xk})"); s.ok('سجل التنقل بلا بيانات',s.ev("Object.keys(history.state).sort()"),['i','tab']); s.go('ctr'); p.go_back(); p.wait_for_timeout(150); s.ok('الرجوع يستعيد التصفية',s.ev("[V.tab,V.f.ctr===M.recs[0].xk]"),['all',True])
    s.ev("localStorage.setItem(KEY0+':abc','{\"x\":1}')"); q=s.c.new_page(); q.goto(s.url); s.ok('نافذة ثانية ترى البيانات',q.evaluate('M.recs.length'),X['n'])
    msg=[]; p.once('dialog',lambda d:msg.append(d.message)); s.go('upd'); s.ev("confirm=t=>{window.CF=t;return false}"); p.click('[data-act=wipe]'); s.ok('نص التأكيد، والإلغاء لا يحذف',[s.ev('CF'),s.ev('M.recs.length')],['سيتم حذف جميع البيانات المحلية والتعديلات من هذا الجهاز. هل تريد المتابعة؟',X['n']])
    s.ev("confirm=()=>true"); p.click('[data-act=wipe]'); p.wait_for_timeout(300); s.ok('الحذف يشمل المتصفح والذاكرة والنافذة الأخرى',[s.ev('[Object.keys(localStorage).length,JSON.stringify(D).includes("5500"),HIST.some(f=>f.ctr)]'),q.evaluate('M.recs.length')],[[0,False,False],0])
    q.close(); p.reload(); s.ok('يبدأ فارغًا بعد الحذف',s.ev('[M.recs.length,document.querySelector("h1").innerText]'),[0,'لم تُرفع بيانات بعد'])

PARTS=[pages,priority,editing,export,share,privacy]
def job(a):
    u,i=a
    with sync_playwright() as pw:
        s=S(pw,u); s.pw=pw
        try: PARTS[i](s)
        except Exception as e: s.lines.append(f'فشل توقف الجزء {PARTS[i].__name__}: {str(e)[:600]}'); s.fails.append(PARTS[i].__name__)
        l,f=s.end(); return ['\n== '+u.split('/')[-1]+': '+PARTS[i].__doc__.strip()]+l,f
if __name__=='__main__':
    U=[u for u in [f'file://{R}/index.html',f'file://{R}/dist/المستحقات_المالية_الإصدار_1.1.html'] if os.path.exists(u[7:])]; fails=[]; n=0
    with ProcessPoolExecutor(4) as ex:
        for l,f in ex.map(job,[(u,i) for u in U for i in range(len(PARTS))]): print('\n'.join(l)); fails+=f; n+=sum(x.startswith('نجح') for x in l)
    print(f'\nالنتيجة: نجح {n}،','كل الاختبارات نجحت' if not fails else f'فشل {len(fails)}: {fails}'); sys.exit(1 if fails else 0)
