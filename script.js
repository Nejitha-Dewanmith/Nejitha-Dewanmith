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
  document.querySelectorAll('img').forEach(function (img) {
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
