#!/usr/bin/env python3
"""اختبار شامل للمشروع في متصفح كروم دون واجهة.
المتطلبات: pip install playwright openpyxl  ثم  playwright install chromium  (أو ضبط CHROME على مسار كروم المثبت)
التشغيل: python3 tests/test_app.py"""
import json, os, sys, tempfile, openpyxl
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
X=json.load(open(os.path.join(R,'tests','expected.json'),encoding='utf8'))
A=os.path.join(R,'samples','عينة_الملف_الأول_أوامر_صرف_بلا_سيولة.xlsx'); B=os.path.join(R,'samples','عينة_الملف_الثاني_المطالبات_المعتمدة.xlsx'); BR=os.path.join(R,'tests','عينة_عمود_معاد_تسميته.xlsx')
TMP=tempfile.mkdtemp(); fails=[]
def ok(n,a,b):
    print(('نجح ' if a==b else 'فشل '),n,'' if a==b else f'{a} != {b}')
    if a!=b: fails.append(n)
def run(url):
    with sync_playwright() as pw:
        b=pw.chromium.launch(**({'executable_path':os.environ['CHROME']} if os.environ.get('CHROME') else {}))
        pg=b.new_context(accept_downloads=True).new_page(); er=[]; req=[]
        pg.on('pageerror',lambda e:er.append(str(e))); pg.on('console',lambda m:er.append(m.text) if m.type=='error' else None)
        pg.on('request',lambda r:req.append(r.url) if not r.url.startswith(('file:','data:','blob:',url.split('/index')[0])) else None)
        pg.on('dialog',lambda d:d.accept())
        pg.goto(url); ok('تحميل البيانات الافتراضية',pg.evaluate('D.demo&&M.recs.length>0'),True)
        for t in ['dash','sum','all','fa','fb','ctr','con','itm','pri','upd','qa','ra','rb','set','ver','guide']: pg.evaluate(f"go('{t}')")
        ok('كل الصفحات تعمل دون أخطاء',er,[])
        pg.evaluate("go('upd')"); pg.set_input_files('[data-up=A]',B); pg.wait_for_timeout(500); ok('ملف في خانة خاطئة يُنقل لخانته',pg.evaluate("!!D.raw.B&&!D.raw.A"),True)
        pg.set_input_files('[data-up=A]',A); pg.wait_for_timeout(500)
        ok('عدد المطالبات',pg.evaluate('M.recs.length'),X['n'])
        ok('إجمالي الملف الأول',pg.evaluate("r2(sumOf(M.recs.filter(r=>r.src==='A')))"),X['A']); ok('إجمالي الملف الثاني',pg.evaluate("r2(sumOf(M.recs.filter(r=>r.src==='B')))"),X['B'])
        ok('عدد العقود',pg.evaluate('counts(M.recs).con'),X['ncon']); ok('عدد المقاولين',pg.evaluate('counts(M.recs).ctr'),X['nctr'])
        ok('الإجمالي حسب المقاول',pg.evaluate("Object.fromEntries(agg(M.recs,'xk').map(g=>[g.r0.contractor,r2(g.sum)]))"),X['ctr'])
        ok('الإجمالي حسب البند (رقمًا واسمًا)',pg.evaluate("Object.fromEntries(agg(M.recs,'ik').map(g=>[g.r0.itNo,r2(g.sum)]))"),X['it'])
        ok('عدد المطالبات حسب العقد',pg.evaluate("Object.fromEntries(agg(M.recs,'ck').map(g=>[g.r0.conNo,g.n]))"),X['con'])
        ok('المطابقة سليمة',pg.evaluate("M.checks.every(c=>c[1]!==null&&Math.abs(c[1]-c[2])<=0.005)"),True)
        ok('لكل مطالبة أولوية وسبب',pg.evaluate("M.recs.every(r=>PRI.includes(r.pri)&&r.why)"),True)
        pg.evaluate("go('all')"); pg.fill('#q','3205'); n1=pg.locator('#main tbody tr').count(); pg.fill('#q','بند الاستشارات'); ok('البحث بالرقم يساوي البحث بالاسم',pg.locator('#main tbody tr').count(),n1); pg.click('[data-act=clear]')
        pg.click('[data-sort="all|value"]'); v=pg.evaluate("[...document.querySelectorAll('#main tbody tr')].map(t=>+t.children[6].textContent.replace(/,/g,''))"); ok('الفرز تنازليًا',v==sorted(v,reverse=True),True)
        pg.evaluate("go('dash')"); pg.locator('.bars .bar').nth(3).click(); ok('الرسم يفتح الكشف مصفًى',pg.evaluate("V.tab==='all'&&Object.values(V.f).some(Boolean)"),True); pg.evaluate("V.f=F0()")
        s0=pg.evaluate('M.recs[0].score'); pg.evaluate("go('set')"); pg.fill('[data-w=value]','0'); pg.dispatch_event('[data-w=value]','change'); ok('تغيير الوزن يغير الدرجة',pg.evaluate('M.recs[0].score')!=s0,True); pg.click('[data-act=defW]'); ok('استعادة الأوزان',pg.evaluate('M.recs[0].score'),s0)
        # التعديل والإضافة والحذف
        tot=pg.evaluate('r2(sumOf(M.recs))'); pg.evaluate("go('all')"); pg.click('[data-act=addClaim]'); pg.fill('#ef [name=contract]','5500100'); pg.fill('#ef [name=ctrRaw]','شركة اختبار 1'); pg.fill('#ef [name=valRaw]','1,000.50'); pg.click('#ef button[type=submit]')
        ok('الإضافة',[pg.evaluate('M.recs.length'),pg.evaluate('r2(sumOf(M.recs))')],[X['n']+1,round(tot+1000.5,2)])
        k=pg.evaluate("M.recs.find(r=>r.src==='B'&&!r.added).key"); old=pg.evaluate(f"M.recs.find(r=>r.key==='{k}').value"); pg.evaluate(f"editForm('{k}')"); pg.fill('#ef [name=valRaw]','0.5'); pg.click('#ef button[type=submit]')
        ok('التعديل',pg.evaluate('r2(sumOf(M.recs))'),round(tot+1000.5-old+0.5,2))
        pg.evaluate(f"delRec('{k}')"); ok('الحذف',pg.evaluate('M.recs.length'),X['n'])
        ok('البيانات الأصلية لم تتغير',pg.evaluate("D.raw.B.rows.length"),55); ok('المطابقة بعد التعديلات',pg.evaluate("M.checks.every(c=>c[1]!==null&&Math.abs(c[1]-c[2])<=0.005)"),True)
        pg.evaluate("go('upd')"); pg.locator('[data-rev]').first.click(); ok('التراجع عن تعديل',pg.evaluate("Object.keys(D.edits.del).length+D.edits.add.length+Object.keys(D.edits.mod).length"),2)
        pg.click('[data-act=clearEdits]'); ok('إلغاء كل التعديلات',[pg.evaluate('M.recs.length'),pg.evaluate('r2(sumOf(M.recs))')],[X['n'],tot])
        # عمود تغير اسمه
        pg.set_input_files('[data-up=B]',BR); pg.wait_for_timeout(500); ok('عمود غير مربوط ينقل للإعدادات',pg.evaluate('V.tab'),'set')
        i=pg.evaluate("D.raw.B.head.indexOf('المبلغ')"); pg.select_option('[data-map="B|value"]',str(i)); ok('الإجمالي بعد إعادة الربط',pg.evaluate("r2(sumOf(M.recs.filter(r=>r.src==='B')))"),X['B'])
        pg.evaluate("go('upd')"); pg.click('[data-undo=B]'); ok('التراجع عن التحديث',pg.evaluate('D.raw.B.file'),os.path.basename(B))
        pg.wait_for_timeout(500); pg.reload(); ok('الحفظ المحلي بعد إعادة الفتح',pg.evaluate('[D.demo,M.recs.length]'),[False,X['n']])
        pg.evaluate("go('upd')")
        with pg.expect_download() as d: pg.click('[data-act=expAll]')
        f=os.path.join(TMP,'out.xlsx'); d.value.save_as(f); wb=openpyxl.load_workbook(f); ws=wb['الكشف الموحد']
        ok('التصدير: عدد الصفوف',ws.max_row-1,X['n']); ok('التصدير: الإجمالي',round(sum(r[7].value or 0 for r in ws.iter_rows(min_row=2)),2),round(X['A']+X['B'],2)); ok('التصدير يضم البيانات الأصلية',{'البيانات الأصلية 1','البيانات الأصلية 2'}<=set(wb.sheetnames),True)
        pg.click('[data-act=wipe]'); ok('مسح البيانات من الجهاز',pg.evaluate('D.demo'),True)
        ok('لا أخطاء في الصفحة',er,[]); ok('لا اتصال بأي خادم خارجي',req,[])
        b.close()
for u in [f'file://{R}/index.html',f'file://{R}/dist/المستحقات_المالية_الإصدار_1.0.html']:
    if 'dist' in u and not os.path.exists(u[7:]): continue
    print('\n==',u.split('/')[-1]); run(u)
print('\nالنتيجة:', 'كل الاختبارات نجحت' if not fails else f'فشل {len(fails)}: {fails}'); sys.exit(1 if fails else 0)
