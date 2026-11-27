(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var PANEL = { yd: ["ydPanel", "tbl"], tr: ["trPanel", "bistTbl"], buyume: ["buyumePanel", "buyumeTbl"] };
  var btnler = document.querySelectorAll("#bolgeSek .bolge-btn");
  if (!btnler.length) return;

  function sekme(b) {
    if (!b) return;
    btnler.forEach(function (x) { x.classList.toggle("on", x === b); });
    Object.keys(PANEL).forEach(function (k) {
      var p = $(PANEL[k][0]);
      if (p) p.style.display = (k === b.dataset.bolge) ? "" : "none";
    });
    try {
      var url = new URL(location.href);
      if (b.dataset.bolge === "yd") url.searchParams.delete("bolge");
      else url.searchParams.set("bolge", b.dataset.bolge);
      history.replaceState(null, "", url.toString());
    } catch (e) {}
  }
  btnler.forEach(function (b) { b.addEventListener("click", function () { sekme(b); }); });
  try {
    var m = /[?&]bolge=(tr|buyume)/.exec(location.search);
    if (m) { var hedef = document.querySelector('#bolgeSek .bolge-btn[data-bolge="' + m[1] + '"]'); if (hedef) sekme(hedef); }
  } catch (e) {}

  /* ---------- Excel (.xls SpreadsheetML) ---------- */
  function excelAktar() {
    var aktif = document.querySelector("#bolgeSek .bolge-btn.on");
    var anahtar = (aktif && aktif.dataset.bolge) || "yd";
    var tablo = $(PANEL[anahtar][1]);
    if (!tablo) return;
    var ad = anahtar === "tr" ? "turkiye" : (anahtar === "buyume" ? "yuksek-buyume" : "yurtdisi");
    var head = Array.prototype.slice.call(tablo.querySelectorAll("thead th")).map(function (th) { return th.innerText.trim(); });
    var rows = Array.prototype.slice.call(tablo.querySelectorAll("tbody tr")).filter(function (r) { return r.offsetParent !== null; })
      .map(function (r) { return Array.prototype.slice.call(r.children).map(function (td) { return td.innerText.trim(); }); });
    var esc = function (v) { return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
    var xml = '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="' + ad + '"><Table>';
    xml += "<Row>" + head.map(function (h) { return '<Cell><Data ss:Type="String">' + esc(h) + "</Data></Cell>"; }).join("") + "</Row>";
    rows.forEach(function (r) { xml += "<Row>" + r.map(function (c) { return '<Cell><Data ss:Type="String">' + esc(c) + "</Data></Cell>"; }).join("") + "</Row>"; });
    xml += "</Table></Worksheet></Workbook>";
    var blob = new Blob([xml], { type: "application/vnd.ms-excel;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "uzunvade-" + ad + ".xls";
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }
  var eb = $("excelBtn"); if (eb) eb.addEventListener("click", excelAktar);

  /* ---------- favori yıldızları (tüm gömülü tablolar) ---------- */
  var FAV = "hisse_favoriler";
  function favOku() { try { return new Set(JSON.parse(localStorage.getItem(FAV) || "[]")); } catch (e) { return new Set(); } }
  function favYaz(s) { try { localStorage.setItem(FAV, JSON.stringify(Array.from(s))); } catch (e) {} }
  function yildizlariIsaretle() {
    var f = favOku();
    document.querySelectorAll("#bistTbl .fav, #buyumeTbl .fav").forEach(function (b) {
      var on = f.has(b.getAttribute("data-t"));
      b.textContent = on ? "★" : "☆";
      b.classList.toggle("on", on);
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("#bistTbl .fav, #buyumeTbl .fav");
    if (!b) return;
    e.preventDefault();
    var f = favOku(), t = b.getAttribute("data-t");
    if (f.has(t)) f.delete(t); else f.add(t);
    favYaz(f); yildizlariIsaretle();
  });
  yildizlariIsaretle();

  /* ---------- arama ---------- */
  function aramaBagla(inputId, tabloId) {
    var inp = $(inputId), tablo = $(tabloId);
    if (!inp || !tablo) return;
    inp.addEventListener("input", function () {
      var q = this.value.toLowerCase().trim();
      tablo.querySelectorAll("tbody tr").forEach(function (r) {
        r.style.display = (!q || r.innerText.toLowerCase().indexOf(q) >= 0) ? "" : "none";
      });
    });
  }
  aramaBagla("bistAra", "bistTbl");
  aramaBagla("buyumeAra", "buyumeTbl");
})();
