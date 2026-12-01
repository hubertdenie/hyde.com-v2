/* The tool cards, the prototype forms and the sortable tables. No dependencies. */
(function () {
  // Licensing Assessment: choosing a system suggests its radio service. Nothing is sent from the prototype.
  document.querySelectorAll('[data-assessment]').forEach(function (form) {
    var system = form.elements.system, service = form.elements.service, status = form.querySelector('.tool__status');
    if (system && service) {
      system.addEventListener('change', function () {
        var hint = system.selectedOptions[0] && system.selectedOptions[0].getAttribute('data-service');
        if (!hint) return;
        Array.prototype.forEach.call(service.options, function (o) { if (o.text === hint) service.value = o.value || o.text; });
      });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (status) status.textContent = 'This is a prototype: nothing has been sent.';
    });
  });

  // Any other prototype form.
  document.querySelectorAll('[data-prototype-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = form.querySelector('[role="status"]');
      if (status) status.textContent = 'This is a prototype: nothing has been sent.';
    });
  });

  // Sortable tables: a button in each sortable header; filter chips above.
  document.querySelectorAll('[data-sortable]').forEach(function (table) {
    var body = table.tBodies[0];
    table.querySelectorAll('th button[data-sort]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var th = btn.closest('th'), index = Array.prototype.indexOf.call(th.parentNode.children, th);
        var dir = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
        table.querySelectorAll('th').forEach(function (h) { h.removeAttribute('aria-sort'); });
        th.setAttribute('aria-sort', dir);
        var rows = Array.prototype.slice.call(body.rows);
        rows.sort(function (a, b) {
          var x = a.cells[index].getAttribute('data-key') || a.cells[index].textContent.trim();
          var y = b.cells[index].getAttribute('data-key') || b.cells[index].textContent.trim();
          return (dir === 'ascending' ? 1 : -1) * x.localeCompare(y, 'en-GB', { numeric: true });
        });
        rows.forEach(function (r) { body.appendChild(r); });
      });
    });
    var group = document.querySelector('[data-filter-for="' + table.id + '"]');
    if (group) {
      group.addEventListener('click', function (e) {
        var chip = e.target.closest('button[data-filter]');
        if (!chip) return;
        group.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === chip)); });
        var want = chip.getAttribute('data-filter');
        Array.prototype.forEach.call(body.rows, function (r) { r.hidden = want !== 'all' && r.getAttribute('data-group') !== want; });
      });
    }
  });
})();

/* The Light/Heavy switch, review mode, the hexagon, the two rails, the floating contact button and the portal preview. No dependencies. */
(function () {
  var root = document.documentElement;
  var query = new URLSearchParams(location.search);
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var each = function (sel, fn, scope) { Array.prototype.forEach.call((scope || document).querySelectorAll(sel), fn); };

  // ---- Light / Heavy. ?v=heavy or ?v=light wins; then the viewer's last choice; Light by default.
  function remember(v) { try { localStorage.setItem('hyde-version', v); } catch (e) { /* private mode: the choice lasts for this page only */ } }
  function recall() { try { return localStorage.getItem('hyde-version'); } catch (e) { return null; } }
  function setVersion(v, announce) {
    root.classList.toggle('v-heavy', v === 'heavy');
    each('[data-version]', function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-version') === v)); });
    remember(v);
    if (announce) each('[data-version-status]', function (s) { s.textContent = (v === 'heavy' ? 'Heavy' : 'Light') + ' version shown.'; });
    window.dispatchEvent(new Event('resize'));
  }
  var asked = query.get('v');
  setVersion(asked === 'heavy' || asked === 'light' ? asked : (recall() === 'heavy' ? 'heavy' : 'light'), false);
  each('[data-version]', function (b) {
    b.addEventListener('click', function () { setVersion(b.getAttribute('data-version'), true); });
  });

  // ---- Review mode (?review=1): a badge on every value still to confirm, with a note saying what is needed.
  if (query.get('review') === '1') {
    var tip = document.createElement('div');
    tip.className = 'rv-tip'; tip.id = 'rv-tip'; tip.setAttribute('role', 'tooltip'); tip.hidden = true;
    document.body.appendChild(tip);
    var show = function (badge) {
      tip.textContent = badge.getAttribute('data-note');
      tip.hidden = false;
      var r = badge.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
      var left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8);
      var top = r.top - h - 8 < 56 ? r.bottom + 8 : r.top - h - 8;
      tip.style.left = left + window.scrollX + 'px';
      tip.style.top = top + window.scrollY + 'px';
    };
    var hide = function () { tip.hidden = true; };
    each('[data-need]', function (el) {
      var badge = document.createElement('span');
      badge.className = 'rv'; badge.tabIndex = 0;
      badge.setAttribute('role', 'note');
      badge.setAttribute('aria-label', 'To confirm: ' + el.getAttribute('data-need'));
      badge.setAttribute('data-note', el.getAttribute('data-need'));
      badge.textContent = '?';
      // A badge never sits inside a link or a button: it follows it instead.
      var host = el.closest('a, button, summary') || (el.matches('p, li, dd, dt, h1, h2, h3') ? null : el);
      if (host) host.insertAdjacentElement('afterend', badge); else el.appendChild(badge);
      el.classList.add('rv-mark');
      badge.addEventListener('mouseenter', function () { show(badge); });
      badge.addEventListener('mouseleave', hide);
      badge.addEventListener('focus', function () { show(badge); });
      badge.addEventListener('blur', hide);
      badge.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (tip.hidden) show(badge); else hide(); });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
    // Keep review mode while moving between pages.
    each('a[href]', function (a) {
      var href = a.getAttribute('href');
      if (/^(https?:|mailto:|tel:|#)/.test(href)) return;
      var parts = href.split('#');
      a.setAttribute('href', parts[0] + (parts[0].indexOf('?') < 0 ? '?' : '&') + 'review=1' + (parts[1] ? '#' + parts[1] : ''));
    });
  }

  // ---- The hexagon: ?hex=stone or ?hex=charcoal changes the fill; it rests while off screen.
  var fill = query.get('hex');
  each('[data-hex]', function (hex) {
    if (fill === 'stone' || fill === 'charcoal') hex.classList.add('hex--' + fill);
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (entries) { hex.classList.toggle('is-paused', !entries[0].isIntersecting); })
      .observe(hex.closest('[data-hex-stage]') || hex);
  });

  // ---- Rails (offices, insights): the arrows move one card; so do the arrow keys; Home and End go to the ends.
  each('[data-rail]', function (rail) {
    var track = rail.querySelector('[data-rail-track]');
    var prev = rail.querySelector('[data-rail-step="-1"]'), next = rail.querySelector('[data-rail-step="1"]');
    if (!track || !prev || !next) return;
    function cardStep() {
      var cards = track.children;
      return cards.length > 1 ? cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left : track.clientWidth;
    }
    function go(left) { track.scrollTo({ left: left, behavior: reduce.matches ? 'auto' : 'smooth' }); }
    function step(dir) { go(track.scrollLeft + dir * cardStep()); }
    function state() {
      var max = track.scrollWidth - track.clientWidth - 2;
      // aria-disabled, not disabled: a disabled button would drop keyboard focus at each end.
      prev.setAttribute('aria-disabled', String(track.scrollLeft <= 2));
      next.setAttribute('aria-disabled', String(track.scrollLeft >= max));
    }
    prev.addEventListener('click', function () { if (prev.getAttribute('aria-disabled') !== 'true') step(-1); });
    next.addEventListener('click', function () { if (next.getAttribute('aria-disabled') !== 'true') step(1); });
    track.addEventListener('scroll', state, { passive: true });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); go(track.scrollWidth); }
    });
    window.addEventListener('resize', state);
    state();
  });

  // ---- Small icons sit on whole pixels, so their one-and-a-half-pixel lines stay sharp at 1x as well as 2x.
  function snap() {
    each('[data-snap]', function (el) {
      el.style.transform = '';
      var r = el.getBoundingClientRect();
      if (!r.width) return;
      var x = r.left + window.scrollX, y = r.top + window.scrollY;
      el.style.transform = 'translate(' + (Math.round(x) - x) + 'px,' + (Math.round(y) - y) + 'px)';
    });
  }
  snap();
  window.addEventListener('resize', snap);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(snap);

  // ---- The phone menu closes after a choice and on Escape.
  each('details.menu', function (menu) {
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) menu.open = false; });
    menu.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
    });
  });

  // ---- Floating contact (Heavy): hides over the contact section, and steps aside whenever it would cover the focused control.
  var fab = document.querySelector('[data-float]');
  var contact = document.getElementById('contact');
  if (fab) {
    if (contact && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { fab.classList.toggle('is-hidden', entries[0].isIntersecting); }, { threshold: 0.08 }).observe(contact);
    }
    var clear = function () {
      var el = document.activeElement;
      if (!el || el === document.body || el === fab) { fab.classList.remove('is-aside'); return; }
      var a = el.getBoundingClientRect(), b = fab.getBoundingClientRect();
      var pad = 8;
      var covered = a.right > b.left - pad && a.left < b.right + pad && a.bottom > b.top - pad && a.top < b.bottom + pad;
      fab.classList.toggle('is-aside', covered);
    };
    var queued = false;
    var later = function () { if (queued) return; queued = true; requestAnimationFrame(function () { queued = false; clear(); }); };
    document.addEventListener('focusin', clear);
    document.addEventListener('focusout', later);
    window.addEventListener('scroll', later, { passive: true });
    if (contact && contact.contains(fab) === false && fab.getAttribute('href') === '#contact') {
      fab.addEventListener('click', function (e) {
        e.preventDefault();
        contact.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
        var first = contact.querySelector('input, textarea');
        if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, reduce.matches ? 0 : 600);
      });
    }
  }

  // ---- Portal: the preview button shows the sample dashboard; "Leave the preview" returns.
  var gate = document.querySelector('[data-portal-gate]'), app = document.querySelector('[data-portal-app]');
  if (gate && app) {
    var openBtn = document.querySelector('[data-open-preview]'), closeBtn = document.querySelector('[data-close-preview]');
    openBtn.addEventListener('click', function () {
      gate.hidden = true; app.hidden = false;
      window.scrollTo(0, 0);
      app.querySelector('[data-portal-title]').focus();
    });
    closeBtn.addEventListener('click', function () {
      app.hidden = true; gate.hidden = false;
      window.scrollTo(0, 0);
      openBtn.focus();
    });
    each('[data-sample-action]', function (b) {
      b.addEventListener('click', function () {
        var status = b.parentNode.querySelector('[role="status"]');
        if (status) status.textContent = 'This is a preview: nothing has been sent.';
      });
    });
    each('.app__side a[href^="#"]', function (a) {
      a.addEventListener('click', function () {
        each('.app__side a[aria-current]', function (c) { c.removeAttribute('aria-current'); });
        a.setAttribute('aria-current', 'true');
      });
    });
  }
})();
