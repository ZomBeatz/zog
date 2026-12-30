// A pretend SharePoint site, to try ZOG on without a real one: node sharepoint/test/server.js, then open http://localhost:4300/sites/Team/SitePages/Games.aspx
// It knows lists, items, groups and who may do what, and it refuses what SharePoint refuses. The cookie as=owner|member|visitor|other|guest|player|stranger picks who you are.
const http = require('http'), fs = require('fs'), path = require('path'), HERE = path.join(__dirname, '..');
const ROLE = { 1: { Id: 1073741825, Name: 'Limited Access', RoleTypeKind: 1, Hidden: true, BasePermissions: { High: '48', Low: '134287360' } }, 2: { Id: 1073741826, Name: 'Read', RoleTypeKind: 2, BasePermissions: { High: '176', Low: '138612833' } }, 3: { Id: 1073741827, Name: 'Contribute', RoleTypeKind: 3, BasePermissions: { High: '432', Low: '1011028719' } }, 5: { Id: 1073741829, Name: 'Full Control', RoleTypeKind: 5, BasePermissions: { High: '2147483647', Low: '4294967295' } }, 6: { Id: 1073741830, Name: 'Edit', RoleTypeKind: 6, BasePermissions: { High: '432', Low: '1011030767' } } };
const GROUPS = { 3: 'Team Owners', 4: 'Team Visitors', 5: 'Team Members', 100: 'Game Night' }, PEOPLE = { owner: [11, 3], member: [12, 5], visitor: [13, 4], other: [14, 5], guest: [15, 100], player: [16, 0], stranger: [17, 0] }, HOME = '/sites/Team/'; // the last two aren't on the team

function site({ guests } = {}) {
  const S = { lists: {}, calls: [], pass: 'pass1', web: { 3: [5], 5: [6], 4: [2], ...(guests ? { 100: [2] } : {}) }, bin: 0, fail: null, joined: {}, features: [], files: Object.fromEntries(['SitePages/Home.aspx', 'SitePages/Games.aspx', 'SitePages/File.aspx', 'SiteAssets/loader.js'].map(f => [HOME + f, { roles: null }])), groups: Object.fromEntries(Object.entries(GROUPS).filter(([k]) => guests || k !== '100')) }; let nextId = 1;
  const J = (status, o) => ({ status, type: 'application/json', body: o === undefined ? '' : JSON.stringify(o) }), no = (status, m) => J(status, { 'odata.error': { message: { value: m } } }), denied = () => no(403, 'Access denied. You do not have permission to perform this action or access this resource.');
  const newList = (Title, fields = []) => S.lists[Title] = { Title, fields: ['Id', 'Title', 'AuthorId', 'Modified', ...fields], items: [], roles: null, ReadSecurity: 1, WriteSecurity: 1, EnableVersioning: true, files: {} }; S.newList = newList;
  const groups = who => [PEOPLE[who][1], ...Object.keys(S.joined).filter(g => S.joined[g].includes(who))], may = (who, L, bit) => groups(who).flatMap(g => (L && L.roles || S.web)[g] || []).some(r => (Number(ROLE[r].BasePermissions.Low) & bit) !== 0);
  S.opens = (who, file) => !S.files[file] || may(who, S.files[file], 1); // can this person open that page or file?
  /** What can be done with the rights on a list, a page or a file (L). As on a real site, a group that gets something here also gets Limited Access to the site. */
  function guard(L, rest, boss) {
    if (rest === '/roleassignments') return boss ? J(200, assignments(L.roles || S.web)) : denied(); if (/^\/breakroleinheritance/.test(rest)) { if (!boss) return denied(); L.roles = L.roles || Object.fromEntries(Object.entries(S.web).map(([k, r]) => [k, r.filter(n => n > 1)]).filter(([, r]) => r.length)); return J(200, {}); }
    const m = rest.match(/^\/roleassignments\/(add|remove)roleassignment\(principalid=(\d+),roledefid=(\d+)\)$/); if (!m) return null; if (!boss) return denied(); if (!L.roles) return no(400, 'This list inherits permissions.'); const R = L.roles[m[2]] = (L.roles[m[2]] || []).filter(k => k !== kind(m[3])); if (m[1] === 'add') { R.push(kind(m[3])); S.web[m[2]] = S.web[m[2]] || [1]; } if (!R.length) delete L.roles[m[2]]; return J(200, {});
  }
  const assignments = R => ({ value: Object.entries(R).map(([k, r]) => ({ PrincipalId: +k, Member: { Id: +k, Title: S.groups[k] }, RoleDefinitionBindings: r.map(n => ROLE[n]) })) }), kind = id => +Object.keys(ROLE).find(k => ROLE[k].Id === +id);
  function test(f, it) { // the few filters ZOG uses. Anything else is an error, as it would be on a real site
    return f.split(' and ').every(q => { let m = q.match(/^(\w+) eq (?:(\d+)|'(.*)')$/); if (m) return m[2] ? it[m[1]] === +m[2] : it[m[1]] === m[3].replace(/''/g, "'"); m = q.match(/^startswith\((\w+),'(.*)'\)$/); if (m) return String(it[m[1]]).startsWith(m[2]); throw new Error('filter ' + f); });
  }
  S.handle = (method, url, body, headers, who) => {
    const u = new URL(url, 'http://localhost'), p = decodeURIComponent(u.pathname.replace(/^.*\/_api\//, '')), verb = String(headers['x-http-method'] || method).toUpperCase(), sel = (u.searchParams.get('$select') || '').split(',').filter(Boolean); S.calls.push(`${who} ${verb} ${p}`);
    if (S.fail && S.fail(verb, p, who)) return no(503, 'The server is busy.');
    if (p === 'contextinfo') return J(200, { FormDigestValue: S.pass, FormDigestTimeoutSeconds: 1800 });
    if (method === 'POST' && headers['x-requestdigest'] !== S.pass) return no(403, 'The security validation for this page is invalid.');
    if (!groups(who).some(g => S.web[g])) return denied();
    if (p === 'web/currentuser') return J(200, { Id: PEOPLE[who][0], Title: who });
    if (p === 'web/effectivebasepermissions') { const r = Math.max(...groups(who).flatMap(g => S.web[g] || [1]).map(n => n === 5 ? 9 : n)) % 9 || 5; return J(200, ROLE[r].BasePermissions); }
    if (p === 'web/associatedownergroup') return J(200, { Id: 3 });
    if (p === 'web/roleassignments') return may(who, null, 0x2000000) ? J(200, assignments(S.web)) : denied(); if (p === 'site/features') return J(200, { value: S.features.map(DefinitionId => ({ DefinitionId })) }); if (p === 'web/rootfolder') return J(200, { ServerRelativeUrl: '/sites/Team', WelcomePage: 'SitePages/Home.aspx' });
    if (p === 'web/sitegroups' && verb === 'GET') return J(200, { value: Object.entries(S.groups).map(([k, Title]) => ({ Id: +k, Title })).filter(g => test(u.searchParams.get('$filter'), g)) });
    if (p === 'web/sitegroups') { if (!may(who, null, 0x2000000)) return denied(); const b = JSON.parse(body); if (b.__metadata.type !== 'SP.Group' || !/verbose/.test(headers['content-type'])) return no(400, 'Bad request'); if (Object.values(S.groups).includes(b.Title)) return no(500, 'The specified name is already in use.'); S.groups[200] = b.Title; S.joined[200] = []; return J(201, { d: { Id: 200 } }); }
    let m = p.match(/^web\/sitegroups\((\d+)\)\/users$/); if (m) return J(200, { value: (S.joined[m[1]] || []).map(n => ({ Id: PEOPLE[n][0], Title: n })) });
    m = p.match(/^web\/getfilebyserverrelativeurl\('([^']+)'\)\/listitemallfields(.*)$/); if (m) { const F = S.files[m[1]]; if (!F) return no(404, 'File Not Found.'); if (!m[2]) return J(200, { HasUniqueRoleAssignments: !!F.roles }); return guard(F, m[2], may(who, F, 0x2000000)) || no(400, 'Unknown: ' + p); }
    m = p.match(/^web\/roledefinitions\/getbytype\((\d+)\)$/); if (m) return J(200, { Id: ROLE[m[1]].Id });
    if (p === 'web/lists' && verb === 'POST') { if (!may(who, null, 0x800)) return denied(); const b = JSON.parse(body); if (S.lists[b.Title]) return no(409, 'A list with that title already exists.'); if (b.__metadata.type !== 'SP.List' || !/verbose/.test(headers['content-type'])) return no(400, 'Bad request'); newList(b.Title); return J(201, {}); }
    m = p.match(/^web\/lists\/getByTitle\('([^']+)'\)(.*)$/i); if (!m) return no(400, 'Unknown: ' + p); const L = S.lists[m[1]], rest = m[2]; if (!L || !may(who, L, 1)) return L ? denied() : no(404, `List '${m[1]}' does not exist at site with URL.`);
    const boss = may(who, L, 0x2000000), mine = it => it.AuthorId === PEOPLE[who][0], sees = it => boss || L.ReadSecurity === 1 || mine(it), edits = it => may(who, L, 4) && (boss || L.WriteSecurity === 1 || mine(it));
    if (/^\/effectivebasepermissions$/i.test(rest)) return J(200, { High: '0', Low: String([1, 2, 4, 0x800, 0x2000000].filter(b => may(who, L, b)).reduce((a, b) => a + b, 0)) });
    if (!rest) { if (verb === 'GET') return J(200, { Id: 'x', HasUniqueRoleAssignments: !!L.roles, ReadSecurity: L.ReadSecurity, WriteSecurity: L.WriteSecurity }); if (verb !== 'MERGE' || !may(who, L, 0x800)) return denied(); const { __metadata, ...b } = JSON.parse(body); if (!/verbose/.test(headers['content-type'])) return no(400, 'Bad request'); Object.assign(L, b); return J(204); }
    if (rest === '/fields') return J(200, { value: L.fields.map(InternalName => ({ InternalName })) });
    if (rest === '/fields/createfieldasxml') { if (!may(who, L, 0x800)) return denied(); L.fields.push(JSON.parse(body).parameters.SchemaXml.match(/ Name="(\w+)"/)[1]); return J(201, {}); }
    if (/^\/fields\/getby/.test(rest)) { L.indexed = true; return J(204); }
    const G = guard(L, rest, boss); if (G) return G;
    const show = it => { const o = {}; for (const f of sel.length ? sel : L.fields) { if (!L.fields.includes(f)) throw new Error(`Column '${f}' does not exist`); o[f] = it[f] === undefined ? null : it[f]; } return o; }, fits = b => { for (const k in b) if (!L.fields.includes(k)) return no(400, `Column '${k}' does not exist. It may have been deleted by another user.`); else if (String(b[k]).length > 1048576) return no(400, 'Item length is too long.'); return null; };
    if (rest === '/items' && verb === 'GET') return J(200, { value: L.items.filter(sees).filter(it => !u.searchParams.get('$filter') || test(u.searchParams.get('$filter'), it)).slice(0, +(u.searchParams.get('$top') || 100)).map(show) });
    if (rest === '/items' && verb === 'POST') { if (!may(who, L, 2)) return denied(); const b = JSON.parse(body), bad = fits(b); if (bad) return bad; const it = { ...b, Id: nextId++, AuthorId: PEOPLE[who][0], Modified: new Date().toISOString() }; L.items.push(it); return J(201, it); }
    m = rest.match(/^\/items\((\d+)\)(.*)$/); const it = m && L.items.find(i => i.Id === +m[1]); if (!it || !sees(it)) return no(404, 'Item does not exist. It may have been deleted by another user.');
    if (!m[2] && verb === 'GET') return J(200, show(it));
    if (!edits(it)) return denied();
    if (!m[2] && verb === 'MERGE') { if (!headers['if-match']) return no(400, 'The If-Match header is missing.'); const b = JSON.parse(body), bad = fits(b); if (bad) return bad; Object.assign(it, b, { Modified: new Date().toISOString() }); return J(204); }
    if (m[2] === '/recycle()') { L.items.splice(L.items.indexOf(it), 1); S.bin++; return J(200, {}); }
    const a = m[2].match(/^\/AttachmentFiles\/add\(FileName='(.+)'\)$/); if (a) { L.files[it.Id] = [a[1], Buffer.byteLength(body, 'latin1')]; return J(200, {}); }
    return no(400, 'Unknown: ' + p);
  };
  return S;
}

// What the web part does with what's pasted (its newest version, 1.0.27): the page's own scripts first, then the text of the others through Function.
const WEBPART = `(async () => { const spot = document.getElementById('webpart'), paste = document.getElementById('paste').content.cloneNode(true), L = [...paste.querySelectorAll('script')]; L.forEach(s => s.remove()); spot.append(paste); for (const s of L.filter(s => s.src)) await new Promise(go => { const t = document.createElement('script'); t.src = s.src; t.onload = t.onerror = go; document.head.append(t); }); for (const s of L.filter(s => !s.src)) new Function(s.textContent).call(window); })();`;
const LOADER = { zog: () => fs.readFileSync(path.join(HERE, 'loader.html'), 'utf8'), file: () => '<div id="zog-mount"></div>\n<script src="/sites/Team/SiteAssets/loader.js"></script>' };
const page = kind => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Games</title><style>body{margin:0;font-family:"Segoe UI",system-ui,sans-serif;background:#faf9f8}.suite{height:48px;background:#0b556a;color:#fff;display:flex;align-items:center;padding:0 16px;font-weight:600}.suite,.site{position:relative;z-index:2147483647}/* SharePoint's own bars, on top of all of the page */.site{background:#fff;border-bottom:1px solid #edebe9;padding:14px 24px;font-size:20px;font-weight:600}.canvas{transform:translateZ(0);overflow:hidden;max-width:1240px;margin:0 auto;padding:12px 12px 24px}/* looks of the page that mustn't reach the games */button{text-transform:uppercase}#title,#board{color:red}</style><script src="/context.js"></script></head><body><div class="suite">SharePoint</div><div class="site" id="title">Our team site</div><div class="canvas"><div id="webpart"></div></div><template id="paste">${LOADER[kind]()}</template><script src="/webpart.js"></script></body></html>`;

function start(port, S, log) {
  return new Promise(go => { const srv = http.createServer((q, r) => { const u = new URL(q.url, 'http://localhost'), who = ((q.headers.cookie || '').match(/as=(\w+)/) || [])[1] || 'owner', L = []; q.on('data', c => L.push(c)); q.on('end', () => {
    const body = Buffer.concat(L).toString(/AttachmentFiles/.test(q.url) ? 'latin1' : 'utf8'), send = (status, type, text, more) => { r.writeHead(status, { ...(type ? { 'Content-Type': type } : {}), 'Cache-Control': 'no-store', ...more }); r.end(text); };
    if (u.pathname.includes('/_api/')) { let a; try { a = S.handle(q.method, q.url, body, q.headers, who); } catch (e) { a = { status: 400, type: 'application/json', body: JSON.stringify({ 'odata.error': { message: { value: e.message } } }) }; if (log) log(e.message); } return send(a.status, a.type, a.body); }
    if (u.pathname === '/context.js') return send(200, 'text/javascript', 'window._spPageContextInfo={webAbsoluteUrl:location.origin+"/sites/Team"}'); if (u.pathname === '/webpart.js') return send(200, 'text/javascript', WEBPART); if (u.pathname === '/sites/Team/SiteAssets/loader.js') return S.opens(who, u.pathname) ? send(200, 'text/javascript', fs.readFileSync(path.join(HERE, 'loader.js'))) : send(403, 'text/plain', 'Access denied');
    if (/\.aspx$/.test(u.pathname) && !S.opens(who, u.pathname)) return send(403, 'text/html', 'You need permission to access this site.'); if (/\/Home\.aspx$/.test(u.pathname)) return send(200, 'text/html', 'The team\'s home page');
    const m = u.pathname.match(/\/SitePages\/(Games|File)\.aspx$/); if (m) return send(200, 'text/html; charset=utf-8', page({ Games: 'zog', File: 'file' }[m[1]]), { 'Content-Security-Policy': "script-src 'self' 'unsafe-eval'" }); // what Microsoft's script policy comes down to
    send(404, 'text/plain', 'Not found'); }); }); srv.listen(port, '127.0.0.1', () => go(srv)); });
}
module.exports = { site, start };
if (require.main === module) start(4300, site(), console.log).then(() => console.log('http://localhost:4300/sites/Team/SitePages/Games.aspx'));
