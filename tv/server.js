// server.js - the TV side of TV Home: serves the Home page and answers it.
//
// The page (ui/index.html) cannot talk to the TV's services itself, so this
// small Node service does: it lists the apps and inputs from the app manager,
// serves their icons, launches them and keeps the dock order. It runs with
// the TV's own Node (v16) as root and calls /usr/bin/luna-send.
//
// A second, smaller server is the photo page for phones and computers on the
// home network (http://<tv-ip>:8651/): upload, reorder and remove the Home's
// background photos. It can do nothing else - no apps, no launching.
//
//   node server.js              on the TV, http://127.0.0.1:8650/
//   node server.js --demo       on a PC: no TV, the page shows the demo apps from ui/demo.js
//   options: --port N  --host H (default 127.0.0.1; 0.0.0.0 to reach it from
//            another device - there is no login, so only on a trusted network)
//            --photo-port N (default 8651; 0 = no photo page)
'use strict';

var http = require('http');
var fs = require('fs');
var path = require('path');
var execFile = require('child_process').execFile;
var os = require('os');
var iconFill = require('./iconfill');

var ROOT = __dirname;
var args = process.argv.slice(2);
function arg(name, def) { var i = args.indexOf(name); return i !== -1 && args[i + 1] ? args[i + 1] : def; }
var DEMO = args.indexOf('--demo') !== -1 || !fs.existsSync('/usr/bin/luna-send');
var PORT = Number(arg('--port', 8650));
var HOST = arg('--host', '127.0.0.1');
var CONFIG_FILE = path.join(ROOT, 'config.json');
var STATE_FILE = path.join(ROOT, 'state.json');   // dock order, written by the page
var PHOTOS = path.join(ROOT, 'photos');
var THUMBS = path.join(PHOTOS, '.thumbs');   // small copies for the photo page
var PHOTO_PORT = Number(arg('--photo-port', 8651));

var DEFAULT_CONFIG = {
  name: '',
  locale: 'en-GB',
  hour24: true,
  photoSeconds: 30,
  dockSize: 6,     // apps in the dock until you change it
  dockMax: 12,     // the dock's tiles get narrower up to this many
  photoPage: true, // the photo page on the home network (port 8651)
  photoToken: '',  // if set, the photo page needs http://<tv-ip>:8651/?k=<token> once
  photoHosts: [],  // names besides IP addresses, localhost and *.local it answers to
  // LG's promotions and helpers that are never shown as tiles
  hiddenApps: ['com.webos.app.lgchannels', 'com.webos.app.sportsteamsettings', 'amazon.alexa.view',
    'com.webos.app.camera', 'com.webos.app.lifeonscreen', 'com.webos.app.homeconnect',
    'com.webos.app.discovery.notice', 'com.webos.app.tvuserguide', 'com.webos.app.membership']
};

function log(line) { console.log(new Date().toISOString() + ' ' + line); }
function readJson(file, def) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return def; } }
function config() {
  var c = readJson(CONFIG_FILE, {});
  var out = {};
  Object.keys(DEFAULT_CONFIG).forEach(function (k) { out[k] = k in c ? c[k] : DEFAULT_CONFIG[k]; });
  return out;
}

// ---- luna -------------------------------------------------------------------------
function luna(uri, payload, cb) {
  execFile('/usr/bin/luna-send', ['-n', '1', '-w', '8000', uri, JSON.stringify(payload || {})],
    { timeout: 10000, maxBuffer: 8 * 1024 * 1024 }, function (err, stdout) {
      var r = null;
      try { r = JSON.parse(stdout); } catch (e) {}
      if (!r) r = { returnValue: false, errorText: err ? err.message : 'no answer' };
      cb(r);
    });
}

// ---- apps and inputs ------------------------------------------------------------
var iconPaths = {};   // tile id -> icon file on the TV

function isInput(id) { return /^com\.webos\.app\.(hdmi|externalinput|dp|usbc)/.test(id); }

function listTiles(cb) {
  if (DEMO) return cb(null, []);   // the page uses its demo list
  luna('luna://com.webos.applicationManager/listLaunchPoints', {}, function (r) {
    if (!r.returnValue || !Array.isArray(r.launchPoints)) return cb(r.errorText || 'listLaunchPoints failed');
    var hidden = config().hiddenApps;
    var tiles = [];
    r.launchPoints.forEach(function (lp) {
      if (hidden.indexOf(lp.id) !== -1) return;
      // our own Home must not list itself
      if (lp.id === 'com.webos.app.home') return;
      var key = lp.launchPointId || lp.id;
      var icon = lp.largeIcon || lp.icon || '';
      if (icon) iconPaths[key] = icon;
      tiles.push({
        key: key,
        id: lp.id,
        name: lp.title || lp.id,
        kind: isInput(lp.id) ? 'input' : 'app',
        color: lp.bgColor || lp.iconColor || '#2a2a30',
        icon: icon ? '/icon/' + encodeURIComponent(key) : '',
        fill: icon ? iconFill(icon) : null,   // the icon's own background colour, if it has one
        params: lp.params || null,
        removable: lp.removable === true && !isInput(lp.id)
      });
    });
    cb(null, tiles);
  });
}

// The photo files in slideshow order: the order saved by the photo page, then
// any others (new from the installer) by name.
function photoNames() {
  var names;
  try { names = fs.readdirSync(PHOTOS).filter(function (n) { return /^[^.].*\.(jpe?g|png|webp)$/i.test(n); }).sort(); } catch (e) { return []; }
  var saved = (readJson(STATE_FILE, {}).photoOrder || []).filter(function (n) { return names.indexOf(n) !== -1; });
  return saved.concat(names.filter(function (n) { return saved.indexOf(n) === -1; }));
}
// The TV's address on the home network (shown at the foot of All apps):
// wired before wireless, the first IPv4 address that is not loopback.
function lanAddress() {
  var nets = os.networkInterfaces(), names = Object.keys(nets).sort(function (a, b) {
    var rank = function (n) { return /^eth/.test(n) ? 0 : /^wlan/.test(n) ? 1 : 2; };
    return rank(a) - rank(b);
  });
  for (var i = 0; i < names.length; i++) {
    var a = (nets[names[i]] || []).filter(function (x) { return (x.family === 'IPv4' || x.family === 4) && !x.internal; })[0];
    if (a) return a.address;
  }
  return '';
}
function photoUrl(n) { return '/photos/' + encodeURIComponent(n); }
function photos() { return photoNames().map(photoUrl); }

// ---- http -------------------------------------------------------------------------
var TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.json': 'application/json' };

function send(res, code, body, type) {
  res.writeHead(code, { 'Content-Type': type || 'application/json', 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

// A file from inside one folder only, never outside it.
function sendFile(res, dir, rel) {
  var file = path.join(dir, path.normalize('/' + rel).replace(/^[\\/]+/, ''));
  if (file.indexOf(path.resolve(dir)) !== 0) return send(res, 403, { error: 'forbidden' });
  fs.readFile(file, function (err, data) {
    if (err) return send(res, 404, { error: 'not found' });
    send(res, 200, data, TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream');
  });
}

function body(req, cb) {
  var chunks = [];
  req.on('data', function (c) { chunks.push(c); if (chunks.length > 64) req.destroy(); });
  req.on('end', function () { var b = {}; try { b = JSON.parse(Buffer.concat(chunks).toString() || '{}'); } catch (e) {} cb(b); });
}

var lastHeartbeat = 0;
var benchWanted = false, benchResult = null;
var remoteCmd = null;
var shownPhoto = '';          // the photo on the Home screen now (its /photos/ url)
var photosChanged = false;    // the photo page changed the list: the Home takes it at its next heartbeat
var showPhoto = null;         // ... and a photo to show right away
var configChanged = false;    // ... and new settings (seconds per photo)

http.createServer(function (req, res) {
  var url = decodeURIComponent((req.url || '/').split('?')[0]);

  if (req.method === 'GET' && (url === '/' || url === '/index.html')) {
    res.writeHead(302, { Location: '/ui/index.html' });
    return res.end();
  }
  if (req.method === 'GET' && url.indexOf('/ui/') === 0) return sendFile(res, path.join(ROOT, 'ui'), url.slice(4));
  if (req.method === 'GET' && url.indexOf('/photos/') === 0) return sendFile(res, PHOTOS, url.slice(8));

  if (req.method === 'GET' && url.indexOf('/icon/') === 0) {
    var p = iconPaths[url.slice(6)];
    if (!p) return send(res, 404, { error: 'no icon' });
    return fs.readFile(p, function (err, data) {
      if (err) return send(res, 404, { error: 'no icon' });
      send(res, 200, data, TYPES[path.extname(p).toLowerCase()] || 'image/png');
    });
  }

  if (req.method === 'GET' && url === '/api/state') {
    return listTiles(function (err, tiles) {
      send(res, err ? 500 : 200, {
        demo: DEMO, error: err || null, config: config(), tiles: tiles || [],
        order: readJson(STATE_FILE, {}).order || [], dock: readJson(STATE_FILE, {}).dock || null,
        hidden: readJson(STATE_FILE, {}).hidden || [], photos: photos(),
        ip: lanAddress(), photoPort: PHOTO_PORT && config().photoPage ? PHOTO_PORT : 0
      });
    });
  }

  if (req.method === 'POST' && url === '/api/launch') {
    return body(req, function (b) {
      if (!b.id) return send(res, 400, { error: 'id needed' });
      log('launch ' + b.id);
      if (DEMO) return send(res, 200, { returnValue: true, demo: true });
      var payload = { id: b.id };
      if (b.params) payload.params = b.params;
      luna('luna://com.webos.applicationManager/launch', payload, function (r) { send(res, 200, r); });
    });
  }

  if (req.method === 'POST' && url === '/api/order') {
    return body(req, function (b) {
      if (!Array.isArray(b.order)) return send(res, 400, { error: 'order needed' });
      var strings = function (a) { return a.filter(function (x) { return typeof x === 'string'; }).slice(0, 200); };
      var st = readJson(STATE_FILE, {});
      st.order = strings(b.order);
      if (Array.isArray(b.dock)) st.dock = strings(b.dock);
      if (Array.isArray(b.hidden)) st.hidden = strings(b.hidden);
      fs.writeFileSync(STATE_FILE, JSON.stringify(st, null, 2));
      send(res, 200, { ok: true });
    });
  }

  // Uninstall: only an app the app manager marks removable (not LG's own,
  // not inputs). The page asks the user first.
  if (req.method === 'POST' && url === '/api/uninstall') {
    return body(req, function (b) {
      if (!b.id) return send(res, 400, { error: 'id needed' });
      if (DEMO) { log('uninstall ' + b.id + ' (demo, nothing done)'); return send(res, 200, { returnValue: true, demo: true }); }
      listTiles(function (err, tiles) {
        var t = (tiles || []).filter(function (x) { return x.id === b.id; })[0];
        if (!t || !t.removable) return send(res, 400, { returnValue: false, errorText: 'this app cannot be uninstalled' });
        log('uninstall ' + b.id);
        luna('luna://com.webos.appInstallService/remove', { id: b.id }, function (r) { send(res, 200, r); });
      });
    });
  }

  // Messages from the Home page (errors, unknown remote keys) into server.log.
  if (req.method === 'POST' && url === '/api/log') {
    return body(req, function (b) { log('page: ' + String(b.msg || '').slice(0, 500)); send(res, 200, { ok: true }); });
  }

  // A frame-rate measurement, asked for over ssh and run by the page at its
  // next heartbeat: POST /api/bench, then GET /api/bench for the result.
  if (req.method === 'POST' && url === '/api/bench') { benchWanted = true; benchResult = null; return send(res, 200, { ok: true }); }
  if (req.method === 'GET' && url === '/api/bench') return send(res, 200, { wanted: benchWanted, result: benchResult });
  if (req.method === 'POST' && url === '/api/bench/result') {
    return body(req, function (b) { benchResult = b; log('bench ' + JSON.stringify(b)); send(res, 200, { ok: true }); });
  }

  // For testing over ssh without the remote: POST /api/remote {"area":
  // "drawer"|"dock"|"photo", "index": N}; the page takes it at its next heartbeat.
  if (req.method === 'POST' && url === '/api/remote') {
    return body(req, function (b) { remoteCmd = b; send(res, 200, { ok: true }); });
  }

  // The page reports it is alive (and the photo it shows); the Home takeover's
  // watchdog reads this. The answer carries the photo page's changes.
  if (req.method === 'POST' && url === '/api/heartbeat') {
    return body(req, function (b) {
      lastHeartbeat = Date.now();
      if (typeof b.photo === 'string') shownPhoto = b.photo;
      var bench = benchWanted; benchWanted = false;
      var remote = remoteCmd; remoteCmd = null;
      var list = photosChanged ? photos() : null; photosChanged = false;
      var show = showPhoto; showPhoto = null;
      var cfg = configChanged ? config() : null; configChanged = false;
      send(res, 200, { ok: true, bench: bench, remote: remote, photos: list, show: show, config: cfg });
    });
  }
  if (req.method === 'GET' && url === '/api/heartbeat') return send(res, 200, { last: lastHeartbeat, age: lastHeartbeat ? Date.now() - lastHeartbeat : null });

  send(res, 404, { error: 'not found' });
}).on('error', function (e) { log('server error: ' + e.message); process.exit(1); })
  .listen(PORT, HOST, function () { log('TV Home on http://' + HOST + ':' + PORT + (DEMO ? ' (demo, no TV)' : '')); });

// ---- the photo page (home network) ------------------------------------------------
// Only the photos: list, upload, reorder, remove, show one now. As Glasshouse's
// dashboard does: no CORS headers, POSTs from another site's page are refused
// (Origin must match Host), only IP addresses, localhost and *.local are
// answered (no DNS rebinding), and uploads must be application/octet-stream
// with a Content-Length (a form on another site cannot send that unasked).
var MAX_PHOTOS = 300;
var MAX_UPLOAD = 40 * 1024 * 1024;
var MAX_THUMB = 2 * 1024 * 1024;

function hostAllowed(req) {
  var h = String(req.headers.host || '').toLowerCase().replace(/:\d+$/, '').replace(/^\[|\]$/g, '');
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.indexOf(':') !== -1 || h === 'localhost' || /\.local$/.test(h)) return true;
  return config().photoHosts.map(function (x) { return String(x).toLowerCase(); }).indexOf(h) !== -1;
}
function sameOrigin(req) {
  var o = req.headers.origin;
  return !o || String(o).replace(/^https?:\/\//, '') === String(req.headers.host || '');
}
function cookie(req, name) {
  var m = String(req.headers.cookie || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : '';
}
// The token, if one is set: ?k= once (then a cookie), or Authorization: Bearer.
function tokenOk(req, query) {
  var t = config().photoToken;
  if (!t) return true;
  var auth = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  return query.k === t || auth === t || cookie(req, 'tvhome_k') === t;
}
function magicExt(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return '.jpg';
  if (buf.length > 8 && buf.toString('hex', 0, 8) === '89504e470d0a1a0a') return '.png';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return '.webp';
  return '';
}
// The raw request body into memory, at most max bytes; null if too big.
function rawBody(req, max, cb) {
  var chunks = [], size = 0, done = false;
  req.on('data', function (c) {
    if (done) return;
    size += c.length;
    if (size > max) { done = true; cb(null); req.destroy(); return; }
    chunks.push(c);
  });
  req.on('end', function () { if (!done) { done = true; cb(Buffer.concat(chunks)); } });
  req.on('error', function () { if (!done) { done = true; cb(null); } });
}
function writeAtomic(file, data) {
  fs.writeFileSync(file + '.part', data);
  fs.renameSync(file + '.part', file);
}
function thumbOf(n) { return fs.existsSync(path.join(THUMBS, n + '.jpg')) ? '/thumbs/' + encodeURIComponent(n + '.jpg') : photoUrl(n); }
function photoInfo() {
  return { photos: photoNames().map(function (n) { return { name: n, url: photoUrl(n), thumb: thumbOf(n) }; }),
           shown: decodeURIComponent(shownPhoto.replace(/^\/photos\//, '')), seconds: config().photoSeconds,
           max: MAX_PHOTOS };
}
function savePhotoOrder(names) {
  var st = readJson(STATE_FILE, {});
  st.photoOrder = names;
  fs.writeFileSync(STATE_FILE, JSON.stringify(st, null, 2));
  photosChanged = true;
}

function photoPage(req, res) {
  var parts = (req.url || '/').split('?');
  var url = decodeURIComponent(parts[0]);
  var query = {};
  (parts[1] || '').split('&').forEach(function (kv) {
    var i = kv.indexOf('=');
    if (i > 0) { try { query[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); } catch (e) {} }
  });
  if (!hostAllowed(req)) return send(res, 403, { error: 'use the TV\'s IP address, or add this name to photoHosts in config.json' });
  if (!tokenOk(req, query)) return send(res, 401, { error: 'token needed: open http://<tv-ip>:' + PHOTO_PORT + '/?k=<token> once' });
  if (req.method !== 'GET' && !sameOrigin(req)) return send(res, 403, { error: 'cross-origin request refused' });

  if (req.method === 'GET' && (url === '/' || url === '/index.html')) {
    // first visit with the token: a cookie, and the token out of the address bar
    if (query.k && config().photoToken) {
      res.writeHead(302, { Location: '/', 'Set-Cookie': 'tvhome_k=' + encodeURIComponent(query.k) +
        '; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000' });
      return res.end();
    }
    return sendFile(res, path.join(ROOT, 'photos-ui'), 'index.html');
  }
  if (req.method === 'GET' && url.indexOf('/photos/') === 0) return sendFile(res, PHOTOS, url.slice(8));
  if (req.method === 'GET' && url.indexOf('/thumbs/') === 0) return sendFile(res, THUMBS, url.slice(8));
  if (req.method === 'GET' && url === '/api/photos') return send(res, 200, photoInfo());

  // A photo, already scaled by the page: application/octet-stream, JPEG/PNG/WebP.
  if (req.method === 'POST' && url === '/api/photos') {
    if (!/^application\/octet-stream/.test(req.headers['content-type'] || '') || !req.headers['content-length'])
      return send(res, 415, { error: 'send the photo as application/octet-stream' });
    if (photoNames().length >= MAX_PHOTOS) return send(res, 409, { error: 'at most ' + MAX_PHOTOS + ' photos' });
    return rawBody(req, MAX_UPLOAD, function (buf) {
      if (!buf) return send(res, 413, { error: 'photo too big (40 MB at most)' });
      var ext = magicExt(buf);
      if (!ext) return send(res, 415, { error: 'not a JPEG, PNG or WebP picture' });
      var d = new Date(), p2 = function (x) { return (x < 10 ? '0' : '') + x; };
      var name = d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes()) +
        p2(d.getSeconds()) + '-' + Math.random().toString(36).slice(2, 8) + ext;
      try {
        fs.mkdirSync(PHOTOS, { recursive: true });
        writeAtomic(path.join(PHOTOS, name), buf);
        savePhotoOrder(photoNames());   // the new one at the end
      } catch (e) { return send(res, 500, { error: 'cannot save: ' + e.message }); }
      log('photo page: added ' + name + ' (' + Math.round(buf.length / 1024) + ' KB)');
      send(res, 200, { ok: true, name: name });
    });
  }
  // Its small copy for this page: JPEG, for a photo that exists.
  if (req.method === 'POST' && url === '/api/thumb') {
    var tn = String(query.name || '');
    if (photoNames().indexOf(tn) === -1) return send(res, 404, { error: 'no such photo' });
    if (!/^application\/octet-stream/.test(req.headers['content-type'] || '')) return send(res, 415, { error: 'application/octet-stream' });
    return rawBody(req, MAX_THUMB, function (buf) {
      if (!buf || magicExt(buf) !== '.jpg') return send(res, 415, { error: 'a JPEG of at most 2 MB' });
      try { fs.mkdirSync(THUMBS, { recursive: true }); writeAtomic(path.join(THUMBS, tn + '.jpg'), buf); }
      catch (e) { return send(res, 500, { error: e.message }); }
      send(res, 200, { ok: true });
    });
  }

  var json = /^application\/json/.test(req.headers['content-type'] || '');
  if (req.method === 'POST' && !json) return send(res, 415, { error: 'application/json' });

  if (req.method === 'POST' && url === '/api/photos/order') {
    return body(req, function (b) {
      var names = photoNames();
      if (!Array.isArray(b.order)) return send(res, 400, { error: 'order needed' });
      var order = b.order.filter(function (n, i) { return names.indexOf(n) !== -1 && b.order.indexOf(n) === i; });
      savePhotoOrder(order.concat(names.filter(function (n) { return order.indexOf(n) === -1; })));
      send(res, 200, photoInfo());
    });
  }
  if (req.method === 'POST' && url === '/api/photos/delete') {
    return body(req, function (b) {
      if (photoNames().indexOf(b.name) === -1) return send(res, 404, { error: 'no such photo' });
      try {
        fs.unlinkSync(path.join(PHOTOS, b.name));
        try { fs.unlinkSync(path.join(THUMBS, b.name + '.jpg')); } catch (e) {}
        savePhotoOrder(photoNames());
      } catch (e) { return send(res, 500, { error: e.message }); }
      log('photo page: removed ' + b.name);
      send(res, 200, photoInfo());
    });
  }
  // Seconds per photo, into config.json (where the setup puts it too).
  if (req.method === 'POST' && url === '/api/settings') {
    return body(req, function (b) {
      var s = Math.round(Number(b.photoSeconds));
      if (!(s >= 5 && s <= 86400)) return send(res, 400, { error: 'photoSeconds: 5 to 86400' });
      try {
        var c = readJson(CONFIG_FILE, {});
        c.photoSeconds = s;
        writeAtomic(CONFIG_FILE, JSON.stringify(c, null, 4));
      } catch (e) { return send(res, 500, { error: 'cannot save: ' + e.message }); }
      configChanged = true;
      log('photo page: ' + s + ' s per photo');
      send(res, 200, photoInfo());
    });
  }
  if (req.method === 'POST' && url === '/api/photos/show') {
    return body(req, function (b) {
      if (photoNames().indexOf(b.name) === -1) return send(res, 404, { error: 'no such photo' });
      showPhoto = photoUrl(b.name);
      send(res, 200, { ok: true });
    });
  }
  send(res, 404, { error: 'not found' });
}

if (PHOTO_PORT && config().photoPage) {
  http.createServer(photoPage)
    .on('error', function (e) { log('photo page: ' + e.message + ' (no photo page)'); })
    .listen(PHOTO_PORT, '0.0.0.0', function () {
      log('photo page on port ' + PHOTO_PORT + (config().photoToken ? ' (token set)' : ' (no token: anyone on the home network can change the photos)'));
    });
}
