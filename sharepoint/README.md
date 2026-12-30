# ZOG on SharePoint: setup guide

This puts all 100 ZOG games on a page of your own SharePoint site. Each person's progress is kept in a list on that site, so it comes along to every computer and phone where they sign in.

It takes about ten minutes, and you do it once. The website, [zog.zombeatzmedia.com](https://zog.zombeatzmedia.com/), stays ZOG's home and works as it always did.

![ZOG on a SharePoint page](pictures/3-play.png)

## What you need

- A SharePoint Online site where you are an **owner**.
- The **Modern Script Editor** web part. It's free, but only your SharePoint admins can add it. If Echelon runs on your site, you have it already.
- A yes from whoever runs the site, if it's for work or school. It's a site full of games, after all.

## The text to copy

You need this in both ways below. Open it, then press the copy button in its corner.

<details>
<summary><b>Show the text</b></summary>

<!-- build.py puts loader.html here -->
```html
<!-- ZOG for SharePoint. Paste all of this once: into the Modern Script Editor web part of a page,
     or, on a site that has Echelon, into the Payload of a new AppRegistry item named ZOG.
     Guide: https://github.com/ZomBeatz/zog/tree/sharepoint/sharepoint -->
<div id="zog-mount"></div>
<script>
(function () {
  var mount = document.getElementById('zog-mount');
  if (!mount || mount.getAttribute('data-go')) return;
  mount.setAttribute('data-go', '1');

  var FROM = 'https://raw.githubusercontent.com/ZomBeatz/zog/sharepoint/sharepoint/ZOG-for-SharePoint.json';
  var FILE = 'https://github.com/ZomBeatz/zog/blob/sharepoint/sharepoint/ZOG-for-SharePoint.json';
  var say = function (html) {
    mount.innerHTML = '<div style="padding:18px 20px;font:15px/1.55 Segoe UI,system-ui,sans-serif;color:#f1ede2;background:#17151f;border-radius:12px;margin:8px 0">' + html + '</div>';
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); };
  if ((new URLSearchParams(location.search).get('mode') || '').toLowerCase() === 'edit') return say('<b>ZOG</b> is paused while the page is being edited.');

  var site = (window._spPageContextInfo && _spPageContextInfo.webAbsoluteUrl) ||
    ((location.href.match(/(https:\/\/[^\/]+\/(?:sites|teams)\/[^\/?#]+)/i) || [])[1]) || location.origin;
  var get = function (path) {
    return fetch(site + '/_api/' + path, { headers: { Accept: 'application/json;odata=nometadata' }, credentials: 'same-origin', cache: 'no-store' }).then(function (r) {
      if (r.ok) return r.json(); var e = new Error('SharePoint answered ' + r.status); e.status = r.status; throw e;
    });
  };

  // Puts a kept page here and runs its script.
  var run = function (html) {
    var tpl = document.createElement('template'); tpl.innerHTML = html;
    var scripts = Array.prototype.slice.call(tpl.content.querySelectorAll('script'));
    scripts.forEach(function (s) { s.parentNode.removeChild(s); });
    mount.innerHTML = ''; mount.appendChild(tpl.content);
    scripts.forEach(function (s) {
      try { new Function(s.textContent)(); } catch (e) { console.error('[ZOG]', e); say('<b>ZOG did not start:</b> ' + esc(e.message)); }
    });
  };

  // Not set up yet: an owner gets a button, anyone else hears who to ask.
  var offer = function () {
    return get('web/effectivebasepermissions').then(function (p) {
      if (!(Number(p.Low) & 0x2000000)) return say('<b>ZOG</b> isn\'t set up here yet. Ask an owner of this site to open this page once.');
      say('<b style="font-size:19px">ZOG</b><br>Setting it up takes about a minute. The games come from ZOG\'s page on GitHub and are saved in this site.' +
        '<div style="margin:14px 0 10px"><button type="button" id="zog-get" style="font:600 16px Segoe UI,system-ui,sans-serif;padding:10px 18px;border:0;border-radius:10px;background:#b4e04a;color:#17151f;cursor:pointer">Set up ZOG</button></div>' +
        '<div id="zog-said" role="status"></div>' +
        '<div style="color:#aca4bd;font-size:14px">Is GitHub blocked where you are? <a style="color:#b4e04a" target="_blank" rel="noopener" href="' + FILE + '">Download this file</a> somewhere else, then choose it here: <input type="file" id="zog-file" accept=".json" aria-label="The file with ZOG in it"></div>');
      var said = document.getElementById('zog-said'), b = document.getElementById('zog-get');
      var use = function (text) {
        var pack; try { pack = JSON.parse(text); } catch (e) { /* told below */ }
        if (!pack || pack.what !== 'ZOG for SharePoint' || !pack.starter) throw new Error('that isn\'t the file with ZOG in it');
        window.ZOG_PACK = pack; run(pack.starter);
      };
      var bad = function (e) { b.disabled = false; said.textContent = 'That didn\'t work: ' + e.message + '.'; };
      b.onclick = function () {
        b.disabled = true; said.textContent = 'Getting the games...';
        fetch(FROM + '?t=' + Date.now(), { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) {
          if (!r.ok) throw new Error('GitHub answered ' + r.status); return r.text();
        }, function () { throw new Error('GitHub can\'t be reached from here. Use the file instead'); }).then(use).catch(bad);
      };
      document.getElementById('zog-file').onchange = function () { var f = this.files[0]; if (f) f.text().then(use).catch(bad); };
    });
  };

  var oops = function (e) { say('<b>ZOG did not start:</b> ' + esc(e.message)); };
  if (mount.closest('#ech-mount')) return offer().catch(oops); // this text is the item itself, so nothing has been set up yet
  get("web/lists/getByTitle('AppRegistry')/items?$select=Id,Title,Payload&$filter=" + encodeURIComponent("Title eq 'ZOG'") + '&$top=1').then(function (j) {
    var it = (j.value || [])[0], text = it && it.Payload || '';
    if (!text || text.indexOf('id="zog-mount"') >= 0) return offer();
    run(text);
  }, function (e) { if (e.status === 404) return offer(); throw e; }).catch(oops);
})();
</script>
```
<!-- end -->

</details>

Now pick your way:

- **[Echelon is on this site](#echelon-is-on-this-site)**: one new item in a list you already have.
- **[It's a site without Echelon](#a-site-without-echelon)**: one new page.

## Echelon is on this site

1. Go to **Site contents**, then **AppRegistry**, and press **New**.
2. In **Title**, type `ZOG`.
3. In **Payload**, paste the text you copied. Save.
4. Open your Echelon page with `?app=ZOG` at the end of its address, like this: `https://yourname.sharepoint.com/sites/YourSite/SitePages/Echelon.aspx?app=ZOG`
5. Press **Set up ZOG** and wait until it says **All done**.
6. Press **Play ZOG**. The address of that page is the one to send to people.

Echelon itself doesn't change. Everyone in Echelon Users can play right away, and their progress is saved.

## A site without Echelon

1. On your site, press **New**, then **Page**. Pick an empty one and call it `ZOG`.
2. Add the **Modern Script Editor** web part. A full-width section gives the games the most room.
3. Open **Edit markup** in the web part, paste the text you copied, and save.
4. Press **Publish**.
5. On the page, press **Set up ZOG** and wait until it says **All done**. It makes the lists it needs by itself.
6. Press **Play ZOG**. The address of the page is the one to send to people.

![The page before it's set up](pictures/1-set-up.png)

## The setup screen

Owners see a small **Setup** button above the games. It shows what's there and lets you change three things.

![The setup screen](pictures/2-ready.png)

- **Who can save their progress.** People who may change things on the site can save. People who may only read can play too, but their progress stays in their browser. Press **Let ... save** to change that for a group.
- **Who can change the games.** Only owners should be able to. If it says others can, press **Only let owners change it**.
- **Look for a newer version.** When there's one, press **Get it**. Everyone has it the next time they open the page.

## If GitHub is blocked

The setup gets the games from this page on GitHub. If your network doesn't allow that:

1. On a computer that can reach GitHub, open **[ZOG-for-SharePoint.json](ZOG-for-SharePoint.json)** and press the download button at the top right of the file.
2. On the setup screen, choose that file next to **Is GitHub blocked where you are?**

New versions work the same way: download the file again and choose it on the setup screen.

## If the page stays empty

Since 2026 Microsoft blocks some kinds of script on SharePoint pages.

1. **Ask your admins to update the Modern Script Editor.** [Version 1.0.27](https://github.com/pnp/sp-dev-fx-webparts/tree/main/samples/react-script-editor), from November 2025, was made for the new rules.
2. **Or keep the text as a file.** Download **[loader.js](loader.js)** and upload it to **Site Assets** on your site. Then put only these two lines in the web part, with your own site's name in them:

```html
<div id="zog-mount"></div>
<script src="/sites/YourSite/SiteAssets/loader.js"></script>
```

## Good to know

- **It needs a connection to start.** That's the one big difference with the website and the app. If the connection drops while you play, ZOG says so and saves once it's back.
- **The first time takes a little longer.** The games are about 2 MB. After that they come from the browser.
- **Bring your progress along.** On the website, tap **Move your progress** and **Copy my code**. In ZOG on SharePoint, open the same page, paste it and tap **Load it**.
- **Who sees what.** People see only their own progress. Owners of the site can see everyone's.
- **Feedback stays on your site.** Messages from the feedback page go to the list `ZOG_Feedback`, with the picture as an attachment. SharePoint shows who sent them. Nothing goes to the makers of ZOG.
- **Two devices at once.** If you played on another device in the meantime, ZOG says so and asks which progress to go on with.
- **For a class.** The links for teachers, like school mode and your own word lists, open your SharePoint page.

## What it puts on your site

| Where | What |
| --- | --- |
| `AppRegistry` | The item `ZOG`, and the games in items that start with `ZOG-Part-` |
| `ZOG_Saves` | One item for each person, with their progress |
| `ZOG_Feedback` | One item for each message |

To take ZOG off the site, delete those lists and items and the page. If Echelon is on your site, keep `AppRegistry` and its other items.

## For whoever looks after this branch

The branch is ZOG as it is on `main`, plus this folder. After a new version of ZOG:

```bash
git checkout sharepoint && git merge origin/main
python3 sharepoint/build.py
node sharepoint/test/test.js
git add -A && git commit && git push
```

The build changes a few places in ZOG on the way into the package, and stops with a message when one of them no longer fits. `node sharepoint/test/server.js` opens a pretend SharePoint site on your own computer to try things on. All tests run on that one: it follows SharePoint's rules as far as we know them, but it isn't the real thing.
