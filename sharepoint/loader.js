/* ZOG for SharePoint, the loader as a file. Made from loader.html by build.py, so change that one instead.
   How to use it: https://github.com/ZomBeatz/zog/tree/sharepoint/sharepoint#if-the-page-stays-empty */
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
