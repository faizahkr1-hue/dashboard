#!/usr/bin/env python3
"""اختبار شامل للمشروع في متصفح كروم دون واجهة.
المتطلبات: pip install playwright openpyxl  ثم  playwright install chromium  (أو ضبط CHROME على مسار كروم المثبت)
التشغيل: python3 tests/test_app.py"""
import json, os, sys, tempfile, openpyxl
from concurrent.futures import ProcessPoolExecutor
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
X=json.load(open(os.path.join(R,'tests','expected.json'),encoding='utf8'))
A=os.path.join(R,'samples','عينة_الملف_الأول_أوامر_صرف_بلا_سيولة.xlsx'); B=os.path.join(R,'samples','عينة_الملف_الثاني_المطالبات_المعتمدة.xlsx'); BR=os.path.join(R,'tests','عينة_عمود_معاد_تسميته.xlsx')
PAGES=['dash','sum','all','fa','fb','ctr','con','itm','pri','upd','qa','ra','rb','set','ver','guide']
TMP=tempfile.mkdtemp(); fails=[]; lines=[]
def ok(n,a,b):
    lines.append(('نجح ' if a==b else 'فشل ')+n+('' if a==b else f': {a} != {b}'))
    if a!=b: fails.append(n)
def variant(name,edit):
    wb=openpyxl.load_workbook(A); ws=wb.active; h=next(c.row for row in ws.iter_rows() for c in row if c.value=='قيمة أمر الصرف')
    edit(ws,h); f=os.path.join(TMP,f'{os.getpid()}_{name}.xlsx'); wb.save(f); return f
def run(url):
    with sync_playwright() as pw:
        b=pw.chromium.launch(**({'executable_path':os.environ['CHROME']} if os.environ.get('CHROME') else {}))
        pg=b.new_context(accept_downloads=True).new_page(); er=[]; req=[]
        pg.on('pageerror',lambda e:er.append(str(e))); pg.on('console',lambda m:er.append(m.text) if m.type=='error' else None)
        pg.on('request',lambda r:req.append(r.url) if not r.url.startswith(('file:','data:','blob:',url.split('/index')[0])) else None)
        pg.on('dialog',lambda d:d.accept())
        pg.goto(url); ok('الفتح الأول بلا أي بيانات وهمية',pg.evaluate("[M.recs.length,D.raw.A,D.raw.B,typeof demoRaw,document.querySelector('#demo').hidden]"),[0,None,None,'undefined',False])
        for t in PAGES: pg.evaluate(f"go('{t}')")
        ok('كل الصفحات تعمل قبل رفع البيانات',er,[])
        # بيانات افتراضية محفوظة من النسخة السابقة تُستبعد وتبقى الأوزان
        pg.evaluate("clearTimeout(sv);sv=0;localStorage.setItem(KEY,JSON.stringify({raw:{A:{head:['x'],rows:[['1']],rn:[2]},B:null},map:{},set:{...DEFSET(),w:{...DEFSET().w,value:50}},log:[],demo:true}))"); pg.reload()
        ok('استبعاد البيانات الافتراضية المحفوظة سابقًا',pg.evaluate("[M.recs.length,D.set.w.value]"),[0,50]); pg.evaluate("ACT.defW()")
        pg.evaluate("go('upd')"); pg.set_input_files('[data-up=A]',B); pg.wait_for_timeout(500); ok('ملف في خانة خاطئة يُنقل لخانته',pg.evaluate("!!D.raw.B&&!D.raw.A"),True)
        pg.set_input_files('[data-up=A]',A); pg.wait_for_timeout(500)
        for t in PAGES: pg.evaluate(f"go('{t}')")
        ok('كل الصفحات تعمل بعد رفع البيانات',er,[])
        pg.evaluate("go('dash')"); ok('مؤشرات اللوحة من البيانات الفعلية',pg.evaluate("[...document.querySelectorAll('#band .kc')].slice(0,4).map((e,i)=>i?+e.querySelector('b').textContent:+e.lastElementChild.textContent.replace(/,/g,''))"),[round(X['A']+X['B'],2),X['n'],X['ncon'],X['nctr']])
        ok('عدد الرسوم في اللوحة',pg.locator('#main .panel').count(),6)
        ok('عدد المطالبات',pg.evaluate('M.recs.length'),X['n'])
        ok('إجمالي الملف الأول',pg.evaluate("r2(sumOf(M.recs.filter(r=>r.src==='A')))"),X['A']); ok('إجمالي الملف الثاني',pg.evaluate("r2(sumOf(M.recs.filter(r=>r.src==='B')))"),X['B'])
        ok('عدد العقود',pg.evaluate('counts(M.recs).con'),X['ncon']); ok('عدد المقاولين',pg.evaluate('counts(M.recs).ctr'),X['nctr'])
        ok('الإجمالي حسب المقاول',pg.evaluate("Object.fromEntries(agg(M.recs,'xk').map(g=>[g.r0.contractor,r2(g.sum)]))"),X['ctr'])
        ok('الإجمالي حسب البند (رقمًا واسمًا)',pg.evaluate("Object.fromEntries(agg(M.recs,'ik').map(g=>[g.r0.itNo,r2(g.sum)]))"),X['it'])
        ok('عدد المطالبات حسب العقد',pg.evaluate("Object.fromEntries(agg(M.recs,'ck').map(g=>[g.r0.conNo,g.n]))"),X['con'])
        ok('المطابقة سليمة',pg.evaluate("M.checks.every(c=>c[1]!==null&&Math.abs(c[1]-c[2])<=0.005)"),True)
        ok('لكل مطالبة أولوية وسبب',pg.evaluate("M.recs.every(r=>PRI.includes(r.pri)&&r.why)"),True)
        pg.evaluate("go('all')"); pg.fill('#q','3205'); n1=pg.locator('#main tbody tr').count(); pg.fill('#q','بند الاستشارات'); ok('البحث بالرقم يساوي البحث بالاسم',pg.locator('#main tbody tr').count(),n1); pg.click('[data-act=clear]')
        for f,k,v in [('type','src',"'B'"),('pri','pri',"'عالية'"),('ctr','xk','M.recs[0].xk'),('con','ck','M.recs[0].ck'),('itm','ik','M.recs[0].ik'),('ord','order','M.recs[0].order')]:
            v=pg.evaluate(v); pg.select_option(f'[data-f={f}]',v); ok('التصفية: '+f,pg.locator('#main tbody tr').count(),pg.evaluate(f"(v)=>M.recs.filter(r=>r.{k}===v).length",v)); pg.click('[data-act=clear]')
        pg.select_option('[data-f=type]','B')
        with pg.expect_download() as d: pg.click('[data-act=expView]')
        f=os.path.join(TMP,f'{os.getpid()}_view.xlsx'); d.value.save_as(f); ok('تصدير الكشف المعروض يتبع التصفية',openpyxl.load_workbook(f).active.max_row-1,55); pg.click('[data-act=clear]')
        pg.evaluate("(()=>{const q=document.querySelector('#q');q.focus();q.value='3205';q.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}));q.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true}))})()"); ok('البحث من لوحة مفاتيح الجوال',pg.evaluate('V.f.q'),'3205'); pg.click('[data-act=clear]')
        pg.click('[data-sort="all|value"]'); v=pg.evaluate("[...document.querySelectorAll('#main tbody tr')].map(t=>+t.children[6].textContent.replace(/,/g,''))"); ok('الفرز تنازليًا',v==sorted(v,reverse=True),True)
        pg.evaluate("go('dash')"); pg.locator('.bars .bar').nth(3).click(); ok('الرسم يفتح الكشف مصفًى',pg.evaluate("V.tab==='all'&&Object.values(V.f).some(Boolean)"),True); pg.evaluate("V.f=F0()")
        s0=pg.evaluate('M.recs[0].score'); pg.evaluate("go('set')"); pg.fill('[data-w=value]','0'); pg.dispatch_event('[data-w=value]','change'); ok('تغيير الوزن يغير الدرجة',pg.evaluate('M.recs[0].score')!=s0,True); pg.click('[data-act=defW]'); ok('استعادة الأوزان',pg.evaluate('M.recs[0].score'),s0)
        # التعديل والإضافة والحذف
        tot=pg.evaluate('r2(sumOf(M.recs))'); pg.evaluate("go('all')"); pg.click('[data-act=addClaim]'); pg.fill('#ef [name=contract]','5500100'); pg.fill('#ef [name=ctrRaw]','شركة اختبار 1'); pg.fill('#ef [name=valRaw]','1,000.50'); pg.click('#ef button[type=submit]')
        ok('الإضافة',[pg.evaluate('M.recs.length'),pg.evaluate('r2(sumOf(M.recs))')],[X['n']+1,round(tot+1000.5,2)])
        k=pg.evaluate("M.recs.find(r=>r.src==='B'&&!r.added).key"); old=pg.evaluate(f"M.recs.find(r=>r.key==='{k}').value"); pg.evaluate(f"editForm('{k}')"); pg.fill('#ef [name=valRaw]','0.5'); pg.click('#ef button[type=submit]')
        ok('التعديل',pg.evaluate('r2(sumOf(M.recs))'),round(tot+1000.5-old+0.5,2))
        pg.evaluate(f"delRec('{k}')"); ok('الحذف',pg.evaluate('M.recs.length'),X['n'])
        pg.evaluate("go('upd')"); ok('سجل المحذوف يعرض بياناته',pg.evaluate("!document.querySelector('#main').innerText.includes('undefined')&&sheetsAll().find(s=>s.name==='التعديلات اليدوية').rows.every(r=>r[2]&&r[3]&&r[4]!=='')"),True)
        ok('البيانات الأصلية لم تتغير',pg.evaluate("D.raw.B.rows.length"),55); ok('المطابقة بعد التعديلات',pg.evaluate("M.checks.every(c=>c[1]!==null&&Math.abs(c[1]-c[2])<=0.005)"),True)
        pg.evaluate("go('upd')"); pg.locator('[data-rev]').first.click(); ok('التراجع عن تعديل',pg.evaluate("Object.keys(D.edits.del).length+D.edits.add.length+Object.keys(D.edits.mod).length"),2)
        pg.click('[data-act=clearEdits]'); ok('إلغاء كل التعديلات',[pg.evaluate('M.recs.length'),pg.evaluate('r2(sumOf(M.recs))')],[X['n'],tot])
        pg.evaluate("editForm(null,'A')"); pg.fill('#ef [name=ctrRaw]','ABC Trading'); pg.fill('#ef [name=contract]','C-1'); pg.fill('#ef [name=valRaw]','5'); pg.select_option('#esrc','B'); ok('تغيير النوع يحفظ ما كُتب',pg.input_value('#ef [name=ctrRaw]'),'ABC Trading'); pg.click('#ef button[type=submit]')
        ok('البحث لا يفرق بين حالة الأحرف',pg.evaluate("scoped({q:'abc'}).length"),1)
        pg.evaluate("go('all',{con:'C-1'})"); pg.evaluate("ACT.clearEdits()"); ok('التصفية القديمة تزول بعد حذف قيمتها',[pg.evaluate('V.f.con'),pg.evaluate('scoped().length')],['',X['n']])
        # حالات ملفات فعلية
        def bidi(ws,h): c=next(c.column for c in ws[h] if c.value=='قيمة أمر الصرف'); ws.cell(h+1,c).value='\u200f1,234.50 ر.س\u200f'
        def html(ws,h): ws.cell(h,ws.max_column+1).value='<img src=x onerror="window.PWN=1">'
        pg.evaluate("go('upd')"); pg.set_input_files('[data-up=A]',variant('bidi',bidi)); pg.wait_for_timeout(500); ok('قيمة برموز اتجاه خفية تُقرأ',pg.evaluate('M.recs[0].value'),1234.5)
        k=pg.evaluate('M.recs[0].key'); pg.evaluate(f"editForm('{k}')"); pg.fill('#ef [name=valRaw]','7'); pg.click('#ef button[type=submit]'); pg.click('[data-undo=A]'); ok('التراجع لا ينقل تعديلات الملف الملغى',[pg.evaluate('Object.keys(D.edits.mod).length'),pg.evaluate('r2(sumOf(M.recs))')],[0,tot])
        pg.set_input_files('[data-up=A]',variant('html',html)); pg.wait_for_timeout(500); pg.evaluate("go('ra')"); pg.wait_for_timeout(200); ok('عنوان عمود به وسوم يُعرض نصًا',[pg.locator('#main img').count(),pg.evaluate('window.PWN||0')],[0,0]); pg.evaluate("go('upd')"); pg.click('[data-undo=A]')
        # عمود تغير اسمه
        pg.set_input_files('[data-up=B]',BR); pg.wait_for_timeout(500); ok('عمود غير مربوط ينقل للإعدادات',pg.evaluate('V.tab'),'set')
        i=pg.evaluate("D.raw.B.head.indexOf('المبلغ')"); pg.select_option('[data-map="B|value"]',str(i)); ok('الإجمالي بعد إعادة الربط',pg.evaluate("r2(sumOf(M.recs.filter(r=>r.src==='B')))"),X['B'])
        pg.evaluate("go('upd')"); pg.click('[data-undo=B]'); ok('التراجع عن التحديث',pg.evaluate('D.raw.B.file'),os.path.basename(B))
        pg.wait_for_timeout(500); pg.reload(); ok('الحفظ المحلي بعد إعادة الفتح',pg.evaluate('[M.recs.length,r2(sumOf(M.recs))]'),[X['n'],tot])
        pg.evaluate("go('upd')")
        with pg.expect_download() as d: pg.click('[data-act=expAll]')
        f=os.path.join(TMP,f'{os.getpid()}_out.xlsx'); d.value.save_as(f); wb=openpyxl.load_workbook(f); ws=wb['الكشف الموحد']
        ok('التصدير: عدد الصفوف',ws.max_row-1,X['n']); ok('التصدير: الإجمالي',round(sum(r[7].value or 0 for r in ws.iter_rows(min_row=2)),2),round(X['A']+X['B'],2)); ok('التصدير يضم البيانات الأصلية',{'البيانات الأصلية 1','البيانات الأصلية 2'}<=set(wb.sheetnames),True)
        
        with pg.expect_download() as d: pg.click('[data-act=bak]')
        bk=os.path.join(TMP,f'{os.getpid()}_bak.json'); d.value.save_as(bk)
        pg.click('[data-act=wipe]'); pg.wait_for_timeout(500); ok('مسح البيانات من الجهاز',pg.evaluate('[M.recs.length,JSON.parse(localStorage.getItem(KEY)).raw]'),[0,{'A':None,'B':None}])
        pg.set_input_files('#rst',bk); pg.wait_for_timeout(400); ok('استعادة النسخة الاحتياطية',pg.evaluate('[M.recs.length,r2(sumOf(M.recs))]'),[X['n'],tot])
        bad=os.path.join(TMP,f'{os.getpid()}_bad.json'); open(bad,'w').write('{"raw":{"A":{"head":["x"],"rows":[[1]]}},"set":{"w":{}},"log":[]}'); pg.set_input_files('#rst',bad); pg.wait_for_timeout(300); ok('نسخة تالفة لا تمس البيانات',pg.evaluate('M.recs.length'),X['n'])
        ok('لا أخطاء في الصفحة',er,[]); ok('لا اتصال بأي خادم خارجي',req,[])
        b.close()
def job(u): lines.append('\n== '+u.split('/')[-1]); run(u); return lines,fails
if __name__=='__main__':
    U=[u for u in [f'file://{R}/index.html',f'file://{R}/dist/المستحقات_المالية_الإصدار_1.0.html'] if os.path.exists(u[7:])]
    with ProcessPoolExecutor(2,max_tasks_per_child=1) as ex: res=list(ex.map(job,U))
    for l,f in res: print('\n'.join(l)); fails+=f
    print('\nالنتيجة:', 'كل الاختبارات نجحت' if not fails else f'فشل {len(fails)}: {fails}'); sys.exit(1 if fails else 0)
