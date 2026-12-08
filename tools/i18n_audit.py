import json, re, os, sys, html
from html.parser import HTMLParser
ROOT = sys.argv[1]
SKIP_DIRS = ['pages/ui-components', 'pages/extra', 'app/components']  # demo template pages not routed
def load(p):
    return json.load(open(p, encoding='utf-8-sig'))
def flat(d, pre=''):
    out = {}
    for k, v in d.items():
        kk = pre + k
        if isinstance(v, dict): out.update(flat(v, kk + '.'))
        else: out[kk] = v
    return out
en = flat(load(f'{ROOT}/src/assets/i18n/en.json')); ar = flat(load(f'{ROOT}/src/assets/i18n/ar.json'))
files = []
for dp, dn, fn in os.walk(f'{ROOT}/src'):
    if 'node_modules' in dp or any(s in dp.replace('\\','/') for s in SKIP_DIRS): continue
    for f in fn:
        if f.endswith(('.html', '.ts')) and not f.endswith('.spec.ts'): files.append(os.path.join(dp, f))
used = {}
pat = [re.compile(r"""['"]([A-Za-z0-9_.\- ]+?)['"]\s*\|\s*translate"""),
       re.compile(r"""instant\(\s*['"]([A-Za-z0-9_.\- ]+?)['"]"""),
       re.compile(r"""translate\.get\(\s*['"]([A-Za-z0-9_.\- ]+?)['"]"""),
       re.compile(r"""tr\(\s*['"]([A-Za-z0-9_.\- ]+?)['"]""")]
# any string literal that looks like a key of a known namespace (alert.confirm('x.y'), key: 'x.y', ...)
NS = sorted(set(k.split('.')[0] for k in list(en) + list(ar)) | {'evaluation', 'workflow', 'statuses', 'errorMsg', 'pendingRequests'})
pat.append(re.compile(r"""['"`]((?:%s)\.[A-Za-z0-9_\-]+(?:\.[A-Za-z0-9_\-]+)*)['"`]""" % '|'.join(map(re.escape, NS))))
dyn = set()
def strip_comments(f, s):
    if f.endswith('.html'): return re.sub(r'<!--.*?-->', '', s, flags=re.S)
    s = re.sub(r'/\*.*?\*/', '', s, flags=re.S)
    return re.sub(r'(?m)^\s*//.*$', '', s)
for f in files:
    s = strip_comments(f, open(f, encoding='utf-8').read())
    for p in pat:
        for m in p.finditer(s): used.setdefault(m.group(1), set()).add(os.path.relpath(f, ROOT))
    for m in re.finditer(r"""['"]([A-Za-z0-9_.]+\.)['"]\s*\+""", s): dyn.add(m.group(1))
# keys referenced from data files: name: 'a.b'
for f in files:
    if '/base/data/' in f or 'sidebar-data' in f or '/data/' in f:
        s = open(f, encoding='utf-8').read()
        for m in re.finditer(r"""name:\s*['"]([A-Za-z0-9_]+\.[A-Za-z0-9_.]+)['"]""", s): used.setdefault(m.group(1), set()).add(os.path.relpath(f, ROOT))
# sidebar dynamic
sb = open(f'{ROOT}/src/app/layouts/full/sidebar/sidebar-data.ts', encoding='utf-8').read()
sb = re.sub(r'/\*.*?\*/', '', sb, flags=re.S); sb = re.sub(r'//.*', '', sb)
for m in re.finditer(r"\bid:\s*'([^']+)'", sb): used.setdefault('nav.sections.' + m.group(1), set()).add('sidebar-data')
for m in re.finditer(r"\blabel:\s*'([^']+)'", sb): used.setdefault('nav.items.' + m.group(1), set()).add('sidebar-data')
missing_en = sorted(k for k in used if k not in en and k and not k.endswith('.'))
missing_ar = sorted(k for k in used if k not in ar and k and not k.endswith('.'))
only_en = sorted(k for k in en if k not in ar); only_ar = sorted(k for k in ar if k not in en)
# hard coded text
class P(HTMLParser):
    def __init__(s): super().__init__(); s.hits = []; s.stack = []
    def handle_starttag(s, t, a):
        s.stack.append(t)
        for k, v in a:
            if k in ('placeholder', 'label', 'mattooltip', 'title', 'aria-label', 'alt') and v and re.search('[A-Za-z\u0600-\u06FF]{2}', v) and '{{' not in v and k not in ('alt','aria-label'):
                s.hits.append((s.getpos()[0], f'@{k}="{v}"'))
    def handle_endtag(s, t):
        if s.stack: s.stack.pop()
    def handle_data(s, d):
        if s.stack and s.stack[-1] in ('script', 'style', 'mat-icon', 'code'): return
        t = re.sub(r'\{\{.*?\}\}', '', d, flags=re.S).strip()
        t = re.sub(r'@(if|else|for|switch|case)[^{]*\{|\}', '', t).strip()
        if re.search('[A-Za-z\u0600-\u06FF]{2}', t): s.hits.append((s.getpos()[0], t[:80]))
hard = {}
for f in files:
    if not f.endswith('.html'): continue
    s = open(f, encoding='utf-8').read()
    s = re.sub(r'<!--.*?-->', '', s, flags=re.S)
    p = P(); 
    try: p.feed(s)
    except Exception as e: pass
    if p.hits: hard[os.path.relpath(f, ROOT)] = p.hits
# inline templates in ts
for f in files:
    if not f.endswith('.ts'): continue
    s = open(f, encoding='utf-8').read()
    m = re.search(r'template:\s*`(.*?)`', s, re.S)
    if m:
        p = P(); p.feed(re.sub(r'<!--.*?-->', '', m.group(1), flags=re.S))
        if p.hits: hard[os.path.relpath(f, ROOT)] = p.hits
mode = sys.argv[2] if len(sys.argv) > 2 else 'summary'
print(f'used keys: {len(used)}  en keys: {len(en)}  ar keys: {len(ar)}')
print(f'missing in en: {len(missing_en)}  missing in ar: {len(missing_ar)}  only-en: {len(only_en)} only-ar: {len(only_ar)}  dynamic prefixes: {sorted(dyn)}')
print(f'files with hard-coded text: {len(hard)}  total hits: {sum(len(v) for v in hard.values())}')
if mode == 'full':
    print('\n== MISSING EN'); [print(' ', k, sorted(used[k])[:2]) for k in missing_en]
    print('\n== MISSING AR'); [print(' ', k) for k in missing_ar if k not in missing_en]
    print('\n== ONLY EN'); [print(' ', k) for k in only_en]
    print('\n== ONLY AR'); [print(' ', k) for k in only_ar]
if mode in ('full', 'hard'):
    print('\n== HARD-CODED')
    for f, h in sorted(hard.items()):
        print(f'-- {f} ({len(h)})')
        for ln, t in h[:400]: print(f'   {ln}: {t}')
