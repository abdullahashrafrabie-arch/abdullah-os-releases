/* ===== ABDULLAH OS — إضافات 1.3.0: صوت، منبه، ذاكرة، برامج الجهاز، خلفية بتتحرك =====
   كله بيشتغل جوّه التطبيق، ومحتاج نسخة الديسكتوب للحاجات اللي بتلمس الجهاز. */
(function () {
  'use strict';
  var API = window.aos;
  var G = function (k, d) { try { var v = localStorage.getItem('aos:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  var S = function (k, v) { try { localStorage.setItem('aos:' + k, JSON.stringify(v)); } catch (e) {} };
  var ar = function () { try { return JSON.parse(localStorage.getItem('aos:x:lang') || '"ar"') !== 'en'; } catch (e) { return true; } };
  var T = function (a, e) { return ar() ? a : e; };
  var say = function (h, ms) { try { window.toast(h, ms); } catch (e) {} };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var run = function (t) { try { window.aosRun(t); } catch (e) {} };

  /* ---------- 1) الخلفية بتتحرك ---------- */
  var st = document.createElement('style');
  st.textContent =
    '#desk{background:transparent!important}' +
    'html,body{background:transparent!important}' +
    '.win{backdrop-filter:none!important;background:#f4f4f4f8!important;box-shadow:0 8px 22px #0003!important}' +
    '#menubar,#dock{backdrop-filter:none!important}' +
    '#menubar{background:rgba(246,246,246,.96)!important}' +
    '#dock{background:rgba(255,255,255,.9)!important}' +
    '#kimbo{bottom:0!important}' +
    '#kimbo .bub{bottom:112px}' +
    'body.animon #desk::before{content:"";position:absolute;inset:-12%;pointer-events:none;z-index:0;' +
    'background:radial-gradient(circle at 22% 28%,rgba(255,90,44,.13),transparent 42%),' +
    'radial-gradient(circle at 78% 66%,rgba(39,87,217,.12),transparent 44%),' +
    'radial-gradient(circle at 52% 92%,rgba(105,224,140,.12),transparent 40%);' +
    'background-size:180% 180%;animation:aosDrift 42s linear infinite alternate}' +
    '@keyframes aosDrift{from{transform:translate3d(0,0,0) scale(1)}to{transform:translate3d(-70px,-45px,0) scale(1.12)}}' +
    'body.animon #kimbo{animation:aosWalk 42s linear infinite alternate}' +
    '@keyframes aosWalk{from{translate:0 0}to{translate:-70px 0}}' +
    'body.noanim #desk::before,body.noanim #kimbo,body.aosidle #desk::before,body.aosidle #kimbo{animation:none!important}' +
    '#dock{overflow-y:auto!important;overflow-x:hidden!important;max-height:calc(100vh - 46px)!important;scrollbar-width:thin;scroll-behavior:smooth}' +
    '#dock::-webkit-scrollbar{width:7px}#dock::-webkit-scrollbar-thumb{background:#0d0d10aa;border-radius:4px}#dock::-webkit-scrollbar-track{background:transparent}' +
    '#dock>*{flex:0 0 auto!important}' +
    '#dock .dk{flex:0 0 auto!important;min-height:56px}' +
    '#dock .dk.aosd{background:#fff}' +
    '#dock .aossep{width:34px;height:2px;background:#0d0d10aa;margin:4px 0;flex:none}' +
    '#kimbo.jump{animation:aosJump .6s cubic-bezier(.3,1.4,.5,1) 1}' +
    '@keyframes aosJump{0%,100%{translate:0 0}25%{translate:0 -30px}45%{translate:0 -6px}62%{translate:0 -18px}80%{translate:0 0}}' +
    '#kimbo.work{animation:aosWork .35s ease-in-out infinite}' +
    '@keyframes aosWork{0%,100%{rotate:-2deg}50%{rotate:2deg}}';
  document.head.appendChild(st);
  if (G('x:anim', false) === true) document.body.classList.add('animon');
  var idleT = null;
  function idleOn() { document.body.classList.add('aosidle'); }
  function poke() {
    if (idleT) clearTimeout(idleT);
    document.body.classList.remove('aosidle');
    idleT = setTimeout(idleOn, 20000);
  }
  ['pointerdown', 'pointermove', 'keydown', 'wheel'].forEach(function (ev) { addEventListener(ev, poke, { passive: true }); });
  addEventListener('blur', idleOn);
  addEventListener('focus', poke);
  document.addEventListener('visibilitychange', function () { if (document.hidden) idleOn(); else poke(); });
  poke();

  /* ---------- 2) الذاكرة ---------- */
  var mem = function () { return G('x:mem', []); };
  var memSave = function (a) { S('x:mem', a); };
  var memText = function () { var m = mem(); return m.length ? m.map(function (x) { return x.t; }).join(' | ') : ''; };
  function remember(t) {
    t = String(t || '').trim(); if (!t) return false;
    var m = mem(); if (m.some(function (x) { return x.t === t; })) return true;
    m.push({ t: t.slice(0, 400), at: Date.now() }); memSave(m);
    say('<b>' + T('حفظتها', 'Saved') + '</b><br>' + esc(t.slice(0, 120)), 6000);
    return true;
  }
  // الذاكرة بتوصل للأي آي المحلي كمان
  try {
    if (API && API.ai) {
      var origAi = API.ai;
      // الجسر مقفول ومينفعش يتعدل، فبنلفّه في كائن جديد بنفس الدوال
      var bridged = {};
      Object.keys(API).forEach(function (k) { bridged[k] = API[k]; });
      bridged.ai = function (t) {
        var m = memText();
        return origAi(m ? String(t) + ' (المستخدم معروف عنه: ' + m + ')' : t);
      };
      window.aos = bridged;
      API = bridged;
    }
  } catch (e) {}

  /* ---------- 3) المنبه ---------- */
  var alarms = function () { return G('x:alarm', []); };
  var alarmsSave = function (a) { S('x:alarm', a); };
  function nowHM() {
    var d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function ring(a) {
    var o = document.createElement('div');
    o.style.cssText = 'position:fixed;inset:0;z-index:3000;background:rgba(13,13,16,.72);display:grid;place-items:center;direction:rtl';
    o.innerHTML = '<div style="background:#fff4dc;border:4px solid #0d0d10;box-shadow:10px 10px 0 #0d0d10;padding:26px 30px;text-align:center;font-family:Cairo,Tahoma,sans-serif;max-width:90vw">' +
      '<div style="font-size:46px">⏰</div><div style="font-size:24px;font-weight:800;margin:6px 0">' + esc(a.l || T('منبه', 'Alarm')) + '</div>' +
      '<div style="font-size:14px;color:#555;margin-bottom:16px">' + esc(a.t) + '</div>' +
      '<button id="aosRingStop" style="font:inherit;font-weight:700;padding:12px 26px;border:3px solid #0d0d10;background:#ff5a2c;color:#fff;cursor:pointer">' + T('اقفل المنبه', 'Stop') + '</button></div>';
    document.body.appendChild(o);
    var iv = setInterval(function () { try { tone(880, 0, .18, 'square', .09); tone(1180, .2, .18, 'square', .09); } catch (e) {} }, 900);
    var stop = function () { clearInterval(iv); o.remove(); };
    o.querySelector('#aosRingStop').onclick = stop;
    setTimeout(stop, 60000);
    try { if (window.Notification && Notification.permission === 'granted') new Notification('ABDULLAH OS', { body: a.l || 'منبه' }); } catch (e) {}
    try { window.KIMBO && KIMBO.say('المنبه! ' + (a.l || ''), 6000, 'dance'); } catch (e) {}
  }
  setInterval(function () {
    var a = alarms(), hm = nowHM(), today = new Date().toDateString(), ch = false;
    a.forEach(function (x) {
      if (x.t !== hm || x.last === today) return;
      x.last = today; ch = true;
      if (!x.d) { x.off = true; }
      ring(x);
    });
    if (ch) alarmsSave(a);
  }, 5000);

  /* ---------- 4) تطبيق الذاكرة ---------- */
  if (window.APPS && APPS.mem) { /* موجود */ }
  APPS.mem = {
    title: T('ذاكرة', 'Memory'), tag: '', w: 480, h: 520,
    build: function (r) {
      r.innerHTML = '<div class="x" style="padding:14px;direction:rtl;font-family:Cairo,Tahoma,sans-serif">' +
        '<p style="margin:0 0 8px;font-size:13px;color:#555">' + T('أي حاجة تكتبها هنا بتفضل على جهازك، وبتتقال للتطبيق عشان يفتكرها.', 'Saved on this device and used by the app.') + '</p>' +
        '<form id="mf" style="display:flex;gap:6px"><input id="mi" placeholder="' + T('مثال: بحب الكشري، شغلي في Dev-X', 'e.g. I like koshari') + '" style="flex:1;min-width:0;font:inherit;padding:8px;border:2px solid #0d0d10"><button style="font:inherit;padding:8px 14px;border:2px solid #0d0d10;background:#ffd426;font-weight:700">' + T('احفظ', 'Save') + '</button></form>' +
        '<ul id="ml" style="list-style:none;padding:0;margin:12px 0 0"></ul></div>';
      var q = function (s) { return r.querySelector(s); };
      function paint() {
        var m = mem();
        q('#ml').innerHTML = m.length ? m.map(function (x, i) {
          return '<li style="display:flex;gap:8px;align-items:center;border:2px solid #0d0d10;background:#fff;padding:8px;margin:6px 0"><span style="flex:1">' + esc(x.t) + '</span><button data-i="' + i + '" style="border:2px solid #0d0d10;background:#ff5a2c;color:#fff;padding:4px 10px">' + T('امسح', 'Del') + '</button></li>';
        }).join('') : '<li style="border:2px dashed #999;padding:12px;text-align:center;color:#777">' + T('لسه فاضي. اكتب أول حاجة.', 'Empty.') + '</li>';
        r.querySelectorAll('[data-i]').forEach(function (b) {
          b.onclick = function () { var a = mem(); a.splice(+b.dataset.i, 1); memSave(a); paint(); };
        });
      }
      q('#mf').onsubmit = function (e) { e.preventDefault(); if (remember(q('#mi').value)) { q('#mi').value = ''; paint(); } };
      addEventListener('aos:data', paint);
      paint();
      return {};
    }
  };
  try { ICONS.mem = '<path d="M8 4h14v6H8zM6 12h18v6H6zM10 20h10v4H10z" fill="currentColor"/>'; ORDER.push(['mem', APPS.mem.title, '#ffe08a']); buildDock(); dockSync(); } catch (e) {}

  /* ---------- 5) تطبيق المنبه ---------- */
  APPS.alarm = {
    title: T('منبه', 'Alarm'), tag: '', w: 460, h: 520,
    build: function (r) {
      r.innerHTML = '<div class="x" style="padding:14px;direction:rtl;font-family:Cairo,Tahoma,sans-serif">' +
        '<form id="af" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' +
        '<input id="at" type="time" value="07:00" style="font:inherit;padding:8px;border:2px solid #0d0d10">' +
        '<input id="al" placeholder="' + T('اسم المنبه (اختياري)', 'Label') + '" style="flex:1;min-width:120px;font:inherit;padding:8px;border:2px solid #0d0d10">' +
        '<label style="display:flex;gap:4px;align-items:center"><input id="ad" type="checkbox" checked> ' + T('كل يوم', 'Daily') + '</label>' +
        '<button style="font:inherit;padding:8px 14px;border:2px solid #0d0d10;background:#ffd426;font-weight:700">' + T('ضيف', 'Add') + '</button></form>' +
        '<p id="an" style="font-size:13px;color:#555;margin:10px 0"></p>' +
        '<ul id="au" style="list-style:none;padding:0;margin:0"></ul>' +
        '<p style="font-size:12px;color:#777;margin-top:14px">' + T('المنبه شغال والتطبيق مفتوح (في الخلفية عادي). لو قفلت التطبيق مش هيرن.', 'Rings while the app is running.') + '</p></div>';
      var q = function (s) { return r.querySelector(s); };
      function paint() {
        var a = alarms();
        q('#au').innerHTML = a.length ? a.map(function (x, i) {
          return '<li style="display:flex;gap:8px;align-items:center;border:2px solid #0d0d10;background:#fff;padding:10px;margin:6px 0' + (x.off ? ';opacity:.45' : '') + '"><b style="font-size:22px">' + esc(x.t) + '</b><span style="flex:1">' + esc(x.l || '') + (x.d ? ' <small style="color:#666">(' + T('كل يوم', 'daily') + ')</small>' : '') + '</span>' +
            '<button data-t="' + i + '" style="border:2px solid #0d0d10;background:#69e08c;padding:4px 10px">' + T('جرّب', 'Test') + '</button>' +
            '<button data-x="' + i + '" style="border:2px solid #0d0d10;background:#ff5a2c;color:#fff;padding:4px 10px">' + T('امسح', 'Del') + '</button></li>';
        }).join('') : '<li style="border:2px dashed #999;padding:12px;text-align:center;color:#777">' + T('مفيش منبهات', 'No alarms') + '</li>';
        r.querySelectorAll('[data-x]').forEach(function (b) { b.onclick = function () { var a2 = alarms(); a2.splice(+b.dataset.x, 1); alarmsSave(a2); paint(); }; });
        r.querySelectorAll('[data-t]').forEach(function (b) { b.onclick = function () { ring(alarms()[+b.dataset.t]); }; });
        q('#an').textContent = T('دلوقتي: ', 'Now: ') + nowHM();
      }
      q('#af').onsubmit = function (e) {
        e.preventDefault();
        var t = q('#at').value; if (!t) return;
        var a = alarms(); a.push({ t: t, l: q('#al').value.trim(), d: q('#ad').checked, last: '' }); alarmsSave(a);
        q('#al').value = ''; paint();
        try { window.Notification && Notification.requestPermission(); } catch (er) {}
        say(T('اتضاف المنبه', 'Alarm added'));
      };
      paint(); setInterval(function () { if (document.querySelector('#an')) paint(); }, 20000);
      return { show: paint };
    }
  };
  try { ICONS.alarm = '<path d="M12 2a9 9 0 100 18 9 9 0 000-18zm1 4v6l5 3-1 2-6-4V6z" fill="currentColor"/>'; ORDER.push(['alarm', APPS.alarm.title, '#c9d4ff']); buildDock(); dockSync(); } catch (e) {}

  /* ---------- 6) الصوت: تسجيل + تفريغ ---------- */
  var rec = null, chunks = [], recBtn = null, busy = false;
  function base64(buf) {
    var b = new Uint8Array(buf), s = '', i;
    for (i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return btoa(s);
  }
  async function startRec() {
    if (!API) { say('<b>' + T('الصوت محتاج نسخة الديسكتوب', 'Voice needs the desktop app') + '</b>'); return; }
    if (busy) return;
    try {
      var stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunks = [];
      rec = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = async function () {
        stream.getTracks().forEach(function (t) { t.stop(); });
        busy = true;
        if (recBtn) { recBtn.textContent = T('بيفهم...', 'Thinking...'); }
        try {
          var blob = new Blob(chunks, { type: 'audio/webm' });
          var buf = await blob.arrayBuffer();
          var res = await API.listen(base64(buf), 'audio/webm');
          if (res && res.ok && res.text) {
            say('<b>' + T('سمعتك:', 'Heard:') + '</b> ' + esc(res.text.slice(0, 160)), 6000);
            run(res.text);
          } else if (res && res.error) {
            var msg = /Gemini|مفتاح/.test(res.error)
              ? 'مفتاح Gemini مش متسطب على الجهاز ده. افتح الإعدادات ← الصوت، والصق المفتاح، وبعدها الصوت هيشتغل.'
              : res.error;
            say('<b>مش هقدر أسمعك من غير المفتاح</b><br>' + esc(msg), 12000);
          } else {
            say(T('مسمعتش كلام واضح، جرّب تاني.', 'No speech detected.'), 6000);
          }
        } catch (e) {
          say(T('في مشكلة في الصوت', 'Audio error') + ': ' + esc(String(e.message || e)), 8000);
        }
        busy = false;
        if (recBtn) { recBtn.textContent = T('🎙 اتكلم', '🎙 Speak'); }
      };
      rec.start();
      if (recBtn) recBtn.textContent = T('🔴 بسّط وخلاص', '🔴 Stop');
      setTimeout(function () { if (rec && rec.state === 'recording') rec.stop(); }, 15000);
    } catch (e) {
      say('<b>' + T('المايك مش متاح', 'Mic unavailable') + '</b><br>' + esc(String(e.message || e)), 9000);
      if (recBtn) recBtn.textContent = T('🎙 اتكلم', '🎙 Speak');
    }
  }
  function toggleRec() {
    if (rec && rec.state === 'recording') { rec.stop(); return; }
    startRec();
  }
  // زرار عايم جوه الشاشة
  recBtn = document.createElement('button');
  recBtn.id = 'aosRec';
  recBtn.textContent = T('🎙 اتكلم', '🎙 Speak');
  recBtn.style.cssText = 'position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:1450;padding:10px 18px;border:2px solid #0d0d10;background:#ffd426;color:#0d0d10;font:700 14px Cairo,Tahoma,sans-serif;border-radius:22px;box-shadow:0 6px 18px #0003;cursor:pointer';
  recBtn.onclick = function (e) { e.stopPropagation(); toggleRec(); };
  document.body.appendChild(recBtn);
  // زرار «أمر» القديم يفتح التسجيل بالصوت بدل ما يكتب
  setTimeout(function () {
    var m = document.querySelector('#mic');
    if (m) m.onclick = function (e) { e.stopPropagation(); toggleRec(); };
  }, 1200);

  /* ---------- 7) برامج الجهاز المثبتة ---------- */
  function hookProgs() {
    var A; try { A = APPS; } catch (e) { return; }
    if (!A.progs || !A.progs.build) return;
    var orig = A.progs.build;
    A.progs.build = function (r, w) {
      var inst = orig.call(this, r, w);
      if (!API) return inst;
      var host = r.querySelector('.x') || r;
      var box = document.createElement('div');
      box.setAttribute('data-aos-inst', '1');
      box.style.cssText = 'margin-top:18px;border-top:2px dashed #999;padding-top:12px';
      box.innerHTML = '<b style="font-family:var(--pix);font-size:11px">' + T('برامج الجهاز المثبتة', 'Installed apps') + '</b>' +
        '<div style="margin:8px 0"><input id="aosSearch" placeholder="' + T('دوّر على برنامج...', 'Search apps...') + '" style="width:100%;padding:7px;border:2px solid #0d0d10;font:inherit"></div>' +
        '<ul id="aosInst" style="list-style:none;padding:0;margin:0;max-height:220px;overflow:auto"><li style="padding:8px;color:#777">' + T('بيدوّر...', 'Scanning...') + '</li></ul>';
      host.appendChild(box);
      var list = [];
      var paint = function () {
        var q = (box.querySelector('#aosSearch').value || '').toLowerCase();
        var shown = list.filter(function (a) { return a.name.toLowerCase().indexOf(q) >= 0; }).slice(0, 60);
        box.querySelector('#aosInst').innerHTML = shown.length ? shown.map(function (a, i) {
          return '<li style="display:flex;gap:8px;align-items:center;padding:6px;border-bottom:1px solid #ddd"><img width="22" height="22" src="' + (a.icon || '') + '" alt=""><span style="flex:1;font-size:13px">' + esc(a.name) + '</span><button data-p="' + i + '" style="border:2px solid #0d0d10;background:#69e08c;padding:3px 10px">' + T('افتح', 'Open') + '</button></li>';
        }).join('') : '<li style="padding:8px;color:#777">' + T('مفيش نتايج', 'No matches') + '</li>';
        box.querySelectorAll('[data-p]').forEach(function (b) {
          b.onclick = function () {
            var a = shown[+b.dataset.p];
            API.launch(a.path).then(function (ok) { if (!ok) say(T('مقدرتش أفتحه', 'Could not open') + ': ' + esc(a.name)); });
          };
        });
      };
      API.installed().then(function (a) { list = a || []; paint(); }).catch(function () { list = []; paint(); });
      box.querySelector('#aosSearch').oninput = paint;
      return inst;
    };
  }
  hookProgs();

  /* ---------- 8) إعدادات: مفتاح الصوت + الحركة ---------- */
  function hookSettings() {
    var A; try { A = APPS; } catch (e) { return; }
    if (!A.settings || !A.settings.build) return;
    var orig = A.settings.build;
    A.settings.build = function (r, w) {
      var inst = orig.call(this, r, w);
      var host = r.querySelector('.x') || r;
      var box = document.createElement('div');
      box.setAttribute('data-aos-voice', '1');
      box.innerHTML = '<h3>' + T('الصوت (سماع أوامرك)', 'Voice') + '</h3>' +
        '<p style="font-size:12px;color:#666;margin:4px 0">' + T('الصوت بيشتغل بمفتاح Gemini المجاني. حطه هنا وبيتخزن مشفّر على جهازك بس.', 'Needs a free Gemini API key; stored encrypted on this device.') + '</p>' +
        '<div class="row"><input id="aosGk" type="password" placeholder="' + (API && API.hasGkey ? T('مفتاح محفوظ — اكتب واحد جديد', 'Key saved') : 'API key') + '" style="flex:1;min-width:0"><button id="aosGs">' + T('احفظ', 'Save') + '</button></div>' +
        '<div class="row" style="margin-top:6px"><button id="aosGi">' + T('استورد المفتاح من ملف', 'Import key from file') + '</button></div>' +
        '<p style="font-size:12px;color:#666;margin:4px 0 0">' + T('المفتاح بيتخزن مشفّر على جهازك بس، ومش موجود جوه أي نسخة من التطبيق.', 'The key is stored encrypted on your device only, never inside the app files.') + '</p>' +
        '<h3>' + T('الخلفية', 'Background') + '</h3>' +
        '<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="aosAnim" ' + (G('x:anim', false) ? 'checked' : '') + '> ' + T('خلفية متحركة (اختياري)', 'Animated overlay (optional)') + '</label>' +
        '<p style="font-size:12px;color:#666;margin:6px 0 0">' + T('افتراضيًا خلفية سطح مكتبك تفضل زي ما هي، والتطبيق شفاف فوقها.', 'Your wallpaper stays as it is; the app is transparent over it.') + '</p>';
      host.appendChild(box);
      box.querySelector('#aosGs').onclick = function () {
        var v = box.querySelector('#aosGk').value.trim();
        if (!v) return;
        API.gkey(v).then(function () { box.querySelector('#aosGk').value = ''; say('<b>' + T('المفتاح اتحفظ', 'Key saved') + '</b>'); }).catch(function () { say(T('مقدرتش أحفظ المفتاح', 'Could not save')); });
      };
      box.querySelector('#aosGi').onclick = function () {
        if (!API.importGkey) return;
        API.importGkey().then(function (r) {
          if (!r || r.canceled) return;
          say(r.ok ? '<b>' + T('المفتاح اتقرا واتحفظ', 'Key imported') + '</b>' : (r.error || T('مقدرتش أقرا الملف', 'Could not read the file')));
        });
      };
      box.querySelector('#aosAnim').onchange = function (e) {
        S('x:anim', e.target.checked);
        document.body.classList.toggle('animon', e.target.checked);
      };
      return inst;
    };
  }
  hookSettings();

  /* ---------- 9) أوامر جديدة ---------- */
  /* يلاقي برنامج على الجهاز بالاسم ويفتحه */
  async function launchByName(name) {
    if (!API || !API.installed) return null;
    var q = String(name || '').trim().toLowerCase();
    if (q.length < 2) return null;
    var list = [];
    try { list = await API.installed(); } catch (e) { return null; }
    if (!list || !list.length) return null;
    var hit = list.find(function (a) { return a.name.toLowerCase() === q; })
      || list.find(function (a) { return a.name.toLowerCase().indexOf(q) === 0; })
      || list.find(function (a) { return a.name.toLowerCase().indexOf(q) >= 0; })
      || list.find(function (a) { return q.indexOf(a.name.toLowerCase()) >= 0 && a.name.length > 3; });
    if (!hit) return null;
    var ok = await API.launch(hit.path);
    if (ok) { say('<b>' + T('بفتح', 'Opening') + '</b> ' + esc(hit.name), 5000); return true; }
    say('<b>' + T('لقيت', 'Found') + ' ' + esc(hit.name) + '</b><br>' + T('بس ويندوز رفض يفتحه.', 'but it would not open.'), 7000);
    return false;
  }

  var origRun = window.aosRun;
  window.aosRun = async function (t) {
    var s = String(t || '').trim();
    var m;
    if (/^(?:انط|نط|اقفز|اقفزلي|نطة)$/.test(s)) { kimboJump(); return; }
    kimboWork(1400);
    var nm = s.match(/^(?:افتح|شغل|شغّل|روح|هات)(?:\s+لي)?\s+(.+)$/);
    var target = nm ? nm[1] : (/^[\w\u0600-\u06FF .+-]{3,40}$/.test(s) && s.split(/\s+/).length <= 2 ? s : null);
    if (target) {
      var r = await launchByName(target);
      if (r === true || r === false) return;
      if (nm) {
        say('<b>' + T('مالقيتش برنامج', 'No app named') + ' ' + esc(target) + '</b><br>' + T('بص في «برامج الجهاز» وشوف الأسماء، أو ضيفه بنفسك.', 'Check Programs, or add it yourself.'), 9000);
        return;
      }
    }
    if ((m = s.match(/^(?:افتكر|خلي بالك|سجّل|سجل)\s*(?:إني|اني|أني|إن|ان|أن|:)?\s*(.+)$/))) { remember(m[1]); return; }
    if (/^(?:هتفتكر إيه|فاكر إيه|إيه اللي فاكره|قولي هتفتكر)/.test(s)) {
      var mm = mem();
      say('<b>' + T('فاكر:', 'Remembered:') + '</b><br>' + (mm.length ? mm.map(function (x) { return '• ' + esc(x.t); }).join('<br>') : T('مفيش حاجة لسه', 'Nothing yet')), 9000);
      return;
    }
    if ((m = s.match(/^(?:نبهني|منبه|فكرني)\s*(?:الساعة|ساعة)?\s*(\d{1,2})[:.](\d{2})\s*(.*)$/))) {
      var a = alarms();
      a.push({ t: String(m[1]).padStart(2, '0') + ':' + m[2], l: (m[3] || '').trim(), d: true, last: '' });
      alarmsSave(a);
      say('<b>' + T('المنبه اتظبط', 'Alarm set') + '</b> ' + String(m[1]).padStart(2, '0') + ':' + m[2], 6000);
      return;
    }
    if (origRun) return origRun(t);
  };


  /* ---------- 9.5) برامج الجهاز جوه الـ dock ---------- */
  function fillDock() {
    var dk = document.querySelector('#dock');
    if (!dk) return;
    if (!API || !API.installed) return;
    if (dk.querySelector('.aosd')) return;
    API.installed().then(function (list) {
      if (!list || !list.length) return;
      var sep = document.createElement('div');
      sep.className = 'aossep';
      dk.appendChild(sep);
      list.slice(0, 90).forEach(function (a) {
        var b = document.createElement('button');
        b.className = 'dk aosd';
        b.dataset.l = a.name;
        b.setAttribute('aria-label', a.name);
        b.style.cssText = '--c:#fff;background:#fff;border:2px solid #0d0d10';
        b.innerHTML = a.icon
          ? '<img src="' + a.icon + '" width="28" height="28" alt="" style="image-rendering:auto">'
          : '<span style="font:700 15px Cairo,Tahoma,sans-serif;color:#0d0d10">' + esc(a.name.trim().slice(0, 1).toUpperCase()) + '</span>';
        b.onclick = function (e) { e.stopPropagation(); API.launch(a.path).then(function (ok) { if (!ok) say(T('مقدرتش أفتح ', 'Could not open ') + esc(a.name)); }); };
        dk.appendChild(b);
      });
      dk.scrollTop = 0;
    }).catch(function () {});
  }
  setTimeout(fillDock, 1500);
  setTimeout(fillDock, 6000);

  /* ---------- 9.7) الشخصية: تنط وتنفذ ---------- */
  function kimboJump() {
    var k = document.querySelector('#kimbo');
    if (!k) return;
    k.classList.remove('jump');
    void k.offsetWidth;
    k.classList.add('jump');
    setTimeout(function () { k.classList.remove('jump'); }, 700);
    try { window.KIMBO && KIMBO.say(T('هوب!', 'Boing!'), 1400); } catch (e) {}
  }
  function kimboWork(ms) {
    var k = document.querySelector('#kimbo');
    if (!k) return;
    k.classList.add('work');
    setTimeout(function () { k.classList.remove('work'); }, ms || 1500);
  }

  /* ---------- 10) تطبيق التحكم (زي Skydive) ---------- */
  APPS.control = {
    title: T('تحكم', 'Control'), tag: '', w: 560, h: 620,
    build: function (r) {
      r.innerHTML = '<div class="x" style="padding:14px;direction:rtl;font-family:Cairo,Tahoma,sans-serif">' +
        '<p style="margin:0 0 10px;font-size:13px;color:#555">' + T('اكتب أو قول اللي عايزه يعمله على الجهاز. هو بيشوف الشاشة، ويقترح خطوة، ومش بينفذها غير لما توافق.', 'Type or say it. It sees the screen, proposes one step, and asks before acting.') + '</p>' +
        '<div style="display:flex;gap:6px;margin-bottom:10px"><input id="ci" placeholder="' + T('مثال: افتح skydive', 'e.g. open skydive') + '" style="flex:1;min-width:0;font:inherit;padding:9px;border:2px solid #0d0d10">' +
        '<button id="cm" style="font:inherit;padding:9px 12px;border:2px solid #0d0d10;background:#ffd426;font-weight:700">🎙</button>' +
        '<button id="cs" style="font:inherit;padding:9px 14px;border:2px solid #0d0d10;background:#69e08c;font-weight:700">' + T('شوف', 'Look') + '</button></div>' +
        '<div id="cshot"></div><div id="cout" style="margin-top:10px;font-size:13px;line-height:1.7"></div>' +
        '<div id="cact" style="margin-top:10px"></div></div>';
      var q = function (s) { return r.querySelector(s); };
      var lastShot = null;
      function log(t) { q('#cout').innerHTML += '<div>• ' + t + '</div>'; }
      async function look() {
        if (!API) { log(T('محتاج نسخة الديسكتوب', 'Desktop only')); return null; }
        if (!G('x:okshot', false)) {
          q('#cshot').innerHTML = '<div style="border:2px solid #0d0d10;background:#fff4dc;padding:10px;margin-bottom:8px;font-size:13px;line-height:1.7">' +
            '<b>قبل ما نبدأ:</b> لما تدوس «شوف»، صورة شاشتك بتتبعت لـ Google (Gemini) عشان يفهم الأمر ويقترح الخطوة. متصوّرش حاجة فيها باسوردات أو كلام خاص.<br>' +
            '<button id="cok" style="margin-top:8px;font:inherit;padding:8px 14px;border:2px solid #0d0d10;background:#69e08c;font-weight:700">موافق، كمّل</button></div>';
          q('#cok').onclick = function () { S('x:okshot', true); q('#cshot').innerHTML = ''; look(); };
          return null;
        }
        var s = await API.shot();
        if (!s || !s.ok) { log(T('مقدرتش أصوّر الشاشة: ', 'Capture failed: ') + esc((s && s.error) || '')); return null; }
        lastShot = s;
        q('#cshot').innerHTML = '<img src="data:image/jpeg;base64,' + s.img + '" style="width:100%;border:2px solid #0d0d10">';
        return s;
      }
      async function step() {
        var txt = q('#ci').value.trim();
        if (!txt) return;
        q('#cact').innerHTML = '';
        var s = await look();
        var p = await API.plan(txt, s ? s.img : null);
        if (!p || !p.ok) { log('<b style="color:#b3261e">' + esc((p && p.error) || T('مقدرتش أفهم', 'no plan')) + '</b>'); return; }
        var a = p.action || {};
        if (a.action === 'done') { log('<b>' + T('خلص', 'Done') + ':</b> ' + esc(a.text || '')); return; }
        if (a.action === 'none') { log('<b>' + T('مش عارف', 'Cannot') + ':</b> ' + esc(a.why || '')); return; }
        if (a.action === 'open') {
          var ok = await launchByName(a.name);
          log(ok ? T('فتحت ', 'Opened ') + esc(a.name) : T('مالقيتش برنامج اسمه ', 'No app named ') + esc(a.name));
          return;
        }
        var label = a.action === 'click' ? T('يدوس على ', 'Click ') + Math.round(a.x) + ',' + Math.round(a.y)
          : a.action === 'type' ? T('يكتب: ', 'Type: ') + esc(String(a.text || '').slice(0, 60))
          : T('يدوس ', 'Press ') + esc(String(a.key || ''));
        q('#cact').innerHTML = '<div style="border:2px solid #0d0d10;background:#fff4dc;padding:10px"><b>' + T('هيعمل:', 'Will do:') + '</b> ' + label + '<br><button id="cy" style="margin-top:8px;font:inherit;padding:8px 14px;border:2px solid #0d0d10;background:#69e08c;font-weight:700">' + T('نفّذ', 'Run') + '</button></div>';
        q('#cy').onclick = async function () {
          var res = await API.act(a);
          log(res && res.ok ? T('اتنفذ ✅', 'Done ✅') : '<b style="color:#b3261e">' + esc((res && res.error) || '') + '</b>');
          q('#cact').innerHTML = '';
          if (res && res.ok) setTimeout(look, 800);
        };
      }
      q('#cs').onclick = step;
      q('#ci').onkeydown = function (e) { if (e.key === 'Enter') step(); e.stopPropagation(); };
      q('#cm').onclick = function () {
        var origRun2 = window.aosRun;
        window.aosRun = function (t) { q('#ci').value = t; window.aosRun = origRun2; };
        toggleRec();
        setTimeout(function () { window.aosRun = origRun2; }, 20000);
      };
      return { show: function () { if (!lastShot) look(); } };
    }
  };
  try { ICONS.control = '<path d="M4 6h22v12H4zM9 21h12" stroke="currentColor" stroke-width="2.4" fill="none"/><circle cx="15" cy="12" r="2.4" fill="currentColor"/>'; ORDER.push(['control', APPS.control.title, '#ffc4e1']); buildDock(); dockSync(); } catch (e) {}

  window.AOS_FEATURES = { remember: remember, memory: mem, alarms: alarms, ring: ring, startRec: startRec, launchByName: launchByName };
})();
