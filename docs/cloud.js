/* ===== ABDULLAH OS — السحابة: تسجيل دخول بمجيك لينك + مزامنة (اختيارية) =====
   كل حاجة بتشتغل من غير حساب ومن غير نت. لو في حساب ونت: المزامنة بتحصل لوحدها.
   بيتزامن بس: التذكيرات (x:rem)، التاسكات (x:dev0..2)، الأيقونات المثبتة (x:pin)، اللغة (x:lang).
   مفيش صور ولا مفاتيح ولا أي حاجة سرية بتطلع من الجهاز. */
(function () {
  'use strict';
  var C = window.AOS_CONFIG || {};
  var BASE = String(C.SUPABASE_URL || '').replace(/\/+$/, '');
  var KEY = String(C.SUPABASE_ANON_KEY || '');
  var CONFIGURED = /^https:\/\/[a-z0-9-]+\.supabase\.(co|in)$/i.test(BASE) && KEY.length > 30;

  var SYNC_KEYS = ['x:rem', 'x:dev0', 'x:dev1', 'x:dev2', 'x:pin', 'x:lang'];
  var LS = function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  var LSset = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var K_SES = 'aos:cloud:session', K_TS = 'aos:cloud:ts', K_SH = 'aos:cloud:shadow', K_DIRTY = 'aos:cloud:dirty';

  var ses = LS(K_SES, null), stamp = LS(K_TS, {}), shadow = LS(K_SH, {}), dirty = LS(K_DIRTY, []);
  var busy = false, netNote = '';

  function lang() { try { return JSON.parse(localStorage.getItem('aos:x:lang') || '"ar"'); } catch (e) { return 'ar'; } }
  function T(ar, en) { return lang() === 'en' ? en : ar; }
  function toastIt(html, ms) { try { if (typeof window.toast === 'function') window.toast(html, ms); } catch (e) {} }
  function emit() { try { window.dispatchEvent(new Event('aos:data')); } catch (e) {} }

  /* ---------- حالة الجلسة ---------- */
  function saveSes(s) { ses = s; if (s) LSset(K_SES, s); else { try { localStorage.removeItem(K_SES); } catch (e) {} } paintUI(); }
  function saveLocal() { LSset(K_TS, stamp); LSset(K_SH, shadow); LSset(K_DIRTY, Array.from(dirty)); }
  function userId() {
    if (!ses || !ses.access_token) return null;
    try {
      var p = ses.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      var o = JSON.parse(decodeURIComponent(escape(atob(p + '==='.slice((p.length + 3) % 4)))));
      return o.sub || null;
    } catch (e) { return ses.user_id || null; }
  }

  /* ---------- نداءات HTTP ---------- */
  function http(path, opt) {
    opt = opt || {};
    var h = { apikey: KEY, 'content-type': 'application/json' };
    var extra = opt.headers || {};
    for (var k in extra) h[k] = extra[k];
    return fetch(BASE + path, {
      method: opt.method || 'GET', headers: h, body: opt.body
    }).then(function (r) {
      return r.text().then(function (t) {
        var d = null;
        try { d = t ? JSON.parse(t) : null; } catch (e) { d = t; }
        if (!r.ok) {
          var m = (d && (d.msg || d.message || d.error_description || d.error)) || ('HTTP ' + r.status);
          var err = new Error(String(m)); err.status = r.status; throw err;
        }
        return d;
      });
    });
  }

  /* ---------- الدخول بمجيك لينك ---------- */
  function redirectTo() {
    if (window.aos && typeof window.aos.onDeepLink === 'function') return 'abdullahos://auth/callback';
    // نفس المجلد اللي الصفحة فيه (يشتغل على فيرسل "/" وعلى GitHub Pages "/abdullah-os-releases/")
    return location.origin + location.pathname.replace(/[^/]*$/, '');
  }

  function sendLink(email) {
    if (!CONFIGURED) return Promise.reject(new Error(T('السحابة مش متظبطة على النسخة دي.', 'Cloud is not configured in this build.')));
    var body = { email: email, create_user: true, gotrue_meta_security: {} };
    return http('/auth/v1/otp?redirect_to=' + encodeURIComponent(redirectTo()), { method: 'POST', body: JSON.stringify(body) })
      .then(function () { return true; });
  }

  function adopt(p) {
    var at = p.access_token || (p.get && p.get('access_token'));
    var rt = p.refresh_token || (p.get && p.get('refresh_token'));
    if (!at || !rt) return false;
    var exp = parseInt(p.expires_in || (p.get && p.get('expires_in')) || 3600, 10);
    saveSes({ access_token: at, refresh_token: rt, expires_at: Date.now() + exp * 1000, email: (p.email || null), user_id: null });
    return true;
  }

  function fromUrl(u) {
    var s = String(u || '');
    var i = s.indexOf('#');
    var q = i >= 0 ? s.slice(i + 1) : (s.indexOf('?') >= 0 ? s.slice(s.indexOf('?') + 1) : '');
    if (!q) return false;
    var o = {};
    q.split('&').forEach(function (kv) { var a = kv.split('='); if (a[0]) o[decodeURIComponent(a[0])] = decodeURIComponent(a[1] || ''); });
    if (o.error) { toastIt('<b>' + T('اللينك مش شغال', 'Link failed') + '</b><br>' + (o.error_description || o.error), 9000); return false; }
    if (!adopt(o)) return false;
    if (location.hash) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
    toastIt('<b>' + T('اتسجلت دخول', 'Signed in') + '</b> ' + (ses.email || ''), 6000);
    sync(true);
    return true;
  }

  function refresh() {
    if (!ses || !ses.refresh_token) return Promise.resolve(null);
    return http('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: ses.refresh_token }) })
      .then(function (d) {
        saveSes({ access_token: d.access_token, refresh_token: d.refresh_token || ses.refresh_token, expires_at: Date.now() + (d.expires_in || 3600) * 1000, email: (d.user && d.user.email) || ses.email, user_id: (d.user && d.user.id) || null });
        return ses.access_token;
      });
  }

  function token() {
    if (!ses) return Promise.resolve(null);
    if (ses.access_token && ses.expires_at && ses.expires_at - 60000 > Date.now()) return Promise.resolve(ses.access_token);
    return refresh().catch(function () { return null; });
  }

  function signOut() {
    return token().then(function (tk) {
      if (tk) http('/auth/v1/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + tk } }).catch(function () {});
      saveSes(null); dirty = []; stamp = {}; shadow = {}; saveLocal();
      toastIt('<b>' + T('خروج', 'Signed out') + '</b> ' + T('البيانات اللي على الجهاز فضلت زي ما هي.', 'Local data stays.'), 6000);
      return true;
    });
  }

  /* ---------- المزامنة ---------- */
  function scan() {
    var changed = false;
    SYNC_KEYS.forEach(function (k) {
      var cur = localStorage.getItem('aos:' + k);
      var old = Object.prototype.hasOwnProperty.call(shadow, k) ? shadow[k] : null;
      if (cur === old) return;
      shadow[k] = cur;
      stamp[k] = Date.now();
      if (dirty.indexOf(k) < 0) dirty.push(k);
      changed = true;
    });
    if (changed) saveLocal();
    return changed;
  }

  function push(tk, uid) {
    if (!dirty.length) return Promise.resolve(0);
    var rows = dirty.map(function (k) {
      var raw = localStorage.getItem('aos:' + k);
      var val;
      if (raw == null) val = { __deleted: true };
      else { try { val = JSON.parse(raw); } catch (e) { val = raw; } }
      return { user_id: uid, key: k, value: val, updated_at: new Date(stamp[k] || Date.now()).toISOString() };
    });
    return http('/rest/v1/user_data?on_conflict=user_id,key', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + tk, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(rows)
    }).then(function () {
      rows.forEach(function (r) {
        dirty = dirty.filter(function (k) { return k !== r.key; });
        shadow[r.key] = localStorage.getItem('aos:' + r.key);
      });
      saveLocal();
      return rows.length;
    });
  }

  function pull(tk) {
    return http('/rest/v1/user_data?select=key,value,updated_at', { headers: { Authorization: 'Bearer ' + tk } })
      .then(function (rows) {
        if (!Array.isArray(rows)) return 0;
        var n = 0, langChanged = false;
        rows.forEach(function (r) {
          if (!r || SYNC_KEYS.indexOf(r.key) < 0) return;
          var rt = Date.parse(r.updated_at) || 0;
          var lt = stamp[r.key] || 0;
          if (rt <= lt) return;
          if (r.value && r.value.__deleted) {
            try { localStorage.removeItem('aos:' + r.key); } catch (e) {}
          } else {
            try { localStorage.setItem('aos:' + r.key, JSON.stringify(r.value)); } catch (e) {}
            if (r.key === 'x:lang') langChanged = true;
          }
          stamp[r.key] = rt;
          shadow[r.key] = localStorage.getItem('aos:' + r.key);
          dirty = dirty.filter(function (k) { return k !== r.key; });
          n++;
        });
        if (n) {
          saveLocal(); emit();
          toastIt('<b>' + T('مزامنة', 'Synced') + '</b> ' + T('وصل ' + n + ' تغيير من جهاز تاني.', n + ' change(s) from another device.'), 7000);
          if (langChanged) toastIt('<b>' + T('اللغة اتغيرت من جهاز تاني', 'Language changed on another device') + '</b><br>' + T('اقفل التطبيق وافتحه تاني عشان تتفعّل.', 'Reopen the app to apply.'), 9000);
        }
        return n;
      });
  }

  function sync(force) {
    if (!CONFIGURED || !ses || !navigator.onLine || busy) { paintUI(); return Promise.resolve(0); }
    busy = true; paintUI();
    return token().then(function (tk) {
      var uid = userId();
      if (!tk || !uid) throw new Error('no session');
      scan();
      /* الأول نسحب: التغييرات الأحدث من الأجهزة التانية تتحط محليًا، وبعدين نرفع الباقي.
         كده اللي أحدث فعلًا (updated_at) هو اللي بيفوز، مش اللي اتبعت آخر. */
      return pull(tk).then(function (n) { return push(tk, uid).then(function () { return n; }); });
    }).then(function (n) {
      netNote = ''; saveLocal(); return n;
    }).catch(function (e) {
      netNote = String(e && e.message || e);
      return 0;
    }).then(function (n) { busy = false; paintUI(); return n; });
  }

  /* ---------- شاشة الحساب في الإعدادات ---------- */
  function paintUI() {
    var host = document.querySelector('[data-aos-acc]');
    if (!host) return;
    var on = !!ses, email = (ses && ses.email) || '';
    var state = !CONFIGURED ? T('مش متظبطة في النسخة دي', 'Not configured')
      : !navigator.onLine ? T('مفيش نت — شغال من الجهاز', 'Offline — local only')
      : busy ? T('بيزامن...', 'Syncing...')
      : on ? T('متصل', 'Connected') : T('مش مسجل', 'Not signed in');
    host.innerHTML =
      '<h3>' + T('الحساب والمزامنة', 'Account & sync') + '</h3>' +
      '<p style="margin:4px 0"><b>' + state + '</b>' + (email ? ' &middot; ' + email : '') +
      (netNote ? '<br><small style="color:#b3261e">' + String(netNote).replace(/[<>&]/g, '') + '</small>' : '') + '</p>' +
      (CONFIGURED
        ? (on
          ? '<div class="row"><button id="aos-sync">' + T('زامن دلوقتي', 'Sync now') + '</button><button id="aos-out">' + T('خروج', 'Sign out') + '</button></div>'
          : '<form id="aos-in"><input id="aos-mail" type="email" placeholder="you@example.com" style="flex:1;min-width:0"><button>' + T('ابعتلي لينك الدخول', 'Send sign-in link') + '</button></form>' +
            '<p style="font:12px/1.6 Cairo,Tahoma,sans-serif;color:#666">' + T('مفيش باسورد خالص: بنبعتلك لينك على الإيميل، تدوس عليه وخلاص. الدخول اختياري — التطبيق شغال من غيره.', 'No password: we email you a link. Signing in is optional.') + '</p>')
        : '<p style="font:12px/1.6 Cairo,Tahoma,sans-serif;color:#666">' + T('عشان المزامنة تشتغل، لازم SUPABASE_URL و SUPABASE_ANON_KEY يكونوا في ملف config.js.', 'Put SUPABASE_URL and SUPABASE_ANON_KEY in config.js to enable sync.') + '</p>');
    var b1 = host.querySelector('#aos-sync'), b2 = host.querySelector('#aos-out'), f = host.querySelector('#aos-in');
    if (b1) b1.onclick = function () { sync(true); };
    if (b2) b2.onclick = function () { signOut(); };
    if (f) f.onsubmit = function (ev) {
      ev.preventDefault();
      var m = (host.querySelector('#aos-mail').value || '').trim();
      if (!m) return;
      sendLink(m).then(function () {
        toastIt('<b>' + T('بعتنا اللينك', 'Link sent') + '</b><br>' + T('افتح إيميلك ودوس على اللينك.', 'Open your email and click the link.'), 9000);
      }).catch(function (e) {
        toastIt('<b>' + T('مقدرتش أبعت', 'Could not send') + '</b><br>' + String(e.message || e), 9000);
      });
    };
  }

  /* ---------- ربط الشاشة بالإعدادات ---------- */
  function hookSettings() {
    var A;
    try { A = APPS; } catch (e) { return; }
    if (!A || !A.settings || !A.settings.build) return;
    var orig = A.settings.build;
    APPS.settings.build = function (r, w) {
      var inst = orig.call(this, r, w);
      var host = r.querySelector('.x') || r;
      var box = document.createElement('div');
      box.setAttribute('data-aos-acc', '1');
      host.appendChild(box);
      paintUI();
      return inst;
    };
  }

  /* ---------- التشغيل ---------- */
  if (window.aos && typeof window.aos.onDeepLink === 'function') {
    window.aos.onDeepLink(function (u) { fromUrl(u); });
  }
  if (location.hash && /access_token=|error=/.test(location.hash)) fromUrl(location.href);
  hookSettings();
  scan();
  setInterval(function () { scan(); }, 4000);
  setInterval(function () { sync(false); }, 45000);
  window.addEventListener('online', function () { sync(true); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) sync(false); });
  setTimeout(function () { sync(false); }, 3000);

  window.AOS_CLOUD = {
    configured: CONFIGURED, sendLink: sendLink, signOut: signOut, sync: sync,
    signedIn: function () { return !!ses; }, email: function () { return ses && ses.email; },
    keys: SYNC_KEYS.slice(), adopt: adopt, fromUrl: fromUrl, _scan: scan
  };
})();
