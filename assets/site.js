/* The licensing finder and its country field, the prototype forms and the sortable tables. No dependencies. */
(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ---- The country field: a combobox over the list written by the build. Type to filter; arrows, Enter and Escape as usual.
  document.querySelectorAll('[data-combo]').forEach(function (combo) {
    var input = combo.querySelector('input'), list = combo.querySelector('[role="listbox"]'), status = combo.querySelector('[data-combo-status]');
    var options = Array.prototype.slice.call(list.children), shown = options, active = -1;
    var plain = function (t) { return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'.,()]/g, '').replace(/\s+/g, ' ').trim(); };
    options.forEach(function (o) {
      o._name = plain(o.textContent);
      o._words = (o._name + ' ' + plain(o.getAttribute('data-alt') || '')).split(' ');
    });
    function setActive(i) {
      if (shown[active]) shown[active].removeAttribute('aria-selected');
      active = i;
      if (shown[i]) { shown[i].setAttribute('aria-selected', 'true'); input.setAttribute('aria-activedescendant', shown[i].id); shown[i].scrollIntoView({ block: 'nearest' }); }
      else input.removeAttribute('aria-activedescendant');
    }
    function open() { if (!shown.length) return; list.hidden = false; input.setAttribute('aria-expanded', 'true'); }
    function close() { setActive(-1); list.hidden = true; input.setAttribute('aria-expanded', 'false'); }
    function filter() {
      var q = plain(input.value);
      setActive(-1);
      // A match starts the name or any word of it (or of a common alternative name); failing that, it appears anywhere in the name.
      var hits = options.filter(function (o) { return !q || o._name.indexOf(q) === 0 || o._words.some(function (w) { return w.indexOf(q) === 0; }); });
      if (!hits.length) hits = options.filter(function (o) { return o._name.indexOf(q) >= 0; });
      shown = hits;
      options.forEach(function (o) { o.hidden = hits.indexOf(o) < 0; });
      if (status) status.textContent = q ? (hits.length ? hits.length + (hits.length === 1 ? ' country' : ' countries') : 'No country in the list matches') : '';
    }
    function choose(o) {
      input.value = o.textContent; combo.setAttribute('data-code', o.getAttribute('data-code'));
      close();
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    // What was typed counts as a choice when it is exactly one country's name.
    function settle() {
      var q = plain(input.value), hit = null;
      if (q) options.forEach(function (o) { if (!hit && (o._name === q || plain(o.getAttribute('data-alt') || '').split(' ').indexOf(q) >= 0 && q.length > 1)) hit = o; });
      if (hit) { input.value = hit.textContent; combo.setAttribute('data-code', hit.getAttribute('data-code')); } else combo.removeAttribute('data-code');
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    combo.setCode = function (code) { options.forEach(function (o) { if (o.getAttribute('data-code') === code) { input.value = o.textContent; combo.setAttribute('data-code', code); } }); };
    input.addEventListener('input', function () { combo.removeAttribute('data-code'); filter(); if (shown.length) open(); else close(); });
    input.addEventListener('click', function () { if (list.hidden) { filter(); open(); } });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (list.hidden) { filter(); open(); }
        if (!shown.length) return;
        var step = e.key === 'ArrowDown' ? 1 : -1;
        setActive(active < 0 ? (step > 0 ? 0 : shown.length - 1) : (active + step + shown.length) % shown.length);
      } else if (e.key === 'Enter') {
        if (!list.hidden && shown[active]) { e.preventDefault(); choose(shown[active]); }
        else if (!list.hidden && shown.length === 1) { e.preventDefault(); choose(shown[0]); }
      } else if (e.key === 'Escape') {
        if (!list.hidden) { e.preventDefault(); close(); }
      } else if (e.key === 'Tab') {
        if (!list.hidden && shown[active]) choose(shown[active]);
      }
    });
    input.addEventListener('blur', function () { close(); settle(); });
    list.addEventListener('mousedown', function (e) { e.preventDefault(); });
    list.addEventListener('click', function (e) { var o = e.target.closest('[role="option"]'); if (o) choose(o); });
  });

  // ---- The licensing finder. The button carries the country and the system to the contact form and records them in the
  // address (?country=&system=), so the state can be shared. The quiet link opens the Frequency Explorer with the same choice.
  // The Explorer's address and parameter names come from one constant in tools/r5-build.mjs, through data-explorer*.
  var finder = document.querySelector('[data-finder]'), contactForm = document.querySelector('[data-contact-form]');
  if (finder) {
    var combo = finder.querySelector('[data-combo]'), countryInput = finder.elements.country, systemSelect = finder.elements.system;
    var explorerLink = finder.querySelector('[data-cta="finder-explorer"]');
    var read = function () {
      var opt = systemSelect.selectedOptions[0];
      return {
        country: countryInput.value.trim(), code: combo.getAttribute('data-code') || '',
        system: systemSelect.value ? opt.textContent : '', systemId: systemSelect.value, service: (opt && opt.getAttribute('data-service')) || '',
      };
    };
    var subject = function (c) {
      return 'Licensing Assessment' + (c.system && c.country ? ': ' + c.system + ' in ' + c.country : c.system ? ': ' + c.system : c.country ? ': ' + c.country : '');
    };
    var explorerHref = function (c) {
      var q = [];
      if (c.code) q.push(finder.getAttribute('data-explorer-country') + '=' + encodeURIComponent(c.code));
      if (c.service) q.push(finder.getAttribute('data-explorer-service') + '=' + encodeURIComponent(c.service));
      return finder.getAttribute('data-explorer') + (q.length ? '?' + q.join('&') : '');
    };
    var fill = function (c) {
      if (!contactForm) return;
      contactForm.elements.subject.value = subject(c);
      contactForm.elements.country.value = c.code || c.country;
      contactForm.elements.system.value = c.systemId;
    };
    var sync = function () { explorerLink.setAttribute('href', explorerHref(read())); };
    finder.addEventListener('change', sync);
    finder.addEventListener('submit', function (e) {
      e.preventDefault();
      var c = read(), q = new URLSearchParams(location.search);
      if (c.code || c.country) q.set('country', c.code || c.country); else q.delete('country');
      if (c.systemId) q.set('system', c.systemId); else q.delete('system');
      var search = q.toString();
      history.replaceState(null, '', location.pathname + (search ? '?' + search : '') + location.hash);
      fill(c);
      if (!contactForm) return;
      contactForm.closest('section').scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
      var name = contactForm.elements.name;
      // Focus moves to the name field at once, without a second scroll, so keyboard and screen-reader users land in the form.
      name.focus({ preventScroll: true });
    });
    // A shared address restores the choice, in the finder and in the form.
    var asked = new URLSearchParams(location.search), askedCountry = asked.get('country'), askedSystem = asked.get('system');
    if (askedCountry || askedSystem) {
      if (askedCountry) { combo.setCode(askedCountry.toUpperCase()); if (!combo.getAttribute('data-code')) countryInput.value = askedCountry; }
      if (askedSystem) systemSelect.value = askedSystem;
      fill(read());
    }
    sync();
  }
  // A link to the finder from lower on the page returns to the first screen and puts the cursor in the country field.
  document.querySelectorAll('a[href="#finder"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (!finder) return;
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      finder.elements.country.focus({ preventScroll: true });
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

/* The Light/Heavy switch, review mode, the header, the hexagon, the rails and the insights drift, the floating contact button and the portal preview. No dependencies. */
(function () {
  var root = document.documentElement;
  var query = new URLSearchParams(location.search);
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var each = function (sel, fn, scope) { Array.prototype.forEach.call((scope || document).querySelectorAll(sel), fn); };

  // ---- Full / Light (internally 'heavy' / 'light'). ?v=full, ?v=heavy or ?v=light wins; then the viewer's last choice; Full by default.
  function remember(v) { try { localStorage.setItem('hyde-view', v); } catch (e) { /* private mode: the choice lasts for this page only */ } }
  function recall() { try { return localStorage.getItem('hyde-view'); } catch (e) { return null; } }
  function setVersion(v, announce) {
    root.classList.toggle('v-heavy', v === 'heavy');
    each('[data-version]', function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-version') === v)); });
    remember(v);
    if (announce) each('[data-version-status]', function (s) { s.textContent = (v === 'heavy' ? 'Full' : 'Light') + ' version shown.'; });
    window.dispatchEvent(new Event('resize'));
  }
  var asked = query.get('v'); if (asked === 'full') asked = 'heavy';
  setVersion(asked === 'heavy' || asked === 'light' ? asked : (recall() === 'light' ? 'light' : 'heavy'), false);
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

  // ---- The header compacts once the page has scrolled past 80 px.
  var top = document.querySelector('[data-top]');
  if (top) {
    var compact = function () { top.classList.toggle('is-compact', window.scrollY > 80); };
    window.addEventListener('scroll', compact, { passive: true });
    compact();
  }

  // ---- The hexagon rests while it is off screen.
  each('[data-hex]', function (hex) {
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (entries) { hex.classList.toggle('is-paused', !entries[0].isIntersecting); })
      .observe(hex.closest('[data-hex-stage]') || hex);
  });

  // ---- Rails (offices, colleagues, insights). The arrows sit in the heading row and move one card; so do the arrow keys on
  // the focused row; Home and End go to the ends. The arrows show only when the row overflows, and each greys out at its end.
  each('[data-rail]', function (rail) {
    var track = rail.querySelector('[data-rail-track]'), nav = rail.querySelector('[data-rail-nav]');
    var prev = rail.querySelector('[data-rail-step="-1"]'), next = rail.querySelector('[data-rail-step="1"]');
    if (!track || !prev || !next) return;
    var list = track.querySelector('ul') || track;
    var drift = null; // set below for the insights row
    function cardStep() {
      var cards = list.children;
      return cards.length > 1 ? cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left : track.clientWidth;
    }
    var snapTimer = 0;
    // A programmed move runs without snapping and ends exactly on a card's edge; snapping returns when it has landed.
    function go(left) {
      track.style.scrollSnapType = 'none';
      track.scrollTo({ left: left, behavior: reduce.matches ? 'auto' : 'smooth' });
      clearTimeout(snapTimer);
      snapTimer = setTimeout(function () { if (!(drift && drift.on)) track.style.scrollSnapType = ''; }, reduce.matches ? 50 : 700);
    }
    function step(dir) {
      var w = cardStep(), at = track.scrollLeft / w;
      go((dir > 0 ? Math.floor(at + 0.02) + 1 : Math.ceil(at - 0.02) - 1) * w);
    }
    function state() {
      var max = track.scrollWidth - track.clientWidth - 2, drifting = drift && drift.on;
      var overflows = max > 2 || drifting;
      if (nav) nav.hidden = !overflows;
      // The row is a tab stop only when there is something to scroll.
      if (overflows) track.setAttribute('tabindex', '0'); else track.removeAttribute('tabindex');
      // aria-disabled, not disabled: a disabled button would drop keyboard focus at each end.
      prev.setAttribute('aria-disabled', String(!drifting && track.scrollLeft <= 2));
      next.setAttribute('aria-disabled', String(!drifting && track.scrollLeft >= max));
    }
    function arrow(dir, btn) {
      if (drift) drift.stop();
      if (btn && btn.getAttribute('aria-disabled') === 'true') { state(); return; }
      step(dir);
    }
    prev.addEventListener('click', function () { arrow(-1, prev); });
    next.addEventListener('click', function () { arrow(1, next); });
    track.addEventListener('scroll', state, { passive: true });
    track.addEventListener('keydown', function (e) {
      if (e.target !== track) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); arrow(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); arrow(-1); }
      else if (e.key === 'Home') { e.preventDefault(); if (drift) drift.stop(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); if (drift) drift.stop(); go(track.scrollWidth); }
    });
    window.addEventListener('resize', state);

    // ---- The insights row drifts: 1024 px and wider, and only when motion is welcome. The cards are duplicated once and
    // the row moves right to left at about 24 px a second on requestAnimationFrame, wrapping without a seam. It waits while
    // the pointer is over it, while keyboard focus is inside it, and while it is off screen; the pause button stops and
    // restarts it (WCAG 2.2.2); an arrow, an arrow key, a sideways scroll or a touch ends it, and the row is then an
    // ordinary snap-scrolling one. Below 1024 px, or with reduced motion, it never starts.
    if (rail.hasAttribute('data-drift') && window.requestAnimationFrame) {
      var pauseBtn = rail.querySelector('[data-rail-pause]');
      var wide = window.matchMedia('(min-width: 1024px)');
      var SPEED = 24;
      drift = { on: false, ended: false, paused: false, hover: false, seen: false, offset: 0, span: 0, last: 0, frame: 0 };
      var originals = function () { return Array.prototype.filter.call(list.children, function (li) { return !li.hasAttribute('data-clone'); }); };
      var allowed = function () { return !drift.ended && wide.matches && !reduce.matches && track.getClientRects().length > 0; };
      var place = function () { list.style.transform = 'translate3d(' + (-drift.offset).toFixed(2) + 'px,0,0)'; };
      var tick = function (now) {
        drift.frame = 0;
        if (!drift.on) return;
        var dt = Math.min(100, now - (drift.last || now)); drift.last = now;
        if (!drift.paused && !drift.hover && drift.seen) {
          drift.offset += SPEED * dt / 1000;
          if (drift.offset >= drift.span) drift.offset -= drift.span;
          place();
        }
        drift.frame = requestAnimationFrame(tick);
      };
      drift.enter = function () {
        if (drift.on || !allowed()) return;
        var first = originals();
        if (first.length < 2 || track.scrollWidth - track.clientWidth < 4) return;
        drift.offset = track.scrollLeft;
        first.forEach(function (li) {
          var copy = li.cloneNode(true);
          copy.setAttribute('data-clone', ''); copy.setAttribute('aria-hidden', 'true');
          each('a, button', function (el) { el.setAttribute('tabindex', '-1'); }, copy);
          each('img', function (im) { im.loading = 'eager'; }, copy);
          list.appendChild(copy);
        });
        drift.span = list.children[first.length].getBoundingClientRect().left - first[0].getBoundingClientRect().left;
        track.classList.add('is-drift');
        track.scrollLeft = 0;
        drift.on = true; drift.last = 0;
        place();
        if (pauseBtn) pauseBtn.hidden = false;
        state();
        if (!drift.frame) drift.frame = requestAnimationFrame(tick);
      };
      // Leaving the drift keeps every card where it is: the copies go, and the row scrolls to the same place. If the view
      // had run past the end of the originals, the cards that had left on the left move to the end of the list first.
      drift.leave = function (waiting) {
        if (!drift.on) { if (pauseBtn && !waiting) pauseBtn.hidden = true; return; }
        drift.on = false;
        if (drift.frame) { cancelAnimationFrame(drift.frame); drift.frame = 0; }
        var w = cardStep(), at = drift.offset;
        each('[data-clone]', function (c) { c.remove(); }, list);
        list.style.transform = '';
        track.classList.remove('is-drift');
        track.style.scrollSnapType = 'none';
        if (at > track.scrollWidth - track.clientWidth) {
          var moved = Math.floor(at / w + 0.001);
          for (var i = 0; i < moved; i++) list.appendChild(list.firstElementChild);
          at -= moved * w;
        }
        track.scrollLeft = at;
        // While the row only waits for keyboard focus to leave, its pause button stays where it is.
        if (pauseBtn) pauseBtn.hidden = !waiting;
        state();
      };
      drift.stop = function () { if (drift.ended) return; drift.ended = true; drift.leave(); };
      var review = function () { if (allowed()) drift.enter(); else drift.leave(); };
      track.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') drift.hover = true; });
      track.addEventListener('pointerleave', function () { drift.hover = false; drift.last = 0; });
      // Keyboard focus inside the row: it becomes an ordinary row while focus is there, so the focused card can be scrolled to.
      track.addEventListener('focusin', function (e) { if (drift.on && e.target.matches(':focus-visible')) drift.leave(true); });
      track.addEventListener('focusout', function (e) { if (!track.contains(e.relatedTarget)) setTimeout(review, 0); });
      track.addEventListener('touchstart', function () { drift.stop(); }, { passive: true });
      track.addEventListener('wheel', function (e) { if (drift.on && Math.abs(e.deltaX) > Math.abs(e.deltaY)) drift.stop(); }, { passive: true });
      if (pauseBtn) pauseBtn.addEventListener('click', function () {
        drift.paused = !drift.paused; drift.last = 0;
        pauseBtn.setAttribute('data-state', drift.paused ? 'paused' : 'playing');
        pauseBtn.setAttribute('aria-label', drift.paused ? 'Play the moving row' : 'Pause the moving row');
      });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) { drift.seen = entries[0].isIntersecting; drift.last = 0; if (drift.seen) review(); }).observe(track);
      } else { drift.seen = true; }
      var listen = function (mq, fn) { if (mq.addEventListener) mq.addEventListener('change', fn); else mq.addListener(fn); };
      listen(wide, review); listen(reduce, review);
      // The Light and Heavy switch fires a resize; the row may have just appeared or gone.
      window.addEventListener('resize', function () {
        if (drift.on && track.getClientRects().length > 0) { drift.span = list.children[originals().length].getBoundingClientRect().left - list.children[0].getBoundingClientRect().left; }
        review();
      });
      review();
    }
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
        var first = contact.querySelector('input:not([type="hidden"]), textarea');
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
