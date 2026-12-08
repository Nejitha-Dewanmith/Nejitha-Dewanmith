(function () {
  var root = document.documentElement;
  root.classList.add('js');

  // Saved theme (mode + accent). Storage is optional: the site works without it.
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var mode = load('mode'), hue = load('hue');
  if (mode) root.setAttribute('data-theme', mode);
  if (hue) root.style.setProperty('--hue', hue);

  document.getElementById('modeBtn').addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    save('mode', next);
  });
  document.querySelectorAll('.swatches button').forEach(function (b) {
    b.addEventListener('click', function () {
      root.style.setProperty('--hue', b.dataset.hue);
      save('hue', b.dataset.hue);
    });
  });

  // Scroll reveal
  var io = new IntersectionObserver(function (items) {
    items.forEach(function (i) { if (i.isIntersecting) { i.target.classList.add('in'); io.unobserve(i.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll('[data-reveal]').forEach(function (el) { io.observe(el); });

  // Active nav link
  var links = document.querySelectorAll('.nav a');
  var spy = new IntersectionObserver(function (items) {
    items.forEach(function (i) {
      if (i.isIntersecting) links.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + i.target.id); });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('header[id],section[id]').forEach(function (s) { spy.observe(s); });

  // Liquid-glass light that follows the pointer (works for cards added later too)
  document.addEventListener('pointermove', function (e) {
    var g = e.target.closest && e.target.closest('.glass');
    if (!g) return;
    var r = g.getBoundingClientRect();
    g.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    g.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });

  // Hide broken images so the "Add photo" placeholder shows
  document.querySelectorAll('.gallery img, .portrait img').forEach(function (img) {
    function hide() { img.style.visibility = 'hidden'; }
    img.addEventListener('error', hide);
    if (img.complete && !img.naturalWidth) hide();
  });

  // Photo viewer
  var lb = document.getElementById('lb'), lbImg = lb.querySelector('img');
  document.querySelectorAll('.gallery figure').forEach(function (f) {
    f.addEventListener('click', function () {
      var img = f.querySelector('img');
      if (img.style.visibility === 'hidden') return;
      lbImg.src = img.src; lbImg.alt = img.alt; lb.hidden = false;
    });
  });
  lb.addEventListener('click', function () { lb.hidden = true; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') lb.hidden = true; });

  document.getElementById('yr').textContent = new Date().getFullYear();
})();

/* ===== Feedback: SQLite via api/feedback.php, or browser demo mode ===== */
(function () {
  var API = window.FEEDBACK_API || '', KEY = 'nd_feedback';
  var list = document.getElementById('fbList'), form = document.getElementById('fbForm');
  var status = document.getElementById('fbStatus'), notice = document.getElementById('fbNotice');
  if (!list) return;
  if (!API) { notice.hidden = false; notice.textContent = 'Demo mode: feedback is saved only in your own browser until the database is connected.'; }

  function local() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function call(method, body) {
    return fetch(API, { method: method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { if (!r.ok) throw new Error(); return r.json(); });
  }
  function getAll() { return API ? call('GET') : Promise.resolve(local()); }
  function send(data) {
    if (API) return call('POST', data);
    var all = local(), now = new Date().toISOString();
    if (data.type === 'feedback') all.unshift({ id: Date.now(), name: data.name, message: data.message, created_at: now, replies: [] });
    else all.forEach(function (f) { if (f.id == data.feedback_id) f.replies.push({ id: Date.now(), name: data.name, message: data.message, created_at: now }); });
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) {}
    return Promise.resolve({ ok: true });
  }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function when(s) { var d = new Date(s.indexOf('T') < 0 ? s.replace(' ', 'T') + 'Z' : s); return isNaN(d) ? '' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); }
  function head(item) { var h = el('div'); h.appendChild(el('b', null, item.name)); h.appendChild(el('time', null, when(item.created_at))); return h; }

  function replyForm(id) {
    var f = el('form', 'rform'), n = el('input'), m = el('textarea'), b = el('button', null, 'Post reply');
    n.placeholder = 'Your name'; n.maxLength = 60; n.required = true;
    m.placeholder = 'Write a reply'; m.maxLength = 1000; m.rows = 2; m.required = true; b.type = 'submit';
    f.append(n, m, b);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); b.disabled = true;
      send({ type: 'reply', feedback_id: id, name: n.value.trim(), message: m.value.trim() }).then(render).catch(function () { b.disabled = false; b.textContent = 'Failed, try again'; });
    });
    return f;
  }

  function render() {
    getAll().then(function (items) {
      list.replaceChildren();
      if (!items.length) list.appendChild(el('p', 'empty', 'No feedback yet. Be the first to write one.'));
      items.forEach(function (it) {
        var card = el('article', 'fb'); card.appendChild(head(it)); card.appendChild(el('p', null, it.message));
        if (it.replies && it.replies.length) {
          var r = el('div', 'replies');
          it.replies.forEach(function (x) { var d = el('div'); d.appendChild(head(x)); d.appendChild(el('p', null, x.message)); r.appendChild(d); });
          card.appendChild(r);
        }
        var rb = el('button', 'rbtn', 'Reply'), rf = replyForm(it.id); rb.type = 'button';
        rb.addEventListener('click', function () { rf.classList.toggle('open'); });
        card.append(rb, rf); list.appendChild(card);
      });
    }).catch(function () { list.replaceChildren(el('p', 'empty', 'Feedback could not be loaded. Please try again later.')); });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault(); status.textContent = 'Posting…';
    var d = new FormData(form);
    send({ type: 'feedback', name: d.get('name').trim(), message: d.get('message').trim(), website: d.get('website') })
      .then(function () { form.reset(); status.textContent = 'Thank you, your feedback is posted.'; render(); })
      .catch(function () { status.textContent = 'Could not post. Please try again.'; });
  });
  render();
})();
