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
      '#rp-menu.rp-left div{padding:9px 20px}' +
      '#rp-tab,#rp-back,#rp-cc,#rp-fit{position:absolute;top:8px;padding:12px 16px;border-radius:22px;background:#222}#rp-tab{left:94px}#rp-back{left:8px}#rp-back,#rp-tab{padding:12px 10px}.rp-now{background:#fff!important;color:#000}#rp-cc{right:60px}#rp-fit{left:32px;display:none}.rp-wide #rp-fit{display:block}' +
      '#rp-set{position:absolute;top:8px;right:8px;width:44px;height:38px;border-radius:22px;background:#222;display:flex;align-items:center;justify-content:center}#rp-set svg{width:22px;height:22px;fill:#fff}' +
      '#rp-menu.rp-set{top:56px;right:8px;bottom:auto}#rp-menu.rp-set div{padding:9px 20px}#rp-menu p{margin:0;padding:10px 20px 6px;color:#aaa;font-size:12px}.rp-wide #rp-menu.rp-set,.rp-wide #rp-set{right:32px}' +
      '#rp-flash{position:absolute;top:calc(50% - 34px);transform:translate(-50%,-50%);min-width:72px;height:72px;box-sizing:border-box;border-radius:36px;background:rgba(0,0,0,.6);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;pointer-events:none;animation:rp-pop .55s ease-out forwards}.rp-wide #rp-flash{top:50%}#rp-flash svg{width:34px;height:34px;fill:#fff;display:block}#rp-flash span{font-size:13px}' +
      '@keyframes rp-pop{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}25%{opacity:1;transform:translate(-50%,-50%) scale(1)}60%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) scale(1.25)}}' +
      '#rp-info{position:absolute;left:0;right:0;bottom:68px;padding:0 16px;box-sizing:border-box;pointer-events:none;text-shadow:0 0 4px #000,0 1px 2px #000}.rp-wide #rp-info{padding:0 40px}.rp-wide .rp-away #rp-info{display:none}' +
      '#rp-owner{display:flex;align-items:center;gap:10px;padding:2px 0 8px}#rp-owner:empty{display:none}#rp-owner span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.35}#rp-face{flex:none;width:32px;height:32px;border-radius:50%;overflow:hidden;background:#0f766e;display:flex;align-items:center;justify-content:center;text-shadow:none}#rp-face img{width:100%;height:100%;object-fit:cover;display:block}#rp-sub{flex:none;pointer-events:auto;padding:10px 16px;border-radius:18px;background:#fff;color:#000;text-shadow:none}' +
      '#rp-name{padding:6px 0;line-height:1.35;font-size:15px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}#rp-name:empty{display:none}.rp-wide #rp-name{-webkit-line-clamp:1}' +
      'html.rp #movie_player,#rp-ui{transition:opacity .18s ease-out}html.rp-turn #movie_player,html.rp-turn #rp-ui{opacity:0!important;transition:none!important}' +
      '#rp-fast{position:absolute;top:60px;left:50%;transform:translateX(-50%);padding:10px 16px;border-radius:20px;background:rgba(0,0,0,.6);pointer-events:none}' +
      '.rp-wide #rp-cc{right:84px}.rp-wide .rp-away #rp-set,.rp-wide .rp-away #rp-cc,.rp-wide .rp-away #rp-fit{display:none}#rp-menu.rp-left{left:32px;right:auto;top:56px;bottom:auto}' +
      'html.rp-nocc #movie_player>.ytp-caption-window-container{display:none!important}' +
      '.rp-wide #rp-tab,.rp-wide #rp-back{display:none}' +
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
    wide: function (on) { wide = on; document.documentElement.classList.toggle('rp-wide', on); draw(ui && ui.full, on ? SMALL : WIDE); if (ui) closeMenu(); wake(); if (turns(on)) turnAround(); place(player(), video()); },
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
    BACK = 'M11 6v12l-8.5-6zM21 6v12l-8.5-6z', AHEAD = 'M13 6v12l8.5-6zM3 6v12l8.5-6z',
    GEAR = 'M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.6 7.6 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7.6 7.6 0 0 0-1.7 1l-2.5-1-2 3.5L6.600 11a7.500 7.500 0 0 0 0 2l-2.200 1.600 2 3.500 2.500-1a7.600 7.600 0 0 0 1.700 1l.4 2.600h4l.4-2.600a7.600 7.600 0 0 0 1.700-1l2.500 1 2-3.500zM13 15.200a3.200 3.200 0 1 1 0-6.400 3.200 3.200 0 0 1 0 6.400z',
    SMALL = 'M5 16h3v3h2v-5H5zM8 8H5v2h5V5H8zM14 19h2v-3h3v-2h-5zM16 8V5h-2v5h5V8z';
  // 재생 속도는 다음 영상과 다음에 켤 때에도 이어진다.
  var SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2], speed = 1;
  try { var kept = +localStorage.getItem('rp-speed'); if (SPEEDS.indexOf(kept) >= 0) speed = kept; } catch (e) {}
  // 두 번 눌러 건너뛰는 간격(초)
  var BUILD = '12월 29일 1시 40분';
  var STEPS = [5, 10, 15, 30, 60], step = 10;
  try { var s0 = +localStorage.getItem('rp-step'); if (STEPS.indexOf(s0) >= 0) step = s0; } catch (e) {}
  var hold = false, named = true;
  try { named = localStorage.getItem('rp-name') !== '0'; } catch (e) {}
  function setSpeed(n) { speed = n; try { localStorage.setItem('rp-speed', n); } catch (e) {} }
  function pace(p, v) {
    var n = hold ? 2 : speed;
    if (v.playbackRate === n) return;
    if (p.setPlaybackRate) p.setPlaybackRate(n);
    v.playbackRate = n;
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
    if (v.paused) { loud(p, v); if (p.playVideo) p.playVideo(); else v.play(); } else { if (p.pauseVideo) p.pauseVideo(); else v.pause(); }
  }
  function now() {
    var p = player(), v = video(), q = p && p.getPlaybackQuality && p.getPlaybackQuality();
    if (NAME[q]) return NAME[q];
    var n = v ? Math.min(v.videoWidth, v.videoHeight) : 0;
    return n ? n + 'p' : '';
  }
  // 누른 것이 보이게 잠깐 커지며 사라지는 표시. side: -1 왼쪽, 0 가운데, 1 오른쪽
  function flash(side, d, text) {
    if (ui.flash) ui.flash.remove();
    var f = ui.flash = add(ui.box, 'div', 'rp-flash');
    f.style.left = side < 0 ? '20%' : side > 0 ? '80%' : '50%';
    if (d) draw(add(f, 'div'), d);
    if (text) add(f, 'span').textContent = text;
    f.addEventListener('animationend', function () { f.remove(); if (ui.flash === f) ui.flash = null; });
  }
  function tapToggle() { var v = video(); if (!v) return; flash(0, v.paused ? PLAY : PAUSE); toggle(); }
  // 가운데는 바로 재생/일시정지. 양옆은 두 번부터 건너뛰고, 이어서 누를 때마다 더 간다.
  var tapSide = 0, tapAt = 0, tapWait = 0, jumped = 0, goal = 0;
  function tap(x, away) {
    var side = x < .35 ? -1 : x > .65 ? 1 : 0, v = video(), p = player(), t = Date.now();
    var again = side && side === tapSide && t - tapAt < (jumped ? 700 : 300);
    clearTimeout(tapWait);
    tapSide = side; tapAt = t;
    if (!again) {
      jumped = 0;
      if (away) return;
      if (side) tapWait = setTimeout(tapToggle, 300); else tapToggle();
      return;
    }
    if (!v || !isFinite(v.duration)) return;
    if (!jumped) goal = v.currentTime;
    var to = Math.max(0, Math.min(v.duration - .5, goal + side * step));
    jumped += step; goal = to;
    if (p.seekTo) p.seekTo(to, true); else v.currentTime = to;
    show(to, v.duration);
    flash(side, side < 0 ? BACK : AHEAD, jumped + '초');
  }
  function setMenu() {
    if (ui.menu) return closeMenu();
    ui.menu = add(ui.box, 'div', 'rp-menu');
    ui.menu.className = 'rp-set';
    add(ui.menu, 'div', '', '제목과 채널 보기', function () { named = !named; try { localStorage.setItem('rp-name', named ? '1' : '0'); } catch (e) {} closeMenu(); }).textContent = (named ? '✓ ' : '') + '제목과 채널 보기';
    add(ui.menu, 'p').textContent = '두 번 눌러 건너뛰는 간격';
    STEPS.forEach(function (n) {
      add(ui.menu, 'div', '', n + '초', function () { step = n; try { localStorage.setItem('rp-step', n); } catch (e) {} closeMenu(); }).textContent = (n === step ? '✓ ' : '') + n + '초';
    });
    if (app.unlimited && !app.unlimited()) add(ui.menu, 'div', '', '배터리 제한 풀기', function () { closeMenu(); app.askUnlimited(); }).textContent = '배터리 제한 풀기';
    add(ui.menu, 'div', '', '소리 되살리기', function () { closeMenu(); again('직접'); }).textContent = '소리 되살리기';
    if (app.exits) add(ui.menu, 'div', '', '꺼진 이유 보기', function () {
      closeMenu();
      ui.menu = add(ui.box, 'div', 'rp-menu'); ui.menu.className = 'rp-set';
      var t = add(ui.menu, 'p'); t.style.cssText = 'color:#fff;white-space:pre-wrap;line-height:1.5;padding:12px 16px;max-width:300px;overflow-wrap:anywhere';
      var why = '';
      try { why = localStorage.getItem('rp-why') || ''; } catch (e) {}
      t.textContent = [app.exits(), why && '다시 연 기록 ' + why].filter(Boolean).join('\n') || '기록이 없습니다';
    }).textContent = '꺼진 이유 보기';
    add(ui.menu, 'p').textContent = '화면 버전 ' + BUILD;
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
  // 영상 모드에서는 음악으로 분류된 영상을 건너뛴다. 계속 음악만 나오면 여덟 번에서 멈춘다.
  var checked = '';
  function skipMusic() {
    var id = current();
    if (!app.post || !id || checked === id || music()) return;
    checked = id;
    function judge(kind) {
      var n = 0;
      try { n = +sessionStorage.getItem('rp-skip') || 0; } catch (e) {}
      var skip = /^(music|음악)$/i.test(kind) && n < 8 && !music() && current() === id;
      try { sessionStorage.setItem('rp-skip', skip ? n + 1 : 0); } catch (e) {}
      if (!skip) return;
      if (app.music) app.music();
      app.next();
    }
    var m = first && first.microformat && first.microformat.playerMicroformatRenderer;
    if (m && m.category) judge(m.category); else category(id).then(judge);
  }
  function toVideo() { music(false); closeList(); ui.back.style.opacity = .35; app.next(); }
  function openList() {
    ui.list = add(ui.box, 'div', 'rp-list');
    var line = add(ui.list, 'form'), input = add(line, 'input');
    line.className = 'rp-line';
    input.type = 'search'; input.placeholder = '음악 영상 검색'; input.enterKeyHint = 'search';
    function go() { input.blur(); if (input.value.trim()) search(input.value.trim()); else { turn++; results = null; note = ''; list(); } }
    // 한글을 조합하는 중에 눌러도 검색되게 폼으로 받는다.
    line.addEventListener('submit', function (e) { e.preventDefault(); e.stopPropagation(); go(); });
    add(line, 'div', '', '검색', go).textContent = '검색';
    add(line, 'div', '', '닫기', function () { turn++; if (results || note) { results = null; note = ''; input.value = ''; list(); } else closeList(); }).textContent = '닫기';
    ui.songs = add(ui.list, 'div', 'rp-songs');
    list();
  }
  function list() {
    if (!ui || !ui.list) return;
    ui.songs.textContent = '';
    ui.songs.scrollTop = 0;
    if (!results && !note && music()) {
      var back = add(ui.songs, 'div'); back.className = 'rp-line';
      add(back, 'div', '', '영상 모드로 돌아가기', toVideo).textContent = '영상 모드로 돌아가기';
    }
    var say = note || (results ? '검색 결과' : songs.length ? '내 목록 ' + songs.length + '곡' : '음악을 검색해서 목록에 넣으세요');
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
  // 유튜브에서 검색한 뒤 영상마다 붙은 카테고리를 확인해 '음악'인 것만 보여 준다.
  var turn = 0, asking = '', way = 0, trace = '';
  function ask(path, body) {
    body.context = { client: { clientName: 'WEB', clientVersion: '2.20261201.00.00', hl: 'ko', gl: 'KR' } };
    return fetch('/youtubei/v1/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (x) { if (!x.ok) throw new Error(x.status); return x.json(); });
  }
  function said(t) { return !t ? '' : t.simpleText || (t.runs || []).map(function (x) { return x.text; }).join(''); }
  function category(id) {
    return ask('player?prettyPrint=false&fields=microformat', { videoId: id }).then(function (o) {
      return o.microformat.playerMicroformatRenderer.category || Promise.reject();
    }).catch(function () {
      return fetch('/watch?v=' + id).then(function (x) { return x.text(); }).then(function (t) { return (t.match(/category(?:"|\\x22)+:(?:"|\\x22)+([^"\\]+)/) || [])[1] || ''; });
    }).catch(function () { return ''; });
  }
  function search(q) {
    var mine = ++turn, known = 0, seen = {}, page = 0;
    function live() { return mine === turn && ui && ui.list; }
    asking = q; results = null; note = "'" + q + "' 찾는 중입니다"; list();
    // 유튜브 검색이나 카테고리 확인이 막히면 유튜브 뮤직에서 찾는다.
    function other() { if (live()) { way = 0; trace = ''; send(); } }
    function more(body) {
      return ask('search?prettyPrint=false', body).then(function (o) {
        var todo = [], token = '';
        each(o, function (x) {
          var v = x.videoRenderer, c = x.continuationCommand;
          if (c && c.token) token = c.token;
          if (v && v.videoId && !seen[v.videoId]) { seen[v.videoId] = 1; todo.push({ id: v.videoId, t: said(v.title), a: [said(v.ownerText), said(v.lengthText)].filter(Boolean).join(' • ') }); }
        });
        var kinds = [], at = 0;
        // 확인이 끝난 데까지 검색 순서대로 보여 준다.
        function put() {
          var before = at;
          while (at < todo.length && kinds[at] !== undefined) {
            if (/^(music|음악)$/i.test(kinds[at])) { results = results || []; results.push(todo[at]); }
            at++;
          }
          if (at !== before && results) { note = ''; var y = ui.songs.scrollTop; list(); ui.songs.scrollTop = y; }
        }
        var next = 0;
        function work() {
          if (!live() || next >= todo.length) return;
          var i = next++;
          return category(todo[i].id).then(function (k) { kinds[i] = k; if (k) known++; if (live()) put(); return work(); });
        }
        return Promise.all([work(), work(), work(), work(), work()]).then(function () {
          if (!live()) return;
          if (!known) return other();
          if ((!results || results.length < 10) && token && ++page < 3) return more({ continuation: token });
          if (!results) { note = "'" + q + "' 검색 결과에 음악 영상이 없습니다"; list(); }
        });
      });
    }
    more({ query: q, params: 'EgIQAQ==' }).catch(function () { if (!results) other(); });
  }
  var WAYS = [['EgWKAQIQAWoMEA4QChADEAQQCRAF', '1.20261201.01.00'], ['EgWKAQIIAWoMEA4QChADEAQQCRAF', '1.20261201.01.00'], ['EgWKAQIIAWoKEAkQBRAKEAMQBA==', '1.20250601.01.00']];
  function send() {
    app.post('https://music.youtube.com/youtubei/v1/search?prettyPrint=false', JSON.stringify({
      context: { client: { clientName: 'WEB_REMIX', clientVersion: WAYS[way][1], hl: 'ko', gl: 'KR' } }, query: asking, params: WAYS[way][0]
    }));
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
  // 자막: 고른 적이 없으면 유튜브가 하는 대로 두고, 고르면 다음 영상에도 이어진다.
  var cc = '', ccFor = '', ccTry = 0;
  try { cc = localStorage.getItem('rp-cc') || ''; } catch (e) {}
  function track(p) { try { var t = p.getOption && p.getOption('captions', 'track'); return (t && t.languageCode) || ''; } catch (e) { return ''; } }
  function ccOn(p) { return cc === '0' ? false : cc === '1' || !!track(p) || !!p.querySelector('.caption-window'); }
  function ccFlip() {
    cc = ccOn(player()) ? '0' : '1'; ccFor = ''; ccTry = 0;
    try { localStorage.setItem('rp-cc', cc); } catch (e) {}
  }
  function ccApply(p) {
    document.documentElement.classList.toggle('rp-nocc', cc === '0');
    if (cc !== '1' || !p.setOption) return;
    var id = current();
    if (ccFor !== id) { ccFor = id; ccTry = 0; }
    // 자막 목록이 늦게 오므로 켜질 때까지 1.5초마다 열 번 시도한다. 한국어가 있으면 한국어를 쓴다.
    if (ccTry >= 50 || ccTry++ % 5 || track(p)) return;
    try {
      if (p.loadModule) p.loadModule('captions');
      var l = p.getOption('captions', 'tracklist') || [], t = l.filter(function (x) { return /^ko/.test(x.languageCode); })[0] || l[0];
      if (t) p.setOption('captions', 'track', t);
    } catch (e) {}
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
      if (moved) { moved = false; return; }
      if (ui.menu) closeMenu(); else tap(e.clientX / innerWidth, away);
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
    ui.full = add(row, 'div', '', '전체 화면', function () { goWide(!wide); });
    ui.next = add(row, 'div', '', '다른 영상', function () { if (skip()) return; ui.next.style.opacity = .35; app.next(); });
    draw(ui.next, NEXT);
    ui.fit = add(box, 'div', 'rp-fit', '화면 맞춤', fitMenu);
    gestures(box);
    ui.info = add(box, 'div', 'rp-info'); ui.name = add(ui.info, 'div', 'rp-name'); ui.owner = add(ui.info, 'div', 'rp-owner');
    ui.set = add(box, 'div', 'rp-set', '설정', setMenu); draw(ui.set, GEAR);
    ui.cc = add(box, 'div', 'rp-cc', '자막', ccFlip);
    if (app.post) {
      ui.back = add(box, 'div', 'rp-back', '영상 모드', function () { if (music()) toVideo(); });
      ui.back.textContent = '영상 모드';
      ui.tab = add(box, 'div', 'rp-tab', '음악 모드', openList);
      ui.tab.textContent = '음악 모드';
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
    var n = named ? title(player()) : '';
    if (ui.name.textContent !== n) ui.name.textContent = n;
    drawOwner(named ? owner(player()) : null);
    ui.s.textContent = speed + '배';
    ui.cc.textContent = ccOn(player()) ? '자막 켬' : '자막 끔';
    if (ui.back) { ui.back.classList.toggle('rp-now', !music()); ui.tab.classList.toggle('rp-now', music()); }
    ui.fit.textContent = FITS.filter(function (f) { return f[0] === fit; })[0][1];
    ui.cc.style.opacity = ccOn(player()) ? 1 : .6;
    ui.q.textContent = ((want === 'auto' ? '자동 ' : '') + now()).trim();
    ui.box.classList.toggle('rp-away', wide && !v.paused && !ui.menu && !dragging && Date.now() > awakeUntil);
  }
  // 전체 화면에서 영상을 어떻게 채울지. 숫자는 '전체 보기'에서 키운 배율이다.
  var FITS = [['all', '전체 보기'], ['x', '좌우 맞춤'], ['y', '위아래 맞춤'], ['fill', '화면에 늘림'], ['1.25', '125%'], ['1.5', '150%'], ['2', '200%']];
  var fit = 'all', panX = 0, panY = 0, spareX = 0, spareY = 0, panFor = '';
  try { var f0 = localStorage.getItem('rp-fit'); if (FITS.some(function (f) { return f[0] === f0; })) fit = f0; } catch (e) {}
  function size(p, v) {
    var W = p.clientWidth, H = p.clientHeight, kx = W / v.videoWidth, ky = H / v.videoHeight, k = Math.min(kx, ky), m = wide ? fit : 'all';
    if (m === 'fill') return { W: W, H: H, w: W, h: H };
    if (m === 'x') k = kx; else if (m === 'y') k = ky; else if (+m) k *= +m;
    return { W: W, H: H, w: v.videoWidth * k, h: v.videoHeight * k };
  }
  function place(p, v) {
    if (!app || !v || !v.videoWidth) return;
    var z = size(p, v);
    if (panFor !== current()) { panFor = current(); panX = panY = 0; }
    spareX = Math.max(0, (z.w - z.W) / 2); spareY = Math.max(0, (z.h - z.H) / 2);
    if (spareX < 1) spareX = 0;
    if (spareY < 1) spareY = 0;
    panX = Math.max(-spareX, Math.min(spareX, panX)); panY = Math.max(-spareY, Math.min(spareY, panY));
    function set(n, x) { v.style.setProperty(n, x, 'important'); }
    set('object-fit', 'fill'); set('right', 'auto'); set('bottom', 'auto');
    set('width', z.w + 'px'); set('height', z.h + 'px');
    set('left', (z.W - z.w) / 2 + panX + 'px'); set('top', (z.H - z.h) / 2 + panY + 'px');
  }
  // 화면이 돌아가는 동안에는 크기가 여러 번 바뀐다. 그동안 가려 두고, 자리가 잡히면 부드럽게 보여 준다.
  var turning = 0;
  function turns(on) {
    var v = video(), lying = innerWidth > innerHeight;
    return !!v && !!v.videoWidth && (on ? !lying && v.videoWidth >= v.videoHeight : lying);
  }
  function settle(ms) {
    clearTimeout(turning);
    turning = setTimeout(function () { turning = 0; place(player(), video()); document.documentElement.classList.remove('rp-turn'); }, ms);
  }
  function turnAround() { document.documentElement.classList.add('rp-turn'); settle(900); }
  function goWide(on) {
    if (!turns(on)) { app.wide(on); return; }
    turnAround();
    // 가려진 화면이 실제로 그려진 다음에 돌린다.
    requestAnimationFrame(function () { requestAnimationFrame(function () { app.wide(on); }); });
  }
  if (app) window.addEventListener('resize', function () {
    place(player(), video());
    if (turning) settle(innerWidth > innerHeight === wide ? 130 : 700);
  });
  function fitMenu() {
    if (ui.menu) return closeMenu();
    ui.menu = add(ui.box, 'div', 'rp-menu');
    ui.menu.className = 'rp-left';
    FITS.forEach(function (f) {
      add(ui.menu, 'div', '', f[1], function () {
        fit = f[0]; panX = panY = 0;
        try { localStorage.setItem('rp-fit', fit); } catch (e) {}
        closeMenu(); place(player(), video());
      }).textContent = (f[0] === fit ? '✓ ' : '') + f[1];
    });
  }
  // 위로 밀면 전체 화면, 아래로 밀면 원래 화면. 영상이 화면 밖으로 넘친 쪽은 밀어서 옮긴다.
  function gestures(box) {
    var from = null, timer = 0;
    // 같은 자리를 0.5초 누르고 있으면 뗄 때까지 2배속
    function release() {
      clearTimeout(timer);
      if (!hold) return;
      hold = false; moved = true;
      if (ui.fast) { ui.fast.remove(); ui.fast = null; }
      var v = video(); if (v) pace(player(), v);
    }
    box.addEventListener('contextmenu', function (e) { if (e.target === box) e.preventDefault(); });
    box.addEventListener('pointerdown', function (e) {
      moved = false;
      from = e.isPrimary && e.target === box ? { x: e.clientX, y: e.clientY, px: panX, py: panY, edge: e.clientY < 24 || e.clientY > innerHeight - 24 } : null;
      release(); moved = false;
      if (from) timer = setTimeout(function () {
        var v = video();
        if (!v || v.paused || moved || ui.menu) return;
        hold = true; pace(player(), v);
        ui.fast = add(box, 'div', 'rp-fast'); ui.fast.textContent = '2배속';
      }, 500);
    });
    box.addEventListener('pointermove', function (e) {
      if (!from || !e.isPrimary || hold) return;
      var dx = e.clientX - from.x, dy = e.clientY - from.y;
      if (Math.abs(dx) + Math.abs(dy) > 12) { moved = true; clearTimeout(timer); }
      if (moved && wide && (spareX || spareY)) { panX = from.px + dx; panY = from.py + dy; place(player(), video()); }
    });
    box.addEventListener('pointerup', function (e) {
      if (!from || !e.isPrimary) return;
      if (hold) { from = null; release(); return; }
      release();
      var dx = e.clientX - from.x, dy = e.clientY - from.y, ok = !from.edge && Math.abs(dy) > 60 && Math.abs(dy) > Math.abs(dx) * 1.5;
      from = null;
      if (ok && !wide && dy < 0) goWide(true);
      if (ok && wide && dy > 0 && !spareY) goWide(false);
    });
    box.addEventListener('pointercancel', function () { from = null; release(); });
  }
  var moved = false;
  // 자막은 영상 바로 아래에 두고, 아래에 자리가 없으면 영상 안쪽 아래에 둔다.
  function captions(p, v) {
    var c = p.querySelector('.ytp-caption-window-container');
    if (!c || !v.videoWidth) return;
    var z = size(p, v), W = z.W, H = z.H, w = Math.min(W, z.w), h = Math.min(H, z.h), top = (H - h) / 2, name = ui && ui.info.offsetHeight || 0, room = top - (app ? wide ? 0 : name : 110), below = room >= 84;
    // 버튼 줄과 제목에 가리지 않을 만큼 올린다.
    var lift = below || !ui ? 0 : Math.max(0, (wide ? ui.box.classList.contains('rp-away') ? 0 : 68 + name : name) - top);
    function set(n, x) { c.style.setProperty(n, Math.round(x) + 'px', 'important'); }
    set('left', below ? 0 : (W - w) / 2); set('width', below ? W : w);
    set('top', below ? top + h + 10 : top); set('height', below ? room - 10 : h - 12 - lift);
    c.classList.toggle('rp-below', below); c.classList.toggle('rp-over', !below);
  }
  // 알림과 잠금 화면의 버튼이 맞게 보이도록 재생 상태와 제목을 앱에 알린다.
  // 제목은 재생기, 영상 정보, 페이지 제목 순으로 찾고, 다 없으면 유튜브에 한 번 물어본다.
  var names = {};
  function title(p) {
    var id = current(), r = null, t = '';
    function of(v) { return v && v.title && (!v.videoId || !id || v.videoId === id) ? v.title : ''; }
    try { t = of(p.getVideoData && p.getVideoData()); } catch (e) {}
    try { r = !t && p.getPlayerResponse && p.getPlayerResponse(); } catch (e) {}
    t = t || of(r && r.videoDetails) || of(first && first.videoDetails) || document.title.replace(/ - YouTube$/, '').replace(/^YouTube$/, '').trim();
    if (t || !id) return t;
    if (names[id] === undefined) {
      names[id] = '';
      fetch('/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id)).then(function (x) { return x.json(); }).then(function (o) { names[id] = o.title || ''; }).catch(function () {});
    }
    return names[id];
  }
  // 채널 이름과 아이콘. 페이지에 없는 것만 유튜브에 한 번 물어본다.
  var owners = {};
  function owner(p) {
    var id = current(), o = owners[id];
    if (!id || (o && o.done)) return o;
    if (!o) o = owners[id] = { n: '', c: '', i: '', done: false, at: Date.now() };
    var d = null, r = null, img = document.querySelector('ytm-slim-owner-renderer img, .slim-owner-profile-icon img');
    try { r = p.getPlayerResponse && p.getPlayerResponse(); } catch (e) {}
    [r, first].forEach(function (x) { x = x && x.videoDetails; if (!d && x && x.videoId === id) d = x; });
    if (d) { o.n = o.n || d.author || ''; o.c = o.c || d.channelId || ''; }
    if (!o.i && img && /^https:/.test(img.src)) o.i = img.src;
    if (o.n && o.c && o.i) o.done = true;
    else if (Date.now() - o.at > 2000) {
      o.done = true;
      ask('next?prettyPrint=false', { videoId: id }).then(function (x) {
        var found = false;
        each(x, function (y) {
          var v = y.videoOwnerRenderer;
          if (!v || found) return;
          found = true;
          var t = (v.thumbnail && v.thumbnail.thumbnails) || [], b = v.navigationEndpoint && v.navigationEndpoint.browseEndpoint;
          o.n = o.n || said(v.title); o.c = o.c || (b && b.browseId) || ''; o.i = o.i || (t.length ? t[t.length - 1].url : '');
        });
      }).catch(function () {});
    }
    return o;
  }
  function drawOwner(o) {
    var key = o && o.n ? [o.n, o.c, o.i].join('|') : '';
    if (ui.owner.__k === key) return;
    ui.owner.__k = key;
    ui.owner.textContent = '';
    if (!key) return;
    var face = add(ui.owner, 'div', 'rp-face'), letter = Array.from(o.n)[0];
    face.textContent = letter;
    if (o.i) {
      var g = document.createElement('img');
      g.alt = ''; g.onload = function () { face.textContent = ''; face.appendChild(g); }; g.src = o.i;
    }
    add(ui.owner, 'span').textContent = o.n;
    // 이 앱에는 유튜브 로그인이 없어서, 로그인된 유튜브의 구독 화면을 연다.
    if (app.subscribe && /^UC[\w-]{22}$/.test(o.c)) add(ui.owner, 'div', 'rp-sub', '구독', function () { app.subscribe(o.c); }).textContent = '구독';
  }
  var told = '';
  function report(p, v) {
    if (!app || !app.state) return;
    var t = title(p), s = !v.paused && !v.ended;
    if (told === s + t) return;
    told = s + t;
    app.state(s, t);
  }
  // 보던 자리를 적어 두고, 화면이 꺼졌다 되살아나면 거기서 잇는다.
  var saved = null, savedAt = 0;
  var reopened = false;
  try { reopened = sessionStorage.getItem('rp-again') === '1'; sessionStorage.removeItem('rp-again'); } catch (e) {}
  if (window.__rpBack || reopened) try {
    saved = parse(localStorage.getItem('rp-at'));
    if (saved && saved.id === current()) { if (saved.m) music(true); } else saved = null;
  } catch (e) {}
  function keepPlace(p, v) {
    if (saved) { if (saved.t > 5 && p.seekTo) p.seekTo(saved.t, true); saved = null; return; }
    if (Date.now() - savedAt < 5000) return;
    savedAt = Date.now();
    try { localStorage.setItem('rp-at', JSON.stringify({ id: current(), t: Math.floor(v.currentTime), m: music() })); } catch (e) {}
  }
  // 이 앱에는 음소거 버튼이 없다. 유튜브가 소리를 끄거나 줄여 두면 늘 되돌린다.
  function loud(p, v) {
    try {
      if (p.isMuted && p.isMuted() && p.unMute) p.unMute();
      if (p.getVolume && p.getVolume() < 100 && p.setVolume) p.setVolume(100);
    } catch (e) {}
    if (v.muted) v.muted = false;
    if (v.volume < 1) v.volume = 1;
  }
  // 영상 페이지를 다시 열어 보던 자리부터 잇는다. 인터넷이 될 때만 한다.
  var opening = false;
  function again(why) {
    var v = video(), id = current();
    if (opening || !v || !id) return;
    opening = true;
    fetch('/generate_204', { cache: 'no-store' }).then(function () {
      if (current() !== id) { opening = false; return; }
      try {
        localStorage.setItem('rp-at', JSON.stringify({ id: id, t: Math.floor(v.currentTime), m: music() }));
        localStorage.setItem('rp-why', new Date().toLocaleString('ko-KR') + ' ' + why);
        sessionStorage.setItem('rp-again', '1');
      } catch (e) {}
      location.reload();
    }).catch(function () { opening = false; });
  }
  // 재생 중인데 영상이 15초 멈춰 있거나, 영상은 흐르는데 소리 자료가 10초 동안 안 풀리면 다시 연다.
  // 같은 영상에서는 10분에 세 번까지만 한다.
  var lastT = -1, movedAt = 0, lastA = -1, heardAt = 0, heard = false, watched = null;
  function watch(v) {
    var t = Date.now(), a = v.webkitAudioDecodedByteCount;
    if (watched !== v || v.paused || v.ended || !movedAt || t - (watch.at || 0) > 3000) {
      watched = v; movedAt = heardAt = t; lastT = v.currentTime; lastA = a; watch.at = t;
      if (v.paused || v.ended) return;
    }
    watch.at = t;
    if (v.currentTime !== lastT) { lastT = v.currentTime; movedAt = t; } else heardAt = t;
    if (a !== lastA) { if (a > 0) heard = true; lastA = a; heardAt = t; }
    // 끝부분은 소리를 미리 다 풀어 두므로 세지 않는다.
    if (!isFinite(v.duration) || v.duration - v.currentTime < 20) heardAt = t;
    var why = t - movedAt > 15000 ? '영상 멈춤' : heard && t - heardAt > 10000 ? '소리 끊김' : '';
    if (!why) return;
    movedAt = heardAt = t;
    var log = [];
    try { log = parse(sessionStorage.getItem('rp-tries')) || []; } catch (e) {}
    log = log.filter(function (x) { return x[0] === current() && t - x[1] < 600000; });
    if (log.length >= 3) return;
    log.push([current(), t]);
    try { sessionStorage.setItem('rp-tries', JSON.stringify(log)); } catch (e) {}
    again(why);
  }
  var started = false, asked = 0, ended = 0;
  function tick() {
    var p = document.getElementById('movie_player');
    var v = p && p.querySelector('video');
    if (app) cover();
    if (!v) { if (app) document.documentElement.classList.remove('rp'); return; }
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
    place(p, v);
    captions(p, v);
    // 3. 그래도 광고가 나오면 건너뛰기를 누르거나 끝으로 넘긴다.
    if (p.classList.contains('ad-showing')) {
      var b = p.querySelector('.ytp-ad-skip-button,.ytp-ad-skip-button-modern,.ytp-skip-ad-button');
      if (b) b.click();
      v.muted = true; v.__ad = true;
      if (isFinite(v.duration) && v.duration > 0) v.currentTime = v.duration;
      return;
    }
    v.__ad = false;
    if (app) loud(p, v);
    if (app) { pace(p, v); ccApply(p); }
    if (app) skipMusic();
    report(p, v);
    // 노래가 끝나면 다음 노래로 넘어간다.
    if (v.ended && started && Date.now() - ended > 5000 && music()) { ended = Date.now(); skip(); }
    if (started && app) { keepPlace(p, v); watch(v); }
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
  // 영상이 준비되기 전에 밑에 깔린 유튜브 화면이 비치지 않게, 페이지가 열리는 순간부터 가리고 도는 표시만 둔다.
  function cover() {
    if (document.getElementById('rp-cover') || !document.documentElement) return;
    var s = document.createElement('style');
    s.id = 'rp-cover';
    s.textContent = 'html{background:#000!important}html body{visibility:hidden!important}html.rp #movie_player{visibility:visible!important}' +
      'html:not(.rp)::after{content:"";position:fixed;left:50%;top:calc(50% - 34px);width:36px;height:36px;margin:-18px;box-sizing:border-box;border:3px solid #444;border-top-color:#fff;border-radius:50%;animation:rp-spin .8s linear infinite}' +
      '@keyframes rp-spin{to{transform:rotate(360deg)}}';
    document.documentElement.appendChild(s);
  }
  if (app) cover();
  setInterval(tick, 300);
})();
