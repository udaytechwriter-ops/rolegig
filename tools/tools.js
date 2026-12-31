/* RoleGig tools: helpers for each tool, favourites and recent tools (kept in this browser only). */
var T = (function () {
  var K = 'rg-tools', S;
  try { S = JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { S = {}; }
  S.fav = S.fav || []; S.recent = S.recent || [];
  var save = function () { try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {} };
  var T = {
    $: function (s) { return document.querySelector(s); },
    esc: function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); },
    num: function (n, d) { return Number(n).toLocaleString(undefined, {maximumFractionDigits: d == null ? 0 : d}); },
    size: function (b) { return b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(2) + ' MB'; },
    say: function (sel, h, raw) { var el = T.$(sel); el.innerHTML = raw ? h : '<p>' + h + '</p>'; el.hidden = false; },
    on: function (ev, fn, sels) {
      (sels ? sels.map(T.$) : document.querySelectorAll('.tbox input,.tbox select,.tbox textarea')).forEach(function (el) {
        var ran;
        ev.split(' ').forEach(function (n) {
          el.addEventListener(n, function (e) {
            // typing has already run it: running again on leaving the box would redraw the result under a click on it
            var now = el.value + el.checked, again = n === 'change' && ran === now;
            ran = n === 'input' ? now : null;
            if (!again) fn(e);
          });
        });
      });
    },
    copy: function (text, btn) {
      var done = function () { if (btn) { var o = btn.textContent; btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = o; }, 1500); } };
      var old = function () {
        var a = document.createElement('textarea'); a.value = text; document.body.appendChild(a); a.select();
        var ok = document.execCommand('copy'); a.remove(); if (ok) done();
      };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, old); else old();
    },
    // a message when the files are together too big to open in a tab, else ''
    over: function (files) {
      var n = [].reduce.call(files, function (a, f) { return a + f.size; }, 0);
      return n > 209715200 ? 'That is ' + T.size(n) + '. This tool opens up to 200 MB at a time.' : '';
    },
    // a file list with up, down and Remove buttons; it reorders `files` in place and returns its draw function
    list: function (sel, files, after) {
      var ul = T.$(sel), b = function (i, d, label, off) {
        return '<button class="btn2" data-m="' + i + ',' + d + '" aria-label="' + label + '"' + (off ? ' disabled' : '') + '>';
      };
      var draw = function () {
        ul.innerHTML = files.map(function (f, i) {
          var n = T.esc(f.name);
          return '<li><span>' + n + ' <small>' + T.size(f.size) + '</small></span><span>' + b(i, -1, 'Move ' + n + ' up', !i) + '↑</button>' +
            b(i, 1, 'Move ' + n + ' down', i === files.length - 1) + '↓</button>' + b(i, 0, 'Remove ' + n) + 'Remove</button></span></li>';
        }).join('');
        after();
      };
      ul.onclick = function (e) {
        var m = e.target.getAttribute('data-m'); if (!m) return;
        var i = +m.split(',')[0], d = +m.split(',')[1];
        if (d === 0) files.splice(i, 1); else { var t = files[i]; files[i] = files[i + d]; files[i + d] = t; }
        draw();
      };
      return draw;
    }
  };
  // a tool page: remember the visit, and the save button
  var me = document.body.getAttribute('data-tool');
  if (me) {
    S.recent = [me].concat(S.recent.filter(function (x) { return x !== me; })).slice(0, 8); save();
    var b = document.getElementById('fav');
    if (b) {
      var show = function () { var on = S.fav.indexOf(me) > -1; b.textContent = on ? 'Saved to your tools' : 'Save to your tools'; b.setAttribute('aria-pressed', on); };
      b.onclick = function () { var i = S.fav.indexOf(me); if (i > -1) S.fav.splice(i, 1); else S.fav.unshift(me); save(); show(); };
      show(); b.hidden = false;
    }
  }
  // the hub: search, categories, saved and recent
  var list = document.getElementById('tl');
  if (list) {
    var items = [].slice.call(list.querySelectorAll('li')), q = document.getElementById('tq'), cat = 'all';
    var by = {}; items.forEach(function (li) { by[li.getAttribute('data-slug')] = li; });
    var mini = function (id, slugs) {
      var box = document.getElementById(id), ul = box.querySelector('ul');
      slugs = slugs.filter(function (s) { return by[s]; });
      ul.innerHTML = slugs.map(function (s) { var a = by[s].querySelector('a'); return '<li><a href="' + a.getAttribute('href') + '">' + a.textContent + '</a></li>'; }).join('');
      box.hidden = !slugs.length;
    };
    mini('tfav', S.fav); mini('trec', S.recent);
    var run = function () {
      var v = q.value.trim().toLowerCase(), n = 0;
      items.forEach(function (li) {
        var ok = (cat === 'all' || li.getAttribute('data-cat') === cat) && (!v || li.textContent.toLowerCase().indexOf(v) > -1);
        li.hidden = !ok; if (ok) n++;
      });
      [].forEach.call(list.querySelectorAll('section'), function (s) { s.hidden = !s.querySelector('li:not([hidden])'); });
      document.getElementById('tn').textContent = n ? n + (n === 1 ? ' tool' : ' tools') : 'No tool matches. Try another word.';
    };
    q.addEventListener('input', run);
    [].forEach.call(document.querySelectorAll('.tcats button'), function (b) {
      b.onclick = function () {
        cat = b.getAttribute('data-cat');
        [].forEach.call(document.querySelectorAll('.tcats button'), function (x) { x.setAttribute('aria-pressed', x === b); });
        run();
      };
    });
    if (location.hash.length > 1) { var h = document.querySelector('.tcats [data-cat="' + location.hash.slice(1) + '"]'); if (h) h.click(); }
  }

  // --- passing a file from the hub's drop box to a tool, through this browser's own storage (IndexedDB) ---
  var idb = function (mode, fn) {
    return new Promise(function (ok, no) {
      var r = indexedDB.open('rg-tools', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('h'); };
      r.onerror = function () { no(r.error); };
      r.onsuccess = function () {
        var tx = r.result.transaction('h', mode), st = tx.objectStore('h'), out;
        try { out = fn(st); } catch (e) { r.result.close(); no(e); return; }  // a put some browsers refuse at once
        tx.oncomplete = function () { r.result.close(); ok(out && out.result); };
        tx.onerror = function () { no(tx.error); };
      };
    });
  };
  // what a file is, from its first bytes first, then its type and name
  T.kind = function (f) {
    return f.slice(0, 12).arrayBuffer().then(function (buf) {
      var b = new Uint8Array(buf), s = String.fromCharCode.apply(null, b), ext = (f.name.split('.').pop() || '').toLowerCase();
      if (s.indexOf('%PDF') === 0) return 'pdf';
      if ((b[0] === 0x89 && s.slice(1, 4) === 'PNG') || (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) ||
          s.indexOf('GIF8') === 0 || (s.indexOf('RIFF') === 0 && s.slice(8, 12) === 'WEBP') || s.indexOf('BM') === 0 && ext === 'bmp') return 'image';
      if (s.indexOf('PK') === 0) return 'office';
      if (/^(csv|tsv)$/.test(ext) || /csv/.test(f.type)) return 'csv';
      if (ext === 'json' || /json/.test(f.type)) return 'json';
      if (/^image\//.test(f.type)) return 'image';
      if (/^(txt|md|markdown|log|html?|xml|yml|yaml)$/.test(ext) || /^text\//.test(f.type)) return 'text';
      return 'other';
    });
  };
  var drop = document.getElementById('tdrop');
  if (drop) {
    // a file handed over earlier but never opened (the tool page did not load) should not stay in storage
    idb('readwrite', function (st) { st.delete('handoff'); }).catch(function () {});
    var data =JSON.parse(document.getElementById('tdata').textContent), sug = document.getElementById('tsug');
    var NAMES = {pdf: 'a PDF', image: 'an image', csv: 'a CSV file', json: 'a JSON file', text: 'a text file',
                 office: 'an Office file (Word, Excel or PowerPoint)', other: 'a file type these tools do not open yet'};
    var take = function (files) {
      files = [].slice.call(files); if (!files.length) return;
      T.kind(files[0]).then(function (k) {
        var fit = data.filter(function (t) { return t.accepts.indexOf(k) > -1; });
        var what = files.length > 1 ? files.length + ' files; the first is ' + NAMES[k] : NAMES[k];
        sug.innerHTML = '<p><b>' + T.esc(files[0].name) + '</b> is ' + T.esc(what) + '.</p>' + (fit.length
          ? '<p>Open it in:</p><ul>' + fit.map(function (t) { return '<li><button class="btn2" data-slug="' + t.slug + '">' + T.esc(t.name) + '</button></li>'; }).join('') + '</ul>'
          : '<p>No tool here opens it yet. You can still search the list below.</p>');
        sug.hidden = false;
        [].forEach.call(sug.querySelectorAll('button'), function (b) {
          b.onclick = function () {
            var save = function (v) { return idb('readwrite', function (st) { st.put({at: Date.now(), files: v}, 'handoff'); }); };
            // the files themselves, so big ones are not loaded into memory; Safari refuses Files, so it gets the bytes
            save(files).catch(function () {
              return Promise.all(files.map(function (f) { return f.arrayBuffer().then(function (d) { return {name: f.name, type: f.type, data: d}; }); })).then(save);
            }).then(function () { location.href = b.getAttribute('data-slug') + '/?from=drop'; })
              .catch(function () { sug.insertAdjacentHTML('beforeend', '<p>This browser blocked its storage, so open the tool and choose the file there.</p>'); });
          };
        });
      });
    };
    var pick = document.getElementById('tpick');
    pick.onchange = function () { take(pick.files); };
    ['dragenter', 'dragover'].forEach(function (n) { drop.addEventListener(n, function (ev) { ev.preventDefault(); drop.classList.add('on'); }); });
    ['dragleave', 'drop'].forEach(function (n) { drop.addEventListener(n, function () { drop.classList.remove('on'); }); });
    drop.addEventListener('drop', function (ev) { ev.preventDefault(); take(ev.dataTransfer.files); });
  }
  var fresh = function (v) { return Date.now() - v.at < 60000; };
  if (me && !/[?&]from=drop/.test(location.search)) {
    // a file whose tool page never opened it goes at the next visit to any tool
    idb('readwrite', function (st) { var g = st.get('handoff'); g.onsuccess = function () { if (g.result && !fresh(g.result)) st.delete('handoff'); }; }).catch(function () {});
  }
  if (me && /[?&]from=drop/.test(location.search)) {
    // after the tool's own script has set itself up
    window.addEventListener('load', function () {
      var got;
      idb('readwrite', function (st) { got = st.get('handoff'); st.delete('handoff'); return got; }).then(function (v) {
        history.replaceState(null, '', location.pathname);
        if (!v || !fresh(v)) return;
        var recs = v.files;
        var files = recs.map(function (r) { return r instanceof Blob ? r : new File([r.data], r.name, {type: r.type}); });
        var input = document.querySelector('.tbox input[type=file]'), area = document.querySelector('.tbox textarea');
        var note = function () { var n = document.createElement('p'); n.className = 'tnote'; n.textContent = 'Opened ' + files[0].name + (files.length > 1 ? ' and ' + (files.length - 1) + ' more' : '') + ' from the drop box.'; document.querySelector('.tbox').prepend(n); };
        if (input) {
          var dt = new DataTransfer(); (input.multiple ? files : files.slice(0, 1)).forEach(function (f) { dt.items.add(f); });
          input.files = dt.files; input.dispatchEvent(new Event('change', {bubbles: true})); note();
        } else if (area) {
          files[0].text().then(function (t) { area.value = t; area.dispatchEvent(new Event('input', {bubbles: true})); note(); });
        }
      }).catch(function () {});
    });
  }
  return T;
})();
