#!/usr/bin/env python3
"""يجمع المشروع في ملف HTML واحد: dist/المستحقات_المالية_الإصدار_1.0.html
التشغيل: python3 scripts/build_single.py   (لا يحتاج إنترنت ولا مكتبات خارجية)"""
import base64, os, re
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd=lambda p:open(os.path.join(R,p),encoding='utf8').read()
def data(p,mime): return f"data:{mime};base64,"+base64.b64encode(open(os.path.join(R,p),'rb').read()).decode()
MIME={'.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'}
def inline_urls(css):
    return re.sub(r'url\("\.\./(assets/[^"]+)"\)',lambda m:f'url("{data(m.group(1),MIME[os.path.splitext(m.group(1))[1]])}")',css)
html=rd('index.html')
css=inline_urls(rd('css/fonts.css'))+inline_urls(rd('css/style.css'))+rd('css/additions.css')
html=re.sub(r'<link rel="stylesheet" href="css/fonts.css"><link rel="stylesheet" href="css/style.css"><link rel="stylesheet" href="css/additions.css">',lambda m:'<style data-app>'+css+'</style>',html)
def js(m):
    s=rd('js/'+m.group(1))
    for k in ('logo.png','pattern-white.png','pattern-color.png'): s=s.replace("'assets/"+k+"'","'"+data('assets/'+k,'image/png')+"'")
    assert '</script' not in s
    return '<script data-app>'+s+'</script>'
html=re.sub(r'<script src="js/([^"]+)"></script>',js,html)
html=re.sub(r'src="(assets/[^"]+)"',lambda m:f'src="{data(m.group(1),MIME[os.path.splitext(m.group(1))[1]])}"',html)
html=html.replace("script-src 'self' file:","script-src 'unsafe-inline'").replace("style-src 'self' file: 'unsafe-inline'","style-src 'unsafe-inline'").replace("img-src 'self' file: data: blob:","img-src data: blob:").replace("font-src 'self' file: data:","font-src data:")
os.makedirs(os.path.join(R,'dist'),exist_ok=True)
out=os.path.join(R,'dist','المستحقات_المالية_الإصدار_1.0.html')
open(out,'w',encoding='utf8').write(html); print('تم:',out,len(html)//1024,'KB')
