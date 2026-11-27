/* Hisse Ekranı — sütun başlığı menüsü: sırala, sütunu taşı, gizle */
(function () {
  "use strict";
  var tablo = document.getElementById("uvTbl");
  if (!tablo) return;
  var KEY = "uv_kolon_sira_v1";
  var ths = function () { return Array.prototype.slice.call(tablo.querySelectorAll("thead th")); };
  var aktifKolon = null, menu = null;

  function ilkKur() {
    ths().forEach(function (th, i) { th.setAttribute("data-k", th.getAttribute("data-col") || ("c" + i)); });
    tablo.querySelectorAll("tbody tr").forEach(function (tr) {
      Array.prototype.slice.call(tr.children).forEach(function (td, i) {
        td.setAttribute("data-k", ths()[i] ? ths()[i].getAttribute("data-k") : "c" + i);
      });
    });
    try {
      var sira = JSON.parse(localStorage.getItem(KEY) || "null");
      if (Array.isArray(sira) && sira.length === ths().length) sirayiUygula(sira);
    } catch (e) {}
  }

  function sirayiUygula(sira) {
    var head = tablo.tHead.rows[0];
    if (!head) return;
    var harita = {};
    ths().forEach(function (th) { harita[th.getAttribute("data-k")] = th; });
    sira.forEach(function (k) { if (harita[k]) head.appendChild(harita[k]); });
    tablo.querySelectorAll("tbody tr").forEach(function (tr) {
      var h = {};
      Array.prototype.slice.call(tr.children).forEach(function (td) { h[td.getAttribute("data-k")] = td; });
      sira.forEach(function (k) { if (h[k]) tr.appendChild(h[k]); });
    });
  }

  function mevcutSira() { return ths().map(function (th) { return th.getAttribute("data-k"); }); }
  function siraYaz() { try { localStorage.setItem(KEY, JSON.stringify(mevcutSira())); } catch (e) {} }

  function sayi(t) {
    t = String(t == null ? "" : t).trim();
    if (!t || t === "—" || t === "☆" || t === "★") return null;
    var tl = /TL/i.test(t), trilyon = /trilyon/i.test(t);
    var m = t.replace("%", "").replace(/x/gi, "").replace(/\s+/g, " ").replace(/[^\d,.\-]/g, "");
    if (!m) return null;
    m = m.replace(/\./g, "").replace(",", ".");
    var v = parseFloat(m);
    if (!isFinite(v)) return null;
    if (trilyon) v *= 1000;
    if (tl) v /= 50.7;
    return v;
  }

  function sirala(k, yon) {
    var idx = mevcutSira().indexOf(k);
    if (idx < 0) return;
    var tbody = tablo.tBodies[0];
    var satirlar = Array.prototype.slice.call(tbody.rows);
    satirlar.sort(function (a, b) {
      var va = sayi(a.children[idx].innerText), vb = sayi(b.children[idx].innerText);
      if (va === null && vb === null) return 0;
      if (va === null) return 1;
      if (vb === null) return -1;
      return yon === "asc" ? va - vb : vb - va;
    });
    satirlar.forEach(function (tr) { tbody.appendChild(tr); });
    ths().forEach(function (th) {
      th.removeAttribute("data-sirala");
      var ok = th.querySelector(".uv-ok"); if (ok) ok.remove();
    });
    var th = ths().filter(function (x) { return x.getAttribute("data-k") === k; })[0];
    if (th) {
      th.setAttribute("data-sirala", yon);
      var sp = document.createElement("span");
      sp.className = "uv-ok"; sp.textContent = yon === "asc" ? " ↑" : " ↓";
      sp.style.color = "#38bdf8"; th.appendChild(sp);
    }
  }

  function tasi(k, hedef) {
    var sira = mevcutSira();
    var i = sira.indexOf(k);
    if (i < 0) return;
    sira.splice(i, 1);
    if (hedef === "sol") sira.splice(Math.max(0, i - 1), 0, k);
    else if (hedef === "sag") sira.splice(Math.min(sira.length, i + 1), 0, k);
    else if (hedef === "bas") sira.unshift(k);
    else sira.push(k);
    sirayiUygula(sira); siraYaz();
  }

  function gizle(k) {
    var th = ths().filter(function (x) { return x.getAttribute("data-k") === k; })[0];
    if (!th) return;
    th.style.display = "none";
    tablo.querySelectorAll('tbody td[data-k="' + k + '"]').forEach(function (td) { td.style.display = "none"; });
    var vis = ths().map(function (x) { return x.style.display !== "none"; });
    try { localStorage.setItem("uv_sutun_sec_v1", JSON.stringify(vis)); } catch (e) {}
  }

  function menuKapat() { if (menu) { menu.remove(); menu = null; } }
  function menuAc(th) {
    menuKapat();
    var k = th.getAttribute("data-k");
    var ad = th.innerText.replace(/[↑↓]/g, "").trim();
    menu = document.createElement("div");
    menu.style.cssText = "position:fixed;z-index:500;min-width:210px;background:#0e1a2d;border:1px solid #2a3f5f;border-radius:12px;padding:6px;box-shadow:0 18px 46px rgba(0,0,0,.55);font:12.5px/1.3 -apple-system,Segoe UI,Roboto,sans-serif;color:#e8eefb";
    var secenekler = [
      ["↑", "Artan şekilde sırala", function () { sirala(k, "asc"); }],
      ["↓", "Azalan şekilde sırala", function () { sirala(k, "desc"); }],
      ["←", "Sola hareket et", function () { tasi(k, "sol"); }],
      ["→", "Sağa hareket et", function () { tasi(k, "sag"); }],
      ["|←", "Başlangıca taşı", function () { tasi(k, "bas"); }],
      ["→|", "Sona doğru taşı", function () { tasi(k, "son"); }],
      ["🙈", "Sütunu gizle", function () { gizle(k); }]
    ];
    menu.innerHTML = '<div style="font-weight:800;padding:6px 8px 8px;border-bottom:1px solid #1e2f4b;margin-bottom:4px">' + ad + '</div>' +
      secenekler.map(function (x, i) {
        return '<button type="button" data-i="' + i + '" style="display:flex;align-items:center;gap:9px;width:100%;background:none;border:0;color:#dbe7f7;text-align:left;padding:8px 9px;border-radius:7px;cursor:pointer;font:inherit">' +
          '<span style="width:18px;color:#7dd3fc">' + x[0] + '</span>' + x[1] + '</button>';
      }).join("") + '<div style="color:#63748f;font-size:10.5px;padding:6px 8px 2px;border-top:1px solid #1e2f4b;margin-top:4px">Sıralama ve sıra bu tarayıcıda saklanır</div>';
    document.body.appendChild(menu);
    var b = th.getBoundingClientRect();
    var mw = 220;
    var sol = Math.min(b.left, window.innerWidth - mw - 12);
    menu.style.left = Math.max(12, sol) + "px";
    menu.style.top = Math.min(b.bottom + 6, window.innerHeight - menu.offsetHeight - 12) + "px";
    menu.querySelectorAll("button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var f = secenekler[Number(btn.getAttribute("data-i"))][2];
        menuKapat(); f();
      });
      btn.addEventListener("mouseenter", function () { btn.style.background = "rgba(56,189,248,.1)"; });
      btn.addEventListener("mouseleave", function () { btn.style.background = "none"; });
    });
  }

  ilkKur();
  ths().forEach(function (th) {
    th.style.cursor = "pointer";
    th.addEventListener("click", function (e) {
      if (e.target.closest(".fav")) return;
      e.stopPropagation();
      menuAc(th);
    });
  });
  document.addEventListener("click", function (e) {
    if (menu && !menu.contains(e.target)) menuKapat();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") menuKapat(); });
})();
