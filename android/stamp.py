#!/usr/bin/env python3
"""Tells phones that there's something new. Run it after every change to the website's files, or nobody gets that change.
  android/stamp.py                 after a change
  android/stamp.py 37 4.5          also makes it version 4.5 (37 = Android's own count, one higher each time)
  android/stamp.py --check         only checks that it was run"""
import glob, hashlib, json, os, re, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); args = sys.argv[1:]; check = args == ['--check']
read = lambda f: open(f, encoding='utf-8').read()
def write(f, s):
    if s != read(f): open(f, 'w', encoding='utf-8').write(s)
M, I = 'android/AndroidManifest.xml', 'index.html'
if len(args) == 2: write(M, re.sub(r'versionName="[^"]+"', f'versionName="{args[1]}"', re.sub(r'versionCode="\d+"', f'versionCode="{args[0]}"', read(M))))
name = re.search(r'versionName="([^"]+)"', read(M)).group(1); page = re.sub(r'(id="version" data-v=")[^"]*', r'\g<1>' + name, read(I)); wrong = []
if check and page != read(I): wrong.append(f"{I} doesn't say version {name}")
if not check: write(I, page)
sw = read('sw.js'); files = json.loads(re.search(r'const FILES = (\[.*?\]);', sw, re.S).group(1)); h = hashlib.sha256()
for f in sorted(x for x in files if x != './'): h.update(open(f, 'rb').read())
new = re.sub(r"'zog-[0-9a-f]+'", f"'zog-{h.hexdigest()[:10]}'", sw)
if check and new != sw: wrong.append("the files changed after the last run, so phones wouldn't get the change")
if not check: write('sw.js', new)
wrong += [f'{g} is missing from sw.js or index.html' for g in glob.glob('games/*.js') if g not in files or g not in page]
print(f'version {name}, {len(files)} files', '| PROBLEMS: ' + '; '.join(wrong) if wrong else '| fine'); sys.exit(bool(wrong))
