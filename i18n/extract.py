import re, json, html, sys
from html.parser import HTMLParser
BASE='./'
FILES_JS=['pt-physio.js','pt-pro.js','pt-chat.js','pt-cal.js','pt-hub.js','pt-dash.js','pp-media.js','pp-update.js','pt-photos.js','pp-emoji.js','pt-print.js']
out=set()
LET=re.compile(r'[A-Za-zÄÖÜäöüß]')
def ok(t):
    t=t.strip()
    if len(t)<2 or len(t)>600: return False
    if not LET.search(t): return False
    if re.fullmatch(r'[a-z0-9_\-\.#:/]+',t) and not re.fullmatch(r'[a-zäöüß]{3,20}',t): return False
    if re.search(r'[_]|\d[a-z]|^[a-z]+-[a-z]+$',t) and ' ' not in t: return False
    if re.fullmatch(r'[A-Za-z0-9_\-]+\(.*',t): return False
    if re.search(r'^(https?:|mailto:|tel:|data:|/|\.|#)',t): return False
    if re.search(r'[{};=]|=>|\bfunction\b|\bvar\b|\breturn\b|px\b|rgba?\(|\.js\b|\.css\b|\.png\b|!important',t): return False
    if re.fullmatch(r'[A-Z_]{2,}',t) and t not in ('GKV','PKV'): return False
    if re.fullmatch(r'[\w\-]+(\s+[\w\-]+)*',t) and ' ' in t and t==t.lower() and not re.search('[äöüß]',t) and len(t.split())<=4 and all(len(w)<12 for w in t.split()) and re.search(r'\b(dw|dc|pp|pt|db|st|btn|card|show|active|on|off|hidden|flex|grid|block|none|auto)\b',t): return False
    # must look German-ish/UI-ish: contains uppercase start or umlaut or space
    if not (re.search(r'[A-ZÄÖÜ]',t) or re.search('[äöüß]',t) or ' ' in t or re.fullmatch(r'[a-zäöüß]{3,20}',t)): return False
    if re.fullmatch(r'[a-z]+[A-Z]\w*',t): return False  # camelCase
    return True
def add(t):
    t=html.unescape(t)
    for part in re.split(r'\n+',t):
        p=re.sub(r'\s+',' ',part).strip()
        p=re.sub(r'^[)\]"\'>\s,+]+','',p); p=re.sub(r'[\s"\'(<+,]+$','',p).strip()
        if re.fullmatch(r'[MLQCZHVAmlqczhva0-9\s.,\-]+',p): continue
        if ok(p):
            out.add(p)
            if p.endswith(':') and ok(p[:-1].strip()): out.add(p[:-1].strip())
def add_markup(s):
    # string that may contain tags → text segments
    if '<' in s or '>' in s:
        for seg in re.split(r'<[^>]*>',s):
            if '>' in seg: seg=seg.rsplit('>',1)[1]
            if '<' in seg: seg=seg.split('<',1)[0]
            add(seg)
        for m in re.finditer(r'(?:placeholder|title|aria-label|alt)=\\?["\']([^"\'\\]+)',s): add(m.group(1))
    else: add(s)
class P(HTMLParser):
    def __init__(s): super().__init__(convert_charrefs=True); s.skip=0; s.scripts=[]
    def handle_starttag(s,tag,attrs):
        if tag in('script','style'): s.skip+=1
        for k,v in attrs:
            if k in('placeholder','title','aria-label','alt') and v: add(v)
            if k=='value' and v and tag=='input' and dict(attrs).get('type') in('button','submit'): add(v)
            if k=='content' and v and dict(attrs).get('name')=='description': add(v)
    def handle_endtag(s,tag):
        if tag in('script','style'): s.skip-=1
    def handle_data(s,d):
        if s.skip: s.scripts.append(d)
        else: add(d)
COMB=re.compile(r"(['\"])((?:(?!\1)[^\\\n]|\\.){0,120})\1\s*\+\s*[\w.$()\[\]'\"]{1,40}?\s*\+\s*(['\"])((?:(?!\3)[^\\\n]|\\.){0,120})\3")
def combos(src):
    for m in COMB.finditer(src):
        a,b=m.group(2),m.group(4)
        if '<' in a+b or '>' in a+b: continue
        if not (a.strip() or b.strip()): continue
        j=(a+'1'+b).replace("\\'","'")
        add(j)
def js_strings(src):
    combos(src)
    # strip comments roughly
    src=re.sub(r'(?m)^\s*//.*$','',src)
    for m in re.finditer(r"'((?:[^'\\\n]|\\.)*)'|\"((?:[^\"\\\n]|\\.)*)\"|`((?:[^`\\]|\\.)*)`",src):
        s=m.group(1) if m.group(1) is not None else m.group(2) if m.group(2) is not None else m.group(3)
        if s is None: continue
        s=s.replace("\\'","'").replace('\\"','"').replace('\\n','\n')
        if m.group(3) is not None:
            for seg in re.split(r'\$\{[^}]*\}',s): add_markup(seg)
        else: add_markup(s)
p=P(); doc=open(BASE+'index.html',encoding='utf-8').read(); p.feed(doc)
for sc in p.scripts: 
    if len(sc)<400000: js_strings(sc)
for f in FILES_JS: js_strings(open(BASE+f,encoding='utf-8').read())
res=sorted(out)
json.dump(res,open('i18n/physio-ui-de.json','w'),ensure_ascii=False,indent=0)
print(len(res), sum(len(x) for x in res))
