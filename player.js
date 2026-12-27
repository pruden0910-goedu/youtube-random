(function () {
  if (window.__randomPlayer) return;
  window.__randomPlayer = true;
  // 앱이 가려져도 유튜브가 스스로 멈추지 않게, 늘 보이는 것으로 알린다.
  Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return false; } });
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: function () { return 'visible'; } });
  ['visibilitychange', 'webkitvisibilitychange', 'pagehide'].forEach(function (n) {
    window.addEventListener(n, function (e) { e.stopImmediatePropagation(); }, true);
  });
  // 1. 영상 정보에서 광고 항목을 지운다.
  var KEYS = ['adPlacements', 'playerAds', 'adSlots', 'adBreakHeartbeatParams'];
  function clean(o) {
    if (!o || typeof o !== 'object') return o;
    if (Array.isArray(o)) { o.forEach(clean); return o; }
    KEYS.forEach(function (k) { if (k in o) delete o[k]; });
    if (o.playerResponse) clean(o.playerResponse);
    return o;
  }
  var parse = JSON.parse;
  JSON.parse = function () { return clean(parse.apply(this, arguments)); };
  var json = Response.prototype.json;
  Response.prototype.json = function () { return json.apply(this, arguments).then(clean); };
  var first;
  Object.defineProperty(window, 'ytInitialPlayerResponse', {
    configurable: true, get: function () { return first; }, set: function (v) { first = clean(v); }
  });
  // 2. 화면에는 영상만 남긴다.
  function style() {
    if (document.getElementById('rp-style') || !document.documentElement) return;
    var s = document.createElement('style');
    s.id = 'rp-style';
    s.textContent = 'html.rp,html.rp body{background:#000!important;overflow:hidden!important}' +
      'html.rp .rp-hide{display:none!important}' +
      'html.rp .rp-up{transform:none!important;filter:none!important;contain:none!important}' +
      'html.rp #movie_player{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483647!important}' +
      'html.rp #movie_player video{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;object-fit:contain!important;opacity:1!important;visibility:visible!important;transform:none!important}' +
      // 모바일 유튜브는 영상 상자 높이가 0이라 소리만 나온다. 상자를 화면 크기로 키우고, 덮는 것은 숨긴다.
      'html.rp #movie_player>*{display:none!important}' +
      'html.rp #movie_player>.html5-video-container{display:block!important;position:absolute!important;inset:0!important;width:100%!important;height:100%!important;z-index:1!important}' +
      // 자막: 상자 위치는 captions()가 정하고, 안에서는 가운데에 둔다.
      'html.rp #movie_player>.ytp-caption-window-container{display:block!important;position:absolute!important;z-index:2!important;pointer-events:none!important}' +
      'html.rp .caption-window{left:4%!important;right:4%!important;width:auto!important;margin:0!important;transform:none!important;text-align:center!important}' +
      'html.rp .rp-over .caption-window{top:auto!important;bottom:0!important}' +
      'html.rp .rp-below .caption-window{top:0!important;bottom:auto!important}' +
      // 앱 안에서는 버튼을 맨 아래 한 줄로만 둔다.
      'html.rp-app:not(.rp-wide) #movie_player{height:calc(100vh - 68px)!important}' +
      '#rp-ui{position:fixed;inset:0;z-index:2147483647;font:14px/1 sans-serif;color:#fff;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;touch-action:none}' +
      '#rp-bar{position:absolute;left:0;right:0;bottom:0;height:68px;padding:0 8px;box-sizing:border-box;background:#000}' +
      '.rp-wide #rp-bar{padding:0 32px;background:linear-gradient(transparent,rgba(0,0,0,.75));transition:opacity .2s}' +
      '.rp-wide .rp-away #rp-bar{opacity:0;pointer-events:none}' +
      '#rp-seek{height:24px;margin:0 8px;position:relative}' +
      '#rp-seek i{position:absolute;left:0;top:11px;height:3px;border-radius:2px;background:#fff}' +
      '#rp-seek i:first-child{width:100%;background:#555}' +
      '#rp-seek b{position:absolute;top:6px;width:13px;height:13px;margin-left:-6px;border-radius:50%;background:#fff}' +
      '#rp-row{display:flex;align-items:center;height:44px}' +
      '#rp-row>div{height:44px;min-width:44px;display:flex;align-items:center;justify-content:center;white-space:nowrap}' +
      '#rp-row svg{width:24px;height:24px;fill:#fff}' +
      '#rp-row #rp-time{flex:1;justify-content:flex-start;padding-left:4px;font-variant-numeric:tabular-nums;font-size:13px}' +
      '#rp-row #rp-q{padding:0 4px}' +
      '#rp-menu{position:absolute;right:56px;bottom:52px;background:#222;border-radius:8px;padding:4px 0;max-height:calc(100vh - 64px);overflow:auto;touch-action:pan-y}' +
      '#rp-menu div{padding:12px 20px;white-space:nowrap}' +
      '#rp-tab{position:absolute;left:8px;top:8px;padding:12px 16px;border-radius:22px;background:#222}' +
      '.rp-wide #rp-tab{display:none}' +
      '#rp-list{position:absolute;inset:0 0 68px;background:#000;display:flex;flex-direction:column;line-height:1.35}' +
      '.rp-wide #rp-list{display:none}' +
      '.rp-line{display:flex;align-items:center;gap:8px;padding:8px}' +
      '.rp-line input{flex:1;min-width:0;height:44px;box-sizing:border-box;padding:0 12px;border:0;border-radius:8px;background:#222;color:#fff;font-size:16px;-webkit-user-select:text;user-select:text}' +
      '.rp-line [role=button]{flex:none;min-width:44px;min-height:44px;padding:0 10px;box-sizing:border-box;display:flex;align-items:center;justify-content:center}' +
      '.rp-line .rp-song{flex:1;min-width:0;display:block;padding:4px 8px}' +
      '.rp-song div{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rp-song div+div{color:#aaa;font-size:12px}' +
      '.rp-on .rp-song div:first-child{font-weight:bold;color:#8ab4f8}' +
      '#rp-songs{flex:1;overflow:auto;touch-action:pan-y}#rp-songs>p{margin:0;padding:12px 16px;color:#aaa}';
    document.documentElement.appendChild(s);
  }
  // 앱의 버튼이 부르는 것: 화질 바꾸기, 세로 영상인지 알려 주기
  var ORDER = ['hd1080', 'hd720', 'large', 'medium', 'small', 'tiny'];
  var want = window.__rpQuality || 'auto', applied = want === 'auto';
  function setQuality(p) {
    if (!p.setPlaybackQualityRange || !p.getAvailableQualityLevels) return;
    var have = p.getAvailableQualityLevels(), q = want;
    if (!have || !have.length) return;
    // 고른 화질이 없는 영상이면 그보다 낮은 것 중 가장 좋은 것을 쓴다.
    if (q !== 'auto') for (var i = ORDER.indexOf(q); i >= 0 && i < ORDER.length; i++) if (have.indexOf(ORDER[i]) >= 0) { q = ORDER[i]; break; }
    p.setPlaybackQualityRange(q, q);
    applied = true;
  }
  window.rp = {
    quality: function (q) { want = q; applied = false; },
    wide: function (on) { wide = on; document.documentElement.classList.toggle('rp-wide', on); draw(ui && ui.full, on ? SMALL : WIDE); wake(); },
    upgrade: function () { canUpgrade = true; if (ui) ui.up.style.display = ''; },
    idle: function () { if (ui) ui.next.style.opacity = 1; },
    toggle: function () { toggle(); },
    next: function () { return skip(); },
    got: function (text) { found(text); },
    tall: function () { var v = document.querySelector('#movie_player video'); return !!v && v.videoHeight > v.videoWidth; }
  };
  // 앱이 있으면 재생, 시간, 화질, 전체 화면, 다음 영상을 한 줄로 그린다.
  var app = window.rpApp, ui = null, wide = !!window.__rpWide, canUpgrade = !!window.__rpUpgrade, awakeUntil = 0, dragging = false;
  var PLAY = 'M8 5v14l11-7z', PAUSE = 'M6 5h4v14H6zM14 5h4v14h-4z', NEXT = 'M6 18l8.5-6L6 6zM16 6h2v12h-2z',
    WIDE = 'M7 14H5v5h5v-2H7zM5 10h2V7h3V5H5zM17 17h-3v2h5v-5h-2zM14 5v2h3v3h2V5z',
    SMALL = 'M5 16h3v3h2v-5H5zM8 8H5v2h5V5H8zM14 19h2v-3h3v-2h-5zM16 8V5h-2v5h5V8z';
  // 재생 속도는 다음 영상과 다음에 켤 때에도 이어진다.
  var SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2], speed = 1;
  try { var kept = +localStorage.getItem('rp-speed'); if (SPEEDS.indexOf(kept) >= 0) speed = kept; } catch (e) {}
  function setSpeed(n) { speed = n; try { localStorage.setItem('rp-speed', n); } catch (e) {} }
  function pace(p, v) {
    if (v.playbackRate === speed) return;
    if (p.setPlaybackRate) p.setPlaybackRate(speed);
    v.playbackRate = speed;
  }
  var NAME = { highres: '4320p', hd2160: '2160p', hd1440: '1440p', hd1080: '1080p', hd720: '720p', large: '480p', medium: '360p', small: '240p', tiny: '144p' };
  function player() { return document.getElementById('movie_player'); }
  function video() { return document.querySelector('#movie_player video'); }
  function draw(box, d) {
    if (!box || box.__d === d) return;
    box.__d = d;
    var NS = 'http://www.w3.org/2000/svg', g = document.createElementNS(NS, 'svg'), h = document.createElementNS(NS, 'path');
    g.setAttribute('viewBox', '0 0 24 24'); h.setAttribute('d', d); g.appendChild(h);
    box.textContent = ''; box.appendChild(g);
  }
  function add(parent, tag, id, name, click) {
    var e = document.createElement(tag);
    if (id) e.id = id;
    if (name) { e.setAttribute('role', 'button'); e.setAttribute('aria-label', name); }
    if (click) e.addEventListener('click', click);
    parent.appendChild(e);
    return e;
  }
  function wake() { awakeUntil = Date.now() + 3000; if (ui) ui.box.classList.remove('rp-away'); }
  function toggle() {
    var p = player(), v = video();
    if (!v) return;
    if (v.paused) { if (p.playVideo) p.playVideo(); else v.play(); } else { if (p.pauseVideo) p.pauseVideo(); else v.pause(); }
  }
  function now() {
    var p = player(), v = video(), q = p && p.getPlaybackQuality && p.getPlaybackQuality();
    if (NAME[q]) return NAME[q];
    var n = v ? Math.min(v.videoWidth, v.videoHeight) : 0;
    return n ? n + 'p' : '';
  }
  function closeMenu() { if (ui.menu) { ui.menu.remove(); ui.menu = null; } }
  function speedMenu() {
    if (ui.menu) return closeMenu();
    ui.menu = add(ui.box, 'div', 'rp-menu');
    SPEEDS.forEach(function (n) {
      add(ui.menu, 'div', '', n + '배속', function () { setSpeed(n); closeMenu(); }).textContent = (n === speed ? '✓ ' : '') + (n === 1 ? '보통' : n + '배');
    });
  }
  function menu() {
    if (ui.menu) return closeMenu();
    var p = player(), have = (p && p.getAvailableQualityLevels && p.getAvailableQualityLevels()) || [];
    ui.menu = add(ui.box, 'div', 'rp-menu');
    ['auto'].concat(ORDER.filter(function (q) { return !have.length || have.indexOf(q) >= 0; })).forEach(function (q) {
      add(ui.menu, 'div', '', q, function () { window.rp.quality(q); app.quality(q); closeMenu(); }).textContent = (q === want ? '✓ ' : '') + (NAME[q] || '자동');
    });
  }
  // 음악 모드: 노래만 검색해 목록에 넣고, 목록을 차례로 되풀이한다.
  var songs = [], results = null, note = '';
  try { songs = parse(localStorage.getItem('rp-songs')) || []; } catch (e) {}
  function keep() { try { localStorage.setItem('rp-songs', JSON.stringify(songs)); } catch (e) {} }
  function music(on) {
    try { if (on === undefined) return sessionStorage.getItem('rp-music') === '1'; sessionStorage.setItem('rp-music', on ? '1' : ''); } catch (e) {}
    return !!on;
  }
  function current() { return (location.search.match(/[?&]v=([\w-]{11})/) || [])[1]; }
  function has(id) { return songs.some(function (s) { return s.id === id; }); }
  function playSong(id) {
    if (!music() && app.music) app.music();
    music(true);
    if (id !== current()) { location.href = 'https://m.youtube.com/watch?v=' + id; return; }
    var p = player();
    if (p.seekTo) p.seekTo(0, true);
    if (p.playVideo) p.playVideo();
  }
  function skip() {
    if (!app || !music() || !songs.length) return false;
    var i = songs.map(function (s) { return s.id; }).indexOf(current());
    playSong(songs[(i + 1) % songs.length].id);
    return true;
  }
  function closeList() { if (ui.list) { ui.list.remove(); ui.list = null; results = null; note = ''; } }
  function openList() {
    ui.list = add(ui.box, 'div', 'rp-list');
    var line = add(ui.list, 'form'), input = add(line, 'input');
    line.className = 'rp-line';
    input.type = 'search'; input.placeholder = '노래 검색'; input.enterKeyHint = 'search';
    function go() { input.blur(); if (input.value.trim()) search(input.value.trim()); else { results = null; note = ''; list(); } }
    // 한글을 조합하는 중에 눌러도 검색되게 폼으로 받는다.
    line.addEventListener('submit', function (e) { e.preventDefault(); e.stopPropagation(); go(); });
    add(line, 'div', '', '검색', go).textContent = '검색';
    add(line, 'div', '', '닫기', function () { if (results || note) { results = null; note = ''; input.value = ''; list(); } else closeList(); }).textContent = '닫기';
    ui.songs = add(ui.list, 'div', 'rp-songs');
    list();
  }
  function list() {
    if (!ui || !ui.list) return;
    ui.songs.textContent = '';
    ui.songs.scrollTop = 0;
    if (!results && !note && music()) {
      var back = add(ui.songs, 'div'); back.className = 'rp-line';
      add(back, 'div', '', '랜덤 영상으로 돌아가기', function () { music(false); closeList(); app.next(); }).textContent = '랜덤 영상으로 돌아가기';
    }
    var say = note || (results ? '검색 결과' : songs.length ? '내 목록 ' + songs.length + '곡' : '노래를 검색해서 목록에 넣으세요');
    add(ui.songs, 'p').textContent = say;
    (results || (note ? [] : songs)).forEach(function (s) {
      var row = add(ui.songs, 'div'), name = add(row, 'div', '', s.t + ' 재생', function () {
        if (results && !has(s.id)) { songs.push(s); keep(); }
        playSong(s.id); closeList();
      });
      row.className = 'rp-line' + (music() && s.id === current() ? ' rp-on' : '');
      name.className = 'rp-song';
      add(name, 'div').textContent = s.t; add(name, 'div').textContent = s.a;
      var b = add(row, 'div', '', s.t + (results ? ' 추가' : ' 빼기'), function () {
        if (!results) { songs = songs.filter(function (x) { return x.id !== s.id; }); keep(); var y = ui.songs.scrollTop; list(); ui.songs.scrollTop = y; return; }
        if (!has(s.id)) { songs.push(s); keep(); }
        b.textContent = '넣음';
      });
      b.textContent = !results ? '빼기' : has(s.id) ? '넣음' : '추가';
    });
  }
  // 유튜브 뮤직에서 '노래'로 거른 결과를 받는다. 비어 있으면 거르는 방법을 바꿔 다시 찾는다.
  var WAYS = [['EgWKAQIIAWoMEA4QChADEAQQCRAF', '1.20261201.01.00'], ['EgWKAQIIAWoKEAkQBRAKEAMQBA==', '1.20250601.01.00'], ['EgWKAQIQAWoMEA4QChADEAQQCRAF', '1.20261201.01.00'], ['', '1.20261201.01.00']];
  var asking = '', way = 0, trace = '';
  function search(q) { asking = q; way = 0; trace = ''; results = null; note = "'" + q + "' 찾는 중입니다"; list(); send(); }
  function send() {
    var body = { context: { client: { clientName: 'WEB_REMIX', clientVersion: WAYS[way][1], hl: 'ko', gl: 'KR' } }, query: asking };
    if (WAYS[way][0]) body.params = WAYS[way][0];
    app.post('https://music.youtube.com/youtubei/v1/search?prettyPrint=false', JSON.stringify(body));
  }
  function each(o, f) { if (o && typeof o === 'object' && f(o) !== false) Object.keys(o).forEach(function (k) { each(o[k], f); }); }
  // 줄 하나에서 영상 번호와 글자를 뽑는다. 유튜브가 줄 이름을 바꿔도 찾게 이름은 끝부분만 본다.
  function songsIn(o) {
    var out = [], ids = {};
    each(o, function (x) {
      var k = Object.keys(x).filter(function (n) { return /ItemRenderer$|ItemViewModel$/.test(n); })[0], m = k && x[k];
      if (!m || typeof m !== 'object') return;
      var id = m.playlistItemData && m.playlistItemData.videoId, words = [];
      if (!id) each(m, function (y) { if (!id && /^[\w-]{11}$/.test(y.videoId)) id = y.videoId; });
      if (!id) return;
      each(m.flexColumns || m, function (y) {
        if (Array.isArray(y.runs)) { words.push(y.runs.map(function (r) { return r.text; }).join('')); return false; }
        if (typeof y.content === 'string') words.push(y.content);
        if (y.menu || y.menuRenderer) return false;
      });
      if (words[0] && !ids[id]) { ids[id] = 1; out.push({ id: id, t: words[0], a: words[1] || '' }); }
      return false;
    });
    return out;
  }
  function found(text) {
    if (!ui || !ui.list || !note) return;
    var out = [], got = null;
    try { got = parse(text); out = songsIn(got); } catch (e) {}
    if (!out.length) {
      trace += ' ' + (way + 1) + ':' + text.length + (got ? got.error ? '/' + got.error.code : '/' + Object.keys(got.contents || got).join('+') : '/x');
      if (++way < WAYS.length) { send(); return; }
    }
    results = out.length ? out : null;
    note = out.length ? '' : "'" + asking + "' 검색 결과를 받지 못했습니다 (" + trace.trim() + ')';
    list();
  }
  function clock(t) {
    t = Math.floor(t);
    var h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60;
    return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function build() {
    var box = add(document.documentElement, 'div', 'rp-ui');
    ui = { box: box, menu: null };
    // 유튜브가 같은 터치를 또 처리하지 않게 여기서 끝낸다.
    ['click', 'touchstart', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'mouseup'].forEach(function (n) { box.addEventListener(n, function (e) { e.stopPropagation(); }); });
    box.addEventListener('click', function (e) {
      var away = box.classList.contains('rp-away');
      wake();
      if (e.target !== box) return;
      if (ui.menu) closeMenu(); else if (!away) toggle();
    });
    var bar = add(box, 'div', 'rp-bar'), seek = add(bar, 'div', 'rp-seek'), row = add(bar, 'div', 'rp-row');
    add(seek, 'i'); ui.done = add(seek, 'i'); ui.dot = add(seek, 'b'); ui.seek = seek;
    function to(e, end) {
      var r = seek.getBoundingClientRect(), v = video(), p = player();
      if (!v || !isFinite(v.duration)) return;
      var f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      show(f * v.duration, v.duration);
      if (end) { if (p.seekTo) p.seekTo(f * v.duration, true); else v.currentTime = f * v.duration; }
    }
    seek.addEventListener('pointerdown', function (e) { dragging = true; seek.setPointerCapture(e.pointerId); wake(); to(e); });
    seek.addEventListener('pointermove', function (e) { if (dragging) { wake(); to(e); } });
    seek.addEventListener('pointerup', function (e) { if (dragging) { dragging = false; to(e, true); } });
    seek.addEventListener('pointercancel', function () { dragging = false; });
    ui.play = add(row, 'div', '', '재생/일시정지', toggle);
    ui.time = add(row, 'div', 'rp-time');
    ui.up = add(row, 'div', '', '앱 업데이트', function () { app.upgrade(); });
    ui.up.textContent = '업데이트'; ui.up.style.display = canUpgrade ? '' : 'none';
    ui.s = add(row, 'div', '', '재생 속도', speedMenu);
    ui.q = add(row, 'div', 'rp-q', '화질', menu);
    ui.full = add(row, 'div', '', '전체 화면', function () { app.wide(!wide); });
    ui.next = add(row, 'div', '', '다른 영상', function () { if (skip()) return; ui.next.style.opacity = .35; app.next(); });
    draw(ui.next, NEXT);
    if (app.post) {
      ui.tab = add(box, 'div', 'rp-tab', '음악 모드', openList);
      ui.tab.textContent = '음악';
      // 입력한 글자를 유튜브가 단축키로 받지 않게 한다.
      ['keydown', 'keyup', 'keypress'].forEach(function (n) { box.addEventListener(n, function (e) { e.stopPropagation(); }); });
    }
    document.documentElement.classList.add('rp-app');
    window.rp.wide(wide);
    app.ready();
  }
  function show(t, d) {
    var f = d > 0 && isFinite(d) ? t / d * 100 : 0;
    ui.done.style.width = f + '%'; ui.dot.style.left = f + '%';
    ui.time.textContent = isFinite(d) ? clock(t) + ' / ' + clock(d || 0) : '생방송';
  }
  function refresh(v) {
    if (!ui) build();
    draw(ui.play, v.paused ? PLAY : PAUSE);
    if (!dragging) show(v.currentTime, v.duration);
    ui.seek.style.visibility = isFinite(v.duration) ? '' : 'hidden';
    ui.s.textContent = speed + '배';
    ui.q.textContent = ((want === 'auto' ? '자동 ' : '') + now()).trim();
    ui.box.classList.toggle('rp-away', wide && !v.paused && !ui.menu && !dragging && Date.now() > awakeUntil);
  }
  // 자막은 영상 바로 아래에 두고, 아래에 자리가 없으면 영상 안쪽 아래에 둔다.
  function captions(p, v) {
    var c = p.querySelector('.ytp-caption-window-container');
    if (!c || !v.videoWidth) return;
    var W = p.clientWidth, H = p.clientHeight, k = Math.min(W / v.videoWidth, H / v.videoHeight);
    var w = v.videoWidth * k, h = v.videoHeight * k, top = (H - h) / 2, room = top - (app ? 0 : 110), below = room >= 84;
    var lift = !below && wide && ui && !ui.box.classList.contains('rp-away') ? Math.max(0, 68 - top) : 0;
    function set(n, x) { c.style.setProperty(n, Math.round(x) + 'px', 'important'); }
    set('left', below ? 0 : (W - w) / 2); set('width', below ? W : w);
    set('top', below ? top + h + 10 : top); set('height', below ? room - 10 : h - 12 - lift);
    c.classList.toggle('rp-below', below); c.classList.toggle('rp-over', !below);
  }
  // 알림과 잠금 화면의 버튼이 맞게 보이도록 재생 상태와 제목을 앱에 알린다.
  var told = '';
  function report(p, v) {
    if (!app || !app.state) return;
    var d = p.getVideoData && p.getVideoData(), t = (d && d.title) || document.title.replace(/ - YouTube$/, ''), s = !v.paused && !v.ended;
    if (told === s + t) return;
    told = s + t;
    app.state(s, t);
  }
  var started = false, asked = 0, ended = 0;
  function tick() {
    var p = document.getElementById('movie_player');
    var v = p && p.querySelector('video');
    if (!v) return;
    style();
    document.documentElement.classList.add('rp');
    for (var e = p; e && e !== document.body; e = e.parentElement) {
      e.classList.remove('rp-hide');
      if (e !== p) e.classList.add('rp-up');
      var sib = e.parentElement ? e.parentElement.children : [];
      for (var i = 0; i < sib.length; i++) if (sib[i] !== e) sib[i].classList.add('rp-hide');
    }
    if (v.controls !== !app) v.controls = !app;
    if (app) refresh(v);
    captions(p, v);
    // 3. 그래도 광고가 나오면 건너뛰기를 누르거나 끝으로 넘긴다.
    if (p.classList.contains('ad-showing')) {
      var b = p.querySelector('.ytp-ad-skip-button,.ytp-ad-skip-button-modern,.ytp-skip-ad-button');
      if (b) b.click();
      v.muted = true; v.__ad = true;
      if (isFinite(v.duration) && v.duration > 0) v.currentTime = v.duration;
      return;
    }
    if (v.__ad) { v.__ad = false; v.muted = false; }
    if (app) pace(p, v);
    report(p, v);
    // 노래가 끝나면 다음 노래로 넘어간다.
    if (v.ended && started && Date.now() - ended > 5000 && music()) { ended = Date.now(); skip(); }
    if (started && !applied) setQuality(p);
    if (!started) {
      if (p.unMute) p.unMute();
      v.muted = false;
      // 실제로 화면이 흐르기 시작할 때까지 1.5초마다 재생을 다시 시킨다.
      if (!v.paused && v.readyState > 2 && v.currentTime > 0) started = true;
      else if (Date.now() - asked > 1500) {
        asked = Date.now();
        if (p.playVideo) p.playVideo();
        else { var r = v.play(); if (r && r.catch) r.catch(function () {}); }
      }
    }
  }
  setInterval(tick, 300);
})();
