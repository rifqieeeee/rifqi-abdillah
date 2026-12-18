/* =========================================================
   PUBLICATIONS
   - Render daftar dari data.json, dikelompokkan per tahun
   - Pencarian (judul, penulis, venue, tahun) + filter tipe & tahun
   - Tombol "Copy citation" di tiap publikasi
   - Rekap jumlah di bagian bawah halaman
========================================================= */

(function () {
  'use strict';

  var AUTHOR_RE = /\b(Rifqi\s+Abdillah|R\.\s*Abdillah)\b/gi;

  var state = { type: 'all', year: 'all', query: '' };

  var items = [];   // { data, el, haystack }
var lists = [];   // { items: [item], noneEl }
  var groups = [];  // { headingEl, countEl, items: [item] }

  var els = {};


  /* ---------- util ---------- */

  function escapeHTML(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* Samakan teks untuk pencarian: huruf kecil, tanpa aksen, tanpa
     apostrof (Ma’arif == maarif), spasi dirapatkan. */
  function normalize(value) {
    return String(value == null ? '' : value)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/['’`]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* Teks sitasi polos, urutannya sama dengan yang tampil di halaman. */
  function citationText(pub) {
    var text =
      pub.authors + ' (' + pub.year + '). ' +
      pub.title + '. ' +
      pub.venue +
      (pub.pages ? ', ' + pub.pages : '') +
      (pub.publisher ? ', ' + pub.publisher : '') +
      '.';

    if (pub.link) {
      text += ' ' + pub.link;
    }

    return text.replace(/\s+/g, ' ').trim();
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return legacyCopy(text); }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  /* Cadangan untuk konteks tidak aman / browser lama. */
  function legacyCopy(text) {
    var area = document.createElement('textarea');
    var ok = false;

    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none;';
    document.body.appendChild(area);
    area.select();

    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }

    document.body.removeChild(area);
    return ok;
  }


  /* ---------- render ---------- */

  function buildItem(pub) {
    var li = document.createElement('li');
    var authors = escapeHTML(pub.authors).replace(AUTHOR_RE, '<strong>$1</strong>');

    li.className = 'publication-item ' + pub.type + ' ' + pub.year;
    li.style.textAlign = 'justify';

    li.innerHTML =
      authors + ' (' + escapeHTML(pub.year) + '). ' +
      '<strong><em>' + escapeHTML(pub.title) + '</em></strong>. ' +
      escapeHTML(pub.venue) +
      (pub.pages ? ', ' + escapeHTML(pub.pages) : '') +
      (pub.publisher ? ', ' + escapeHTML(pub.publisher) : '') + '. ' +
      '<span class="publication-links">' +
        '<a href="' + escapeHTML(pub.link) + '" target="_blank" rel="noopener noreferrer">[DOI]</a>' +
        '<button type="button" class="cite-btn" data-cite title="Copy citation" ' +
          'aria-label="Copy citation: ' + escapeHTML(pub.title) + '">' +
          '<i class="bi bi-clipboard" aria-hidden="true"></i>' +
          '<span class="cite-btn-label" aria-live="polite">Cite</span>' +
        '</button>' +
      '</span>';

    return li;
  }

  /* Satu daftar (internasional / nasional), dikelompokkan per tahun. */
  function renderList(listEl, pubs) {
    var currentYear = null;
    var group = null;
    var list = { items: [], noneEl: document.createElement('li') };

    listEl.innerHTML = '';
    list.noneEl.className = 'publication-none';
    list.noneEl.hidden = true;
    list.noneEl.textContent = 'No matches in this section.';
    lists.push(list);

    pubs.forEach(function (pub) {
      if (pub.year !== currentYear) {
        currentYear = pub.year;

        var heading = document.createElement('li');
        heading.className = 'publication-year';
        heading.setAttribute('role', 'presentation');
        heading.innerHTML =
          '<span class="publication-year-label">' + escapeHTML(pub.year) + '</span>' +
          '<span class="publication-year-count"></span>';
        listEl.appendChild(heading);

        group = {
          headingEl: heading,
          countEl: heading.querySelector('.publication-year-count'),
          items: []
        };
        groups.push(group);
      }

      var li = buildItem(pub);
      listEl.appendChild(li);

      var item = {
        data: pub,
        el: li,
        haystack: normalize([
          pub.authors, pub.title, pub.venue, pub.pages,
          pub.publisher, pub.year, pub.type
        ].join(' '))
      };

      items.push(item);
      list.items.push(item);
      group.items.push(item);
      li._citation = citationText(pub);
    });

    listEl.appendChild(list.noneEl);
  }

  /* Tombol filter tahun dibuat dari data, jadi tahun baru otomatis muncul. */
  function renderYearFilters(years) {
    var box = document.getElementById('publication-year-filters');
    if (!box) return;

    box.innerHTML = '';

    ['all'].concat(years).forEach(function (year) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-btn' + (year === 'all' ? ' active' : '');
      btn.dataset.filter = String(year);
      btn.dataset.filterType = 'year';
      btn.setAttribute('aria-pressed', year === 'all' ? 'true' : 'false');
      btn.textContent = year === 'all' ? 'All Years' : year;
      box.appendChild(btn);
    });
  }


  /* ---------- filter + pencarian ---------- */

  function matches(item) {
    if (state.type !== 'all' && item.data.type.toLowerCase() !== state.type) {
      return false;
    }

    if (state.year !== 'all' && String(item.data.year) !== state.year) {
      return false;
    }

    if (state.query) {
      var tokens = state.query.split(' ');
      for (var i = 0; i < tokens.length; i++) {
        if (item.haystack.indexOf(tokens[i]) === -1) {
          return false;
        }
      }
    }

    return true;
  }

  function applyFilters() {
    var visible = 0;

    items.forEach(function (item) {
      var show = matches(item);
      item.el.hidden = !show;
      if (show) visible++;
    });

    groups.forEach(function (group) {
      var count = group.items.filter(function (item) { return !item.el.hidden; }).length;
      group.headingEl.hidden = count === 0;
      group.countEl.textContent = count + (count === 1 ? ' paper' : ' papers');
    });

    /* kolom yang kosong saat kolom lain masih punya hasil */
    lists.forEach(function (list) {
      var any = list.items.some(function (item) { return !item.el.hidden; });
      list.noneEl.hidden = any || visible === 0;
    });

    var total = items.length;
    var filtering = state.type !== 'all' || state.year !== 'all' || state.query !== '';

    if (els.status) {
      els.status.textContent = filtering
        ? 'Showing ' + visible + ' of ' + total + ' publications'
        : total + ' publications';
    }

    if (els.empty) {
      els.empty.hidden = visible !== 0;
    }

    if (els.clear) {
      els.clear.hidden = els.search.value === '';
    }

    if (window.AOS && typeof window.AOS.refresh === 'function') {
      window.AOS.refresh();
    }
  }

  function setActive(type, value) {
    document
      .querySelectorAll('.filter-btn[data-filter-type="' + type + '"]')
      .forEach(function (btn) {
        var on = btn.dataset.filter === value;
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
  }

  function resetAll() {
    state.type = 'all';
    state.year = 'all';
    state.query = '';
    els.search.value = '';
    setActive('type', 'all');
    setActive('year', 'all');
    applyFilters();
  }


  /* ---------- events ---------- */

  function bindEvents() {
    /* tombol filter (delegasi, karena tombol tahun dibuat lewat JS) */
    document.addEventListener('click', function (event) {
      var btn = event.target.closest && event.target.closest('.filter-btn[data-filter-type]');
      if (!btn) return;

      var type = btn.dataset.filterType;
      if (type !== 'type' && type !== 'year') return;

      state[type] = btn.dataset.filter;
      setActive(type, btn.dataset.filter);
      applyFilters();
    });

    /* pencarian dengan jeda singkat supaya tidak berat saat mengetik */
    var timer = null;

    els.search.addEventListener('input', function () {
      els.clear.hidden = els.search.value === '';
      clearTimeout(timer);
      timer = setTimeout(function () {
        state.query = normalize(els.search.value);
        applyFilters();
      }, 120);
    });

    els.search.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && els.search.value !== '') {
        event.preventDefault();
        els.search.value = '';
        state.query = '';
        applyFilters();
      }
    });

    els.clear.addEventListener('click', function () {
      els.search.value = '';
      state.query = '';
      applyFilters();
      els.search.focus();
    });

    if (els.reset) {
      els.reset.addEventListener('click', resetAll);
    }

    /* salin sitasi */
    document.addEventListener('click', function (event) {
      var btn = event.target.closest && event.target.closest('[data-cite]');
      if (!btn) return;

      var li = btn.closest('.publication-item');
      if (!li || !li._citation) return;

      var label = btn.querySelector('.cite-btn-label');
      var icon = btn.querySelector('i');

      Promise.resolve(copyText(li._citation)).then(function (ok) {
        btn.classList.toggle('is-copied', !!ok);
        btn.classList.toggle('is-failed', !ok);
        label.textContent = ok ? 'Copied' : 'Copy failed';
        icon.className = ok ? 'bi bi-check2' : 'bi bi-exclamation-circle';

        clearTimeout(btn._resetTimer);
        btn._resetTimer = setTimeout(function () {
          btn.classList.remove('is-copied', 'is-failed');
          label.textContent = 'Cite';
          icon.className = 'bi bi-clipboard';
        }, 1800);
      });
    });
  }


  /* ---------- init ---------- */

  function init(data) {
    var international = document.querySelector('.col-lg-6:nth-child(1) .publication-list');
    var national = document.querySelector('.col-lg-6:nth-child(2) .publication-list');

    els.search = document.getElementById('publication-search');
    els.clear = document.getElementById('publication-search-clear');
    els.status = document.getElementById('publication-status');
    els.empty = document.getElementById('publication-empty');
    els.reset = document.getElementById('publication-reset');

    /* urut tahun terbaru dulu; sort bersifat stabil, urutan data dalam tahun tetap */
    var pubs = data.publications.slice().sort(function (a, b) {
      return b.year - a.year;
    });

    renderList(international, pubs.filter(function (p) { return p.category === 'international'; }));
    renderList(national, pubs.filter(function (p) { return p.category !== 'international'; }));

    var years = [];
    pubs.forEach(function (p) {
      if (years.indexOf(p.year) === -1) years.push(p.year);
    });
    renderYearFilters(years);

    /* rekap jumlah */
    document.getElementById('total-publications').textContent = pubs.length;
    document.getElementById('total-journals').textContent =
      pubs.filter(function (p) { return p.type.toLowerCase() === 'journal'; }).length;
    document.getElementById('total-conferences').textContent =
      pubs.filter(function (p) { return p.type.toLowerCase() === 'conference'; }).length;

    bindEvents();
    applyFilters();
  }

  fetch('database/publications/data.json')
    .then(function (response) { return response.json(); })
    .then(init)
    .catch(function (error) {
      console.error('Error loading publications:', error);
    });
})();
