/*!
 * Theme switcher (dark / light)
 *
 * Dimuat SINKRON di <head> supaya tema sudah terpasang sebelum halaman
 * pertama kali digambar (tidak ada kilatan putih saat mode gelap aktif).
 *
 * Urutan prioritas tema:
 *   1. Pilihan pengunjung yang tersimpan (localStorage, kunci "theme")
 *   2. Pengaturan sistem/OS (prefers-color-scheme)
 *   3. Terang (light)
 *
 * Tombol: elemen mana pun dengan atribut [data-theme-toggle]. Header dimuat
 * lewat fetch() oleh custom.js, jadi klik ditangani lewat event delegation.
 *
 * Untuk membuat DEFAULT selalu terang (mengabaikan setelan OS), ubah
 * systemTheme() di bawah menjadi: return "light";
 */
(function () {
  "use strict";

  var KEY = "theme";
  var root = document.documentElement;
  var mql = window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

  function readStored() {
    try {
      var value = window.localStorage.getItem(KEY);
      return value === "dark" || value === "light" ? value : null;
    } catch (e) {
      /* localStorage bisa diblokir (mode privat / kebijakan browser) */
      return null;
    }
  }

  function writeStored(value) {
    try {
      window.localStorage.setItem(KEY, value);
    } catch (e) {
      /* abaikan: tema tetap berlaku untuk sesi halaman ini */
    }
  }

  function systemTheme() {
    return mql && mql.matches ? "dark" : "light";
  }

  function currentTheme() {
    return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  /* Label tombol menjelaskan AKSI yang akan terjadi saat diklik. */
  function syncToggles() {
    var isDark = currentTheme() === "dark";
    var label = isDark ? "Switch to light mode" : "Switch to dark mode";
    var toggles = document.querySelectorAll("[data-theme-toggle]");

    for (var i = 0; i < toggles.length; i++) {
      toggles[i].setAttribute("aria-label", label);
      toggles[i].setAttribute("title", label);
    }
  }

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);

    /* Bootstrap 5.3 punya dark mode bawaan: tombol, alert, form, tabel,
       .text-muted, dll. ikut berganti lewat atribut ini. */
    root.setAttribute("data-bs-theme", theme);

    syncToggles();
  }

  function preferredTheme() {
    return readStored() || systemTheme();
  }

  /* Terapkan secepat mungkin (script ini berjalan di <head>). */
  applyTheme(preferredTheme());

  /* Klik pada tombol (event delegation, header dimuat belakangan). */
  document.addEventListener("click", function (event) {
    var target = event.target;
    var toggle = target && target.closest
      ? target.closest("[data-theme-toggle]")
      : null;

    if (!toggle) {
      return;
    }

    event.preventDefault();

    var next = currentTheme() === "dark" ? "light" : "dark";
    writeStored(next);
    applyTheme(next);
  });

  /* Tombol berupa <a role="button">: Spasi harus ikut bekerja. */
  document.addEventListener("keydown", function (event) {
    if (event.key !== " " && event.key !== "Spacebar") {
      return;
    }

    var target = event.target;
    var toggle = target && target.closest
      ? target.closest("[data-theme-toggle]")
      : null;

    if (toggle) {
      event.preventDefault();
      toggle.click();
    }
  });

  /* Ikuti perubahan setelan OS, selama pengunjung belum memilih sendiri. */
  function onSystemChange() {
    if (!readStored()) {
      applyTheme(systemTheme());
    }
  }

  if (mql) {
    if (mql.addEventListener) {
      mql.addEventListener("change", onSystemChange);
    } else if (mql.addListener) {
      mql.addListener(onSystemChange);
    }
  }

  /* Sinkronkan antar tab yang terbuka. */
  window.addEventListener("storage", function (event) {
    if (event.key === KEY) {
      applyTheme(preferredTheme());
    }
  });

  /* Dipanggil custom.js setelah header selesai disisipkan. */
  window.syncThemeToggle = syncToggles;
})();
