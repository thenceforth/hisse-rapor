/* Hisse-Tarayici — otomatik sayfa yenileme (varsayilan 60 sn)
 *
 * Akilli davranis:
 *  - Sekme arka plandaysa yenilemez
 *  - Form alanina yaziyorsan / bir sey seciliyse yenilemez
 *  - Kaydirma konumunu ve #bolum konumunu korur
 *  - Sag altta geri sayim; tiklayinca duraklat/devam
 *  - Test icin: ?hr=5 -> 5 saniyede bir
 */
(function () {
  "use strict";
  var VARSAYILAN = 60;
  var qs = new URLSearchParams(location.search);
  var SURE = Math.max(3, parseInt(qs.get("hr") || VARSAYILAN, 10) || VARSAYILAN);
  var ANAHTAR = "ht_yenile_duraklat";
  var duraklatildi = false;
  try { duraklatildi = sessionStorage.getItem(ANAHTAR) === "1"; } catch (e) {}

  var kalan = SURE;

  function yaziyorMu() {
    var e = document.activeElement;
    if (!e) return false;
    var t = (e.tagName || "").toUpperCase();
    if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT") return true;
    if (e.isContentEditable) return true;
    if (document.getSelection && String(document.getSelection()).length > 0) return true;
    return false;
  }

  function konumKaydet() {
    try {
      sessionStorage.setItem("ht_scroll", String(window.scrollY || 0));
      sessionStorage.setItem("ht_hash", location.hash || "");
    } catch (e) {}
  }

  function konumGeri() {
    try {
      var hash = sessionStorage.getItem("ht_hash") || "";
      var y = parseInt(sessionStorage.getItem("ht_scroll") || "0", 10) || 0;
      if (hash && hash !== "#") {
        var hedef = document.querySelector(hash);
        if (hedef) { hedef.scrollIntoView(); return; }
      }
      if (y > 0) window.scrollTo(0, y);
    } catch (e) {}
  }

  function medyaCalisiyorMu() {
    var medyalar = document.querySelectorAll("audio,video");
    for (var i = 0; i < medyalar.length; i++) {
      var m = medyalar[i];
      if (!m.paused && !m.ended && m.readyState >= 1) return true;
    }
    return false;
  }

  function metinYamala(eski, yeni) {
    if (!eski || !yeni) return true;
    if (eski.nodeType === 3) {
      if (yeni.nodeType === 3 && eski.nodeValue !== yeni.nodeValue) eski.nodeValue = yeni.nodeValue;
      return true;
    }
    if (eski.nodeType !== 1 || yeni.nodeType !== 1 || eski.tagName !== yeni.tagName) return true;
    ["class", "style", "title"].forEach(function (a) {
      var v = yeni.getAttribute(a);
      if (v !== null && eski.getAttribute(a) !== v) eski.setAttribute(a, v);
    });
    var ec = eski.childNodes, yc = yeni.childNodes;
    var n = Math.min(ec.length, yc.length);
    for (var i = 0; i < n; i++) metinYamala(ec[i], yc[i]);
    return true;
  }

  function softYenile() {
    var eskiTablo = document.querySelector("#uvTbl");
    if (!eskiTablo) { location.reload(); return; }
    var rozetMetni = rozet ? rozet.innerHTML : "";
    if (rozet) rozet.innerHTML = '<span style="width:7px;height:7px;border-radius:50%;background:#38bdf8"></span><span>⟳ sayılar güncelleniyor…</span>';
    fetch(location.pathname + "?soft=" + Date.now(), {cache: "no-store"})
      .then(function (r) { return r.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        var yeniTablo = doc.querySelector("#uvTbl");
        if (!yeniTablo || yeniTablo.rows.length !== eskiTablo.rows.length) throw 0;
        for (var i = 0; i < eskiTablo.rows.length; i++) {
          var e = eskiTablo.rows[i].cells[0], y = yeniTablo.rows[i].cells[0];
          if (!e || !y || e.textContent.trim() !== y.textContent.trim()) throw 0;
        }
        if (!metinYamala(eskiTablo, yeniTablo)) throw 0;
        var eskiZaman = document.querySelector("#sonGuncelleme");
        var yeniZaman = doc.querySelector("#sonGuncelleme");
        if (eskiZaman && yeniZaman) eskiZaman.textContent = yeniZaman.textContent;
        kalan = SURE; guncelle();
      })
      .catch(function () { location.reload(); });
  }

  function yenile() {
    if (document.hidden) return;
    if (duraklatildi) return;
    if (yaziyorMu()) return;
    if (medyaCalisiyorMu()) { kalan = SURE; guncelle(); return; }
    konumKaydet();
    if (document.querySelector("#uvTbl")) { softYenile(); return; }
    location.reload();
  }

  // --- rozet ---
  var rozet = null;
  function rozetYap() {
    rozet = document.createElement("div");
    rozet.id = "ht-yenile-rozet";
    rozet.title = "Sayfa otomatik yenileniyor — durdurmak için tıkla";
    rozet.style.cssText =
      "position:fixed;right:12px;bottom:12px;z-index:9999;display:flex;align-items:center;gap:7px;" +
      "background:rgba(13,23,41,.92);border:1px solid var(--uv-line);color:#94a3b8;font:600 11px/1 " +
      "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:7px 10px;border-radius:999px;" +
      "cursor:pointer;user-select:none;backdrop-filter:blur(6px);opacity:.75;transition:opacity .2s";
    rozet.onmouseenter = function () { rozet.style.opacity = "1"; };
    rozet.onmouseleave = function () { rozet.style.opacity = ".75"; };
    rozet.onclick = function () {
      duraklatildi = !duraklatildi;
      try { sessionStorage.setItem(ANAHTAR, duraklatildi ? "1" : "0"); } catch (e) {}
      guncelle();
    };
    document.body.appendChild(rozet);
  }

  function guncelle() {
    if (!rozet) return;
    var oynuyor = medyaCalisiyorMu();
    var renk = oynuyor ? "#38bdf8" : duraklatildi ? "#f59e0b" : "#34d399";
    var metin = oynuyor ? "▶ medya oynuyor — yenileme yok" : duraklatildi ? "⏸ yenileme durdu" : "⟳ " + kalan + " sn";
    rozet.innerHTML =
      '<span style="width:7px;height:7px;border-radius:50%;background:' + renk +
      ';box-shadow:0 0 8px ' + renk + '"></span><span>' + metin + "</span>";
  }

  function dongu() {
    if (document.hidden) { kalan = SURE; guncelle(); return; }
    if (medyaCalisiyorMu()) { kalan = SURE; guncelle(); return; }
    kalan -= 1;
    if (kalan <= 0) { kalan = SURE; yenile(); return; }
    guncelle();
  }

  function basla() {
    konumGeri();
    rozetYap();
    guncelle();
    setInterval(dongu, 1000);
    ["play","playing","pause","ended"].forEach(function (olay) {
      document.addEventListener(olay, function (e) {
        if (e.target && (e.target.tagName === "AUDIO" || e.target.tagName === "VIDEO")) {
          kalan = SURE;
          guncelle();
        }
      }, true);
    });
    window.addEventListener("beforeunload", konumKaydet);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", basla);
  } else {
    basla();
  }
})();
