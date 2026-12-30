# ZOG on SharePoint: setup guide

This puts all 100 ZOG games on a page of your own SharePoint site. Each person's progress is kept in a list on that site, so it comes along to every computer and phone where they sign in.

It takes about ten minutes, and you do it once. The website, [zog.zombeatzmedia.com](https://zog.zombeatzmedia.com/), stays ZOG's home and works as it always did.

![ZOG on a SharePoint page](pictures/3-play.png)

## What you need

- A SharePoint Online site where you are an **owner**.
- The **Modern Script Editor** web part. It's free, but only your SharePoint admins can add it.
- A yes from whoever runs the site, if it's for work or school. It's a site full of games, after all.

## The text to copy

Open this, then press the copy button in its corner.

<details>
<summary><b>Show the text</b></summary>

<!-- build.py puts loader.html here -->
```html
<!-- ZOG for SharePoint. Paste all of this once, into the Modern Script Editor web part of a page made for it.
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
  get("web/lists/getByTitle('ZOG_Games')/items?$select=Id,Title,Code&$filter=" + encodeURIComponent("Title eq 'Starter'") + '&$top=1').then(function (j) {
    var it = (j.value || [])[0];
    if (!it || !it.Code) return offer();
    run(it.Code);
  }, function (e) { if (e.status === 404) return offer(); throw e; }).catch(oops);
})();
</script>
```
<!-- end -->

</details>

## Set it up

1. On your site, press **New**, then **Page**. Pick an empty one and call it `ZOG`.
2. Add the **Modern Script Editor** web part. A full-width section gives the games the most room.
3. Open **Edit markup** in the web part, paste the text you copied, and save.
4. Press **Publish**.
5. On the page, press **Set up ZOG** and wait until it says **All done**. It makes its own lists, and touches nothing else on the site.
6. Press **Play ZOG**. The address of the page is the one to send to people.

From then on the page opens with the games filling the whole window, over SharePoint's own bars. Players can't shrink it or open the setup. Only owners of the site can.

![The page before it's set up](pictures/1-set-up.png)

## Who can do what

| Who | Play | Progress is saved on the site | Setup | Rest of the site |
| --- | --- | --- | --- | --- |
| Owners of the site | Yes | Yes | Yes | As before |
| Members of the site | Yes | Yes | No | As before |
| Visitors of the site (they may only read) | Yes | Once you press **Let ... save** | No | As before |
| The group **ZOG Players** | Yes | Yes | No | Closed |

### People who aren't on your team

ZOG can make a SharePoint group for them. They use the same link as everybody else, without being on the team.

1. Open ZOG, press **Setup**, and press **Make the group**. You do this once.
2. Press **Add or remove players**. SharePoint opens the page of the group **ZOG Players**, where you press **New** and add people.
3. Send them the address of the ZOG page.

This is all the group gets:

| Where | What they can do |
| --- | --- |
| The page with ZOG | Open it |
| `ZOG_Games` | Read it, because the games come from there |
| `ZOG_Saves` and `ZOG_Feedback` | Add things, and see and change only their own |
| Everything else: the home page, files, other lists, other pages | Nothing |

- Try it with one person first, before you send the link around.
- Did you put ZOG on another page later? Open that page, press **Setup**, then **Put that right**.
- Can't they get in? A setting called **Limited-access user permission lockdown mode** can block groups like this one. ZOG's setup screen says so when it's on. It's under **Site settings**, **Site collection features**, and an admin can turn it off.

## The setup screen

Owners have two small buttons above the games that nobody else sees:

- **Smaller** puts ZOG back into the page, so you can get at the page itself, for example to edit it. **Full screen** fills the window again.
- **Setup** opens the setup screen. It shows what's there and lets you change these things.

![The setup screen](pictures/2-ready.png)

- **Who can save their progress.** People who may change things on the site can save. People who may only read can play too, but their progress stays in their browser. ZOG tells them so when it opens. Press **Let ... save** to change that for a group.
- **Players who aren't on the team.** Make the group [ZOG Players](#people-who-arent-on-your-team), and see who's in it.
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
| `ZOG_Games` | The games. Only owners can change this one |
| `ZOG_Saves` | One item for each person, with their progress |
| `ZOG_Feedback` | One item for each message |

If you made the group for players, there's also the SharePoint group **ZOG Players**.

To take ZOG off the site, delete these three lists, the page and the group.

## For whoever looks after this branch

The branch is ZOG as it is on `main`, plus this folder. After a new version of ZOG:

```bash
git checkout sharepoint && git merge origin/main
python3 sharepoint/build.py
node sharepoint/test/test.js
git add -A && git commit && git push
```

The build changes a few places in ZOG on the way into the package, and stops with a message when one of them no longer fits. `node sharepoint/test/server.js` opens a pretend SharePoint site on your own computer to try things on. All tests run on that one: it follows SharePoint's rules as far as we know them, but it isn't the real thing.
