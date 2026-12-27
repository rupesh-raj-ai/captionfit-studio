/* CaptionFit studio */
(function () {
  var FIELDS = {
    'caption-app': { label: 'Caption in the app', limit: 4000, preview: true },
    'caption-api': { label: 'Caption scheduled', limit: 2200, preview: true },
    'bio':         { label: 'Bio', limit: 80, preview: true },
    'name':        { label: 'Profile name', limit: 30, preview: false },
    'username':    { label: 'Username', limit: 24, preview: false },
    'comment':     { label: 'Comment', limit: 150, preview: true },
    'photo-title': { label: 'Photo post title', limit: 90, preview: false },
    'alt':         { label: 'Photo alt text', limit: 300, preview: false }
  };
  var CUT = 100;
  var el = {};
  ['tabs','input','meter','fill','countnum','countlimit','remaining','statwords','statspeak','stattags',
   'taglist','preview','previewcap','previewfield','copybtn','clearbtn','trimbtn','live','fieldnote',
   'fitring','fittxt','tpl','packs','toast','sharebtn','downloadbtn','savestate'].forEach(function (k) {
    el[k] = document.getElementById(k);
  });
  if (!el.input) return;

  var state = { field: document.body.getAttribute('data-field') || 'caption-app' };
  if (!FIELDS[state.field]) state.field = 'caption-app';
  var STORE = 'captionfit:text';

  function len(s) { return s.length; }
  function tagsOf(s) { var out = [], m, re = /#[^\s#]+/gu; while ((m = re.exec(s)) !== null) out.push(m[0]); return out; }
  function wordsOf(s) { var t = s.trim(); return t ? t.split(/\s+/).length : 0; }
  function esc(s) { return s.replace(/[<>&]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]; }); }
  function hl(s) { return esc(s).replace(/#[^\s#]+/gu, function (m) { return '<span class="tag">' + m + '</span>'; }); }

  function fitScore(v, f) {
    var n = len(v), tags = tagsOf(v), w = wordsOf(v);
    var s = 100, why = [];
    if (!v.trim()) return { score: 0, why: 'Start typing and this fills in.' };
    if (n > f.limit) { s = 6; why.push('over the limit'); }
    var head = v.slice(0, CUT);
    if (n < 40) { s -= 28; why.push('very short, the feed has nothing to read'); }
    if (head.indexOf('#') > -1) { s -= 14; why.push('a hashtag is eating the visible line'); }
    if (tags.length === 0) { s -= 8; why.push('no hashtags'); }
    if (tags.length > 5) { s -= Math.min(24, (tags.length - 5) * 8); why.push('more than five hashtags'); }
    var uniq = {}; tags.forEach(function (t) { uniq[t.toLowerCase()] = 1; });
    if (Object.keys(uniq).length < tags.length) { s -= 6; why.push('repeated hashtag'); }
    if (w > 0 && w < 4) { s -= 10; why.push('under four words'); }
    if (n > 600) { s -= 4; why.push('long tail most viewers never open'); }
    s = Math.max(4, Math.min(99, Math.round(s)));
    return { score: s, why: why.length ? 'Watch out: ' + why.slice(0, 2).join(', ') + '.' : 'Reads well in the feed.' };
  }

  function render() {
    var f = FIELDS[state.field], v = el.input.value, n = len(v), left = f.limit - n;
    if (el.countnum) el.countnum.textContent = n.toLocaleString();
    if (el.countlimit) el.countlimit.textContent = '/' + f.limit.toLocaleString();
    if (el.meter) {
      el.meter.classList.toggle('over', n > f.limit);
      el.meter.classList.toggle('warn', n <= f.limit && n > f.limit * 0.9);
    }
    if (el.fill) el.fill.style.width = Math.min(100, (n / f.limit) * 100) + '%';
    if (el.remaining) el.remaining.textContent = n > f.limit ? (n - f.limit).toLocaleString() + ' over' : left.toLocaleString() + ' left';

    var w = wordsOf(v);
    if (el.statwords) el.statwords.textContent = w.toLocaleString();
    if (el.statspeak) el.statspeak.textContent = w ? Math.max(1, Math.round(w / 2.5)) + 's' : '0s';
    var tags = tagsOf(v);
    if (el.stattags) el.stattags.textContent = tags.length.toLocaleString();

    if (el.taglist) {
      var seen = {}, dup = {};
      tags.forEach(function (t) { var k = t.toLowerCase(); if (seen[k]) dup[k] = 1; else seen[k] = 1; });
      el.taglist.innerHTML = tags.length
        ? tags.map(function (t) { return '<span' + (dup[t.toLowerCase()] ? ' class="dupe"' : '') + '>' + esc(t) + '</span>'; }).join('')
        : '<span class="sr">No hashtags yet</span>';
    }

    if (el.preview && f.preview) {
      el.preview.style.display = '';
      if (el.previewfield) el.previewfield.textContent = f.label;
      var cut = v.length > CUT;
      el.previewcap.innerHTML = hl(cut ? v.slice(0, CUT) : v) +
        (cut ? '<span class="more">…more</span> <span class="cut">' + hl(v.slice(CUT)) + '</span>' : '');
    } else if (el.preview) {
      el.preview.style.display = 'none';
    }

    var fit = fitScore(v, f);
    if (el.fitring) {
      var hue = fit.score >= 75 ? '#d6ff4b' : fit.score >= 45 ? '#ffb020' : '#ff5470';
      el.fitring.style.background = 'conic-gradient(' + hue + ' ' + (fit.score * 3.6) + 'deg, #262634 0deg)';
      el.fitring.innerHTML = '<span style="background:#191924;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:13px;font-weight:700">' + fit.score + '</span>';
    }
    if (el.fittxt) el.fittxt.innerHTML = '<b>Fit score</b>' + esc(fit.why);

    try { localStorage.setItem(STORE, v); } catch (e) {}
    if (el.savestate) el.savestate.textContent = v ? 'saved on this device' : '';
  }

  var NOTES = {
    'caption-app': 'Counted in UTF-16 units, the way TikTok and its API measure text, so an emoji that costs two units here costs two there. 4,000 is the figure creators see in the app; TikTok does not publish it in its Help Center.',
    'caption-api': 'Scheduling tools publish through TikTok\u2019s Content Posting API, which caps a video caption at 2,200 UTF-16 units. This is the number a scheduled post has to fit.',
    'bio': 'TikTok\u2019s Help Center states an 80-character bio. Some accounts report a longer box; if yours shows a different number, that is your limit.',
    'name': 'The profile name takes up to 30 characters and can be changed once every 7 days.',
    'username': 'A username is 2 to 24 characters: letters, numbers, underscores and periods, and it cannot end with a period.',
    'comment': 'TikTok\u2019s comment API accepts 150 characters. The Help Center does not publish a number for the app.',
    'photo-title': 'A photo post title allows up to 90 characters through the API.',
    'alt': 'Alt text takes up to 300 characters per photo.'
  };

  function setField(key, focus) {
    state.field = key;
    if (el.tabs) Array.prototype.forEach.call(el.tabs.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-selected', b.getAttribute('data-key') === key ? 'true' : 'false');
    });
    el.input.removeAttribute('maxlength');
    if (el.fieldnote) el.fieldnote.textContent = NOTES[key] || '';
    var saved = '';
    try { saved = localStorage.getItem(STORE) || ''; } catch (e) {}
    if (saved && !el.input.value) el.input.value = saved;
    render();
    if (focus) el.input.focus();
  }

  function toast(msg) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.toast.classList.remove('show'); }, 1900);
  }

  el.input.addEventListener('input', render);
  if (el.tabs) el.tabs.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (b) setField(b.getAttribute('data-key'), false);
  });

  function copyText(txt) {
    if (navigator.clipboard) return navigator.clipboard.writeText(txt);
    el.input.select(); document.execCommand('copy'); return Promise.resolve();
  }
  if (el.copybtn) el.copybtn.addEventListener('click', function () {
    copyText(el.input.value).then(function () { toast('Copied. Go post it.'); });
  });
  if (el.clearbtn) el.clearbtn.addEventListener('click', function () { el.input.value = ''; render(); el.input.focus(); });
  if (el.trimbtn) el.trimbtn.addEventListener('click', function () {
    var f = FIELDS[state.field], v = el.input.value;
    if (len(v) <= f.limit) { toast('Already fits'); return; }
    var cut = v.slice(0, f.limit), sp = cut.lastIndexOf(' ');
    if (sp > f.limit * 0.6) cut = cut.slice(0, sp);
    el.input.value = cut; render(); toast('Trimmed to fit');
  });

  var DATA = null;
  function useTemplate(text) {
    el.input.value = text;
    render(); el.input.focus();
    var i = text.indexOf('['), j = text.indexOf(']');
    if (i > -1 && j > i) el.input.setSelectionRange(i, j + 1);
    el.input.scrollIntoView({ block: 'center', behavior: 'smooth' });
    toast('Template loaded. Fill the brackets.');
  }
  fetch('/templates.json').then(function (r) { return r.json(); }).then(function (d) {
    DATA = d;
    if (el.tpl) {
      var limit = parseInt(el.tpl.getAttribute('data-limit') || '6', 10);
      el.tpl.innerHTML = d.templates.slice(0, limit).map(function (t, i) {
        return '<div class="row"><div><div class="lang">' + (t.lang === 'hi' ? 'Hinglish' : 'English') + '</div>' +
          '<div class="q">' + esc(t.text) + '</div><div class="why">' + esc(t.why) + '</div></div>' +
          '<button type="button" data-tpl="' + i + '">Use</button></div>';
      }).join('');
      el.tpl.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-tpl]'); if (!b) return;
        useTemplate(d.templates[parseInt(b.getAttribute('data-tpl'), 10)].text);
      });
    }
    if (el.packs) {
      el.packs.innerHTML = d.packs.map(function (p, i) {
        return '<button type="button" data-pack="' + i + '">' + esc(p.name) + '</button>';
      }).join('');
      el.packs.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-pack]'); if (!b) return;
        var p = d.packs[parseInt(b.getAttribute('data-pack'), 10)];
        var v = el.input.value.replace(/\s+$/, '');
        var existing = tagsOf(v).map(function (t) { return t.toLowerCase(); });
        var add = p.tags.filter(function (t) { return existing.indexOf(t.toLowerCase()) === -1; });
        el.input.value = v + (v ? '\n\n' : '') + add.join(' ');
        b.classList.add('on');
        render(); toast(add.length + ' hashtags added');
      });
    }
  }).catch(function () {});

  function wrap(ctx, text, maxWidth) {
    var out = [], line = '';
    text.split(/\n/).forEach(function (para) {
      if (!para.trim()) { out.push(''); return; }
      para.split(/\s+/).forEach(function (w) {
        var test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width > maxWidth && line) { out.push(line); line = w; } else { line = test; }
      });
      out.push(line); line = '';
    });
    if (line) out.push(line);
    return out;
  }

  function drawCard() {
    var v = el.input.value.trim() || 'Your caption here';
    var tags = tagsOf(v);
    var c = document.createElement('canvas');
    c.width = 1080; c.height = 1350;
    var x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 1080, 1350);
    g.addColorStop(0, '#0b0b0e'); g.addColorStop(.55, '#141026'); g.addColorStop(1, '#0b0b0e');
    x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
    var glow = x.createRadialGradient(880, 160, 20, 880, 160, 620);
    glow.addColorStop(0, 'rgba(214,255,75,.30)'); glow.addColorStop(1, 'rgba(214,255,75,0)');
    x.fillStyle = glow; x.fillRect(0, 0, 1080, 900);
    var glow2 = x.createRadialGradient(180, 1100, 20, 180, 1100, 620);
    glow2.addColorStop(0, 'rgba(139,108,255,.34)'); glow2.addColorStop(1, 'rgba(139,108,255,0)');
    x.fillStyle = glow2; x.fillRect(0, 500, 1080, 850);

    x.fillStyle = '#d6ff4b'; x.font = '700 34px -apple-system,Segoe UI,Roboto,sans-serif';
    x.fillText('CAPTIONFIT', 80, 130);
    x.fillStyle = 'rgba(255,255,255,.5)'; x.font = '400 26px -apple-system,Segoe UI,Roboto,sans-serif';
    x.fillText('TikTok caption card', 80, 172);

    x.font = '700 58px -apple-system,Segoe UI,Roboto,sans-serif';
    x.fillStyle = '#ffffff';
    var all = wrap(x, v, 900);
    all.slice(0, 12).forEach(function (l, i) { x.fillText(l, 80, 300 + i * 74); });
    if (all.length > 12) { x.fillStyle = 'rgba(255,255,255,.5)'; x.fillText('…', 80, 300 + 12 * 74); }

    x.fillStyle = '#d6ff4b'; x.font = '700 40px ui-monospace,Menlo,monospace';
    x.fillText(len(v).toLocaleString() + ' characters', 80, 1180);
    x.fillStyle = 'rgba(255,255,255,.62)'; x.font = '400 32px -apple-system,Segoe UI,Roboto,sans-serif';
    x.fillText(tags.length + ' hashtags · ' + wordsOf(v) + ' words', 80, 1236);
    x.fillStyle = 'rgba(255,255,255,.32)'; x.font = '400 26px -apple-system,Segoe UI,Roboto,sans-serif';
    x.fillText('Free TikTok text limits tool', 80, 1300);
    return c;
  }

  function shareCard() {
    var c = drawCard();
    c.toBlob(function (blob) {
      var file = new File([blob], 'captionfit-card.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: 'My caption' }).catch(function () {});
      } else {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'captionfit-card.png'; a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        toast('Card downloaded');
      }
    }, 'image/png');
  }
  if (el.sharebtn) el.sharebtn.addEventListener('click', shareCard);
  if (el.downloadbtn) el.downloadbtn.addEventListener('click', shareCard);

  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); copyText(el.input.value).then(function () { toast('Copied. Go post it.'); }); }
  });

  setField(state.field, false);
})();
