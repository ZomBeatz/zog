#!/usr/bin/env python3
"""Makes the SharePoint version of ZOG from the games one folder up: python3 sharepoint/build.py

It writes these files next to this one, and they belong in the branch:
  ZOG-for-SharePoint.json   everything in one file: the games, squeezed and cut into pieces, and the starter
  version.json              what the setup screen reads to see whether there's something newer
  loader.js                 loader.html as a file, for sites whose web part can't run what's pasted
It also puts loader.html in the guide (README.md), where people copy it from.

ZOG's own files stay exactly as they are on main. The few places that assume ZOG's own website are changed here, on the way into the
package. Each change has to fit exactly once, so when ZOG changes one of those places, this stops and says which."""
import base64, gzip, hashlib, json, pathlib, re, shutil, subprocess, sys

BUILD = 1  # raise it when something in this folder changes while ZOG's own version stays the same, and put it back to 1 with a new ZOG version
PIECE = 900_000  # letters in one item. SharePoint takes about 1 MB
HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent

def swap(text, where, *pairs):
    for old, new in pairs:
        n = text.count(old)
        if n != 1: sys.exit(f'{where}: this has to be there once, but it is there {n} times:\n  {old[:160]}')
        text = text.replace(old, new)
    return text

def read(name): return (ROOT / name).read_text(encoding='utf-8')

html = read('index.html')
scripts = re.findall(r'<script src="([^"]+)"', html)
zog = re.search(r'id="version" data-v="([\d.]+)"', html).group(1)
version = f'v{zog}.{BUILD}'

# The page, without its scripts and without what only a website of its own needs
page = re.sub(r'<script.*?</script>\n?', '', html, flags=re.S)
page = re.sub(r'<link rel="(?:manifest|apple-touch-icon|icon)"[^>]*>\n?', '', page)
page = swap(page, 'index.html',
    ('<link rel="stylesheet" href="zog.css">', '<style>' + read('zog.css') + '</style>'),
    ('href="teachers.html"', 'href="#"'),
    ('Your progress can travel as a code: to another phone, to the website, or past a reinstall.', 'Your progress is kept in SharePoint, so it\'s there on every device where you sign in. It can also travel as a code, to and from the ZOG website and app.'),
    ('It goes straight to the people who make ZOG.', 'It goes to the owners of this SharePoint site.'))

files = {name: read(name) for name in scripts}
files['zog.js'] = swap(files['zog.js'], 'zog.js',
    ("form: 'https://zomello-server-production.up.railway.app/form/0c1bd02796eee2d898da4661'", "form: 'sharepoint'"),
    ("const home = /^http/.test(location.protocol) && !window.ZogApp ? location.origin + location.pathname.replace(/index\\.html$/, '') : 'https://zog.zombeatzmedia.com/', t = `${home}?school&fair=${on.join(',')}`;", "const t = ZOGSP.link(`school&fair=${on.join(',')}`);"),
    (", home = /^http/.test(location.protocol) && !window.ZogApp ? location.origin + location.pathname.replace(/index\\.html$/, '') : 'https://zog.zombeatzmedia.com/';\n  return `${home}${school ? '?school' : ''}#${tag}${small === raw ? 0 : 1}.${url64(small)}`;", ";\n  return ZOGSP.link(school ? 'school' : '', `#${tag}${small === raw ? 0 : 1}.${url64(small)}`);"),
    ("Along with your message goes the version of ZOG", "The owners can see that it came from you. Along with your message goes the version of ZOG"))
files['games/nogginfair.js'] = swap(files['games/nogginfair.js'], 'nogginfair.js', ('and your scores stay on this device.', 'and only you and the owners of this site can see your scores.'))
code = '\n;\n'.join(files[name] for name in scripts) + '\n;window.ZOG = ZOG;'
if shutil.which('node'):  # is it still good code after the changes?
    said = subprocess.run(['node', '-e', 'new Function(require("fs").readFileSync(0, "utf8"))'], input=code, text=True, capture_output=True)
    if said.returncode: sys.exit('The games have a mistake in them now:\n' + said.stderr[:600])
outside = set(re.findall(r'https?://[\w./-]+', page + code)) - {'http://www.w3.org/2000/svg', 'http://www.w3.org/1999/xhtml', 'http://www.w3.org/1999/xlink', 'http://wordlist.aspell.net/', 'https://zog.zombeatzmedia.com/'}  # names and thanks, never opened
if outside: sys.exit(f'These addresses are outside of SharePoint: {sorted(outside)}')

# The page for teachers. %%LINK?...%% becomes the address of the page ZOG is on.
teachers = re.sub(r'<script.*?</script>\n?', '', read('teachers.html'), flags=re.S)
teachers, n = re.subn(r'(<h2>What ZOG keeps, and what it sends</h2>\n<ul>\n).*?(\n</ul>)', lambda m: m.group(1) + '''<li><b>Progress is kept on this SharePoint site.</b> Levels, times, stars, crowns and coins of each player are one item in the list ZOG_Saves. Players see only their own, and the site's owners can see everyone's. A copy stays in the browser.</li>
<li><b>Nothing goes outside.</b> There are no ads, no tracking, and no accounts besides the one people already use for SharePoint.</li>
<li><b>Coins are only for the game.</b> Players earn them by finishing puzzles and spend them on hints and undos. No real money is ever involved, and nothing can be bought. No game asks anybody to bet them.</li>
<li><b>Feedback goes to the site's owners</b>, into the list ZOG_Feedback, and only when someone writes a message and presses Send. SharePoint shows them who sent it.</li>
<li><b>Words are filtered.</b> The word games don't take swear words, slurs or sexual words as guesses.</li>''' + m.group(2), teachers, flags=re.S)
if n != 1: sys.exit('teachers.html: the part about what ZOG keeps has changed')
teachers = swap(teachers, 'teachers.html',
    ('<link rel="icon" href="icon-192.png">\n', ''),
    ('free puzzles and games that run in the browser, with no ads, no accounts and no internet needed once they\'re open.', 'free puzzles and games that run right here in SharePoint, with no ads.'),
    ('<code>https://zog.zombeatzmedia.com/?school</code>', '<code>%%LINK?school%%</code>'),
    ('<code>https://zog.zombeatzmedia.com/?school=off</code>', '<code>%%LINK?school=off%%</code>'),
    ('<code>https://zog.zombeatzmedia.com/?school&amp;play=10</code>', '<code>%%LINK?school&amp;play=10%%</code>'),
    ("They aren't sent to us or kept on a server.", "They aren't kept in a list."),
    ('<li>Open it once while online and it keeps working offline after that.</li>\n', '<li>It opens where people are signed in to SharePoint, and needs a connection to start.</li>\n'),
    ('<li>If the school\'s web filter blocks it, your IT team can allow <code>zog.zombeatzmedia.com</code>. Nothing else is needed: ZOG loads everything from that one address.</li>\n', ''),
    ('<li>Each device keeps its own progress. To carry progress to another device, use Move your progress on the home screen.</li>', '<li>Progress comes along to every device where the player signs in. To bring progress from the ZOG website, use Move your progress on the home screen.</li>'))
if 'zog.zombeatzmedia.com' in teachers: sys.exit('teachers.html: there is still a link to the website in it')

raw = json.dumps({'page': page, 'teachers': teachers, 'code': code}, ensure_ascii=False).encode('utf-8')
text = base64.b64encode(gzip.compress(raw, 9, mtime=0)).decode()
sha = hashlib.sha256(text.encode()).hexdigest()[:16]
cut = [text[i:i + PIECE] for i in range(0, len(text), PIECE)]
parts = [f'<!--ech-part {i + 1}/{len(cut)} {version} {sha}-->\n{p}' for i, p in enumerate(cut)]  # the same first line as Echelon's pieces, so its loader knows them for what they are

starter = (HERE / 'starter.html').read_text(encoding='utf-8')
(HERE / 'ZOG-for-SharePoint.json').write_text(json.dumps({'what': 'ZOG for SharePoint', 'version': version, 'sha': sha, 'starter': starter, 'parts': parts}, ensure_ascii=False), encoding='utf-8')
(HERE / 'version.json').write_text(json.dumps({'version': version, 'sha': sha}) + '\n', encoding='utf-8')
loader = (HERE / 'loader.html').read_text(encoding='utf-8')
script = re.search(r'<script>\n(.*)</script>', loader, re.S).group(1)
(HERE / 'loader.js').write_text('/* ZOG for SharePoint, the loader as a file. Made from loader.html by build.py, so change that one instead.\n   How to use it: https://github.com/ZomBeatz/zog/tree/sharepoint/sharepoint#if-the-page-stays-empty */\n' + script, encoding='utf-8')
guide = (HERE / 'README.md').read_text(encoding='utf-8')
guide, n = re.subn(r'(<!-- build\.py puts loader\.html here -->\n```html\n).*?(```\n<!-- end -->)', lambda m: m.group(1) + loader + m.group(2), guide, flags=re.S)
if n != 1: sys.exit('README.md: the place for the text to copy is gone')
(HERE / 'README.md').write_text(guide, encoding='utf-8')
print(f'{version} {sha}: {len(scripts)} scripts, {len(raw) / 1e6:.2f} MB, squeezed to {len(text) / 1e6:.2f} MB in {len(cut)} pieces. Starter {len(starter) / 1e3:.0f} KB, loader {len(loader) / 1e3:.1f} KB')
