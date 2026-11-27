/* Uzun Vade — birleşik tablo araçları (bölge filtresi, Excel) + çoklu izleme listeleri */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var tablo = $("uvTbl");
  if (!tablo) return;
  // hizalama: tüm hücreler tek satır, eşit yükseklik
  (function () {
    if (document.getElementById("uvHizaStil")) return;
    var st = document.createElement("style"); st.id = "uvHizaStil";
    st.textContent = "#uvTbl th:nth-child(1),#uvTbl td:nth-child(1){position:sticky !important;left:0 !important;z-index:6 !important;background:#0b1524 !important}#uvTbl th:nth-child(2),#uvTbl td:nth-child(2){position:sticky !important;left:42px !important;z-index:6 !important;background:#0b1524 !important;box-shadow:2px 0 6px rgba(0,0,0,.35) !important}#uvTbl thead th:nth-child(1),#uvTbl thead th:nth-child(2){background:#0e1a2c !important;z-index:7 !important}#uvTbl tbody tr:hover td:nth-child(1),#uvTbl tbody tr:hover td:nth-child(2){background:#101c31 !important}@media(max-width:860px){#uvTbl th:nth-child(2),#uvTbl td:nth-child(2){left:34px !important}}#uvTbl th,#uvTbl td{white-space:nowrap !important;vertical-align:middle !important;height:40px !important;overflow:hidden !important}" +
      "#uvTbl tbody td{max-width:280px}" +
      "#uvTbl th:nth-child(1),#uvTbl td:nth-child(1){width:42px !important;min-width:42px !important;max-width:42px !important}" +
      "#uvTbl th:nth-child(2),#uvTbl td:nth-child(2){min-width:92px !important}" +
      "@media(max-width:860px){#uvTbl th,#uvTbl td{height:36px !important}#uvTbl th:nth-child(1),#uvTbl td:nth-child(1){width:34px !important;min-width:34px !important;max-width:34px !important}}";
    document.head.appendChild(st);
  })();
  // 16 numaralı bölge filtresi stili: düz kutu + seçilide yeşil sol çubuk
  (function () {
    if (document.getElementById("uv16Stil")) return;
    var st = document.createElement("style"); st.id = "uv16Stil";
    st.textContent =
      ".uv-bolge .fbtn{background:#0c1627 !important;border:1px solid #17253d !important;border-left:2px solid transparent !important;border-radius:5px !important;color:#93a4c0 !important;font-weight:600 !important;padding:8px 12px !important;min-height:34px !important;box-shadow:none !important}" +
      ".uv-bolge .fbtn:hover{border-color:#263b59 !important;color:#dbe7f7 !important}" +
      ".uv-bolge .fbtn.on{background:#0e1b2c !important;border-color:#17253d !important;border-left-color:#34d399 !important;color:#e8f4ff !important;box-shadow:none !important}" +
      ".uv-bolge .fbtn.on[data-uv-b='ALL']{background:#0e1b2c !important;border-color:#17253d !important;border-left-color:#34d399 !important;color:#e8f4ff !important;font-weight:600 !important;box-shadow:none !important}" +
      ".uv-bolge .fbtn.on:not([data-uv-b='ALL'])::before{display:none !important}";
    document.head.appendChild(st);
  })();
  // yatay kaydırma: çubuğu gizle, fareyle tutup sürükle
  (function () {
    var sar = tablo.closest(".uv-sar");
    if (!sar) return;
    if (!document.getElementById("uvSurukleStil")) {
      var st = document.createElement("style");
      st.id = "uvSurukleStil";
      st.textContent = ".uv-sar{overflow-x:auto !important;scrollbar-width:none;-ms-overflow-style:none;cursor:grab}" +
        ".uv-sar.uvSurukle{cursor:grabbing;user-select:none}";
      document.head.appendChild(st);
    }
    var basildi=false, baslaX=0, baslaS=0, kaydi=false;
    sar.addEventListener("mousedown", function (e) {
      if (e.button !== 0) return;
      if (e.target.closest("input,select,textarea,label,button")) return;
      basildi=true; kaydi=false; baslaX=e.clientX; baslaS=sar.scrollLeft; sar.classList.add("uvSurukle");
    });
    document.addEventListener("mousemove", function (e) {
      if (!basildi) return;
      var f=e.clientX-baslaX;
      if (!kaydi && Math.abs(f)>4) kaydi=true;
      if (kaydi) { sar.scrollLeft = baslaS - f; e.preventDefault(); }
    }, { passive:false });
    document.addEventListener("mouseup", function () {
      if (!basildi) return;
      basildi=false; sar.classList.remove("uvSurukle");
      if (kaydi) {
        window.__uvSurukledi = true;
        setTimeout(function(){ window.__uvSurukledi=false; }, 80);
      }
    });
    sar.addEventListener("click", function (e) {
      if (window.__uvSurukledi) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  })();

  var A = window.HT_UYELIK_AYAR || window.HT_AYAR || {};
  var SECILI = new Set(["YD", "TR", "BUY"]);
  var AKTIF_FILTRE = false;
  var HISSELER = null; // null = tümü

  /* ================= izleme listeleri modeli ================= */
  var KEY = "uv_listeler_v1";
  var model = null;
  function bosModel() {
    var fav = [];
    try { fav = JSON.parse(localStorage.getItem("hisse_favoriler") || "[]") || []; } catch (e) {}
    return { aktif: "Favorilerim", listeler: { "Favorilerim": fav } };
  }
  try { model = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { model = null; }
  if (!model || !model.listeler) model = bosModel();
  if (!model.listeler[model.aktif]) model.aktif = Object.keys(model.listeler)[0] || "Favorilerim";
  function kaydet() {
    try { localStorage.setItem(KEY, JSON.stringify(model)); } catch (e) {}
    if (model.listeler.Favorilerim) {
      try { localStorage.setItem("hisse_favoriler", JSON.stringify(model.listeler.Favorilerim)); } catch (e) {}
    }
    bulutKaydet();
    panelleriCiz();
    yildizlariCiz();
  }
  function aktifListe() {
    if (!model.listeler[model.aktif]) model.listeler[model.aktif] = [];
    return model.listeler[model.aktif];
  }

  /* ================= bulut (Supabase auth metadata) ================= */
  var bulutZaman = null, bulutDurum = "yerel";
  function token() {
    try { var s = JSON.parse(localStorage.getItem("ht_oturum") || "null"); return s && s.access_token; } catch (e) { return null; }
  }
  function bulutKaydet() {
    var t = token();
    if (!t || !A.SUPABASE_URL) { bulutDurum = "yerel"; return; }
    clearTimeout(bulutZaman);
    bulutDurum = "kaydediliyor";
    bulutZaman = setTimeout(function () {
      fetch(String(A.SUPABASE_URL).replace(/\/$/, "") + "/auth/v1/user", {
        method: "PUT",
        headers: { "apikey": A.SUPABASE_KEY, "Authorization": "Bearer " + t, "Content-Type": "application/json" },
        body: JSON.stringify({ data: { izleme_listeleri: model } })
      }).then(function (r) { bulutDurum = r.ok ? "kaydedildi" : "hata"; panelleriCiz(); })
        .catch(function () { bulutDurum = "hata"; panelleriCiz(); });
    }, 700);
  }
  function bulutYukle() {
    var t = token();
    if (!t || !A.SUPABASE_URL) return;
    fetch(String(A.SUPABASE_URL).replace(/\/$/, "") + "/auth/v1/user", {
      headers: { "apikey": A.SUPABASE_KEY, "Authorization": "Bearer " + t }
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (u) {
      var uzak = u && u.user_metadata && u.user_metadata.izleme_listeleri;
      if (uzak && uzak.listeler) {
        var yerelBos = Object.keys(model.listeler).every(function (k) { return !model.listeler[k].length; });
        if (yerelBos) {
          model = uzak;
          if (!model.listeler[model.aktif]) model.aktif = Object.keys(model.listeler)[0];
          try { localStorage.setItem(KEY, JSON.stringify(model)); } catch (e) {}
        } else {
          // yereldeki değişiklikleri koru; yalnızca eksik listeleri ekle
          Object.keys(uzak.listeler).forEach(function (k) {
            if (!model.listeler[k]) model.listeler[k] = uzak.listeler[k];
          });
          bulutKaydet();
        }
        bulutDurum = "kaydedildi";
        panelleriCiz(); yildizlariCiz(); tabloyuFiltrele();
      } else {
        bulutKaydet();
      }
    }).catch(function () {});
  }

  /* ================= tablo filtreleme ================= */
  function tabloyuFiltrele() {
    var q = ($("uvAra") ? $("uvAra").value : "").toLowerCase().trim();
    var liste = aktifListe();
    var n = 0;
    tablo.querySelectorAll("tbody tr").forEach(function (tr) {
      var bolge = tr.getAttribute("data-bolge") || "";
      var okB = SECILI.size === 3 || SECILI.has(bolge);
      var okQ = !q || tr.innerText.toLowerCase().indexOf(q) >= 0;
      var t = (tr.querySelector(".fav") || {}).getAttribute ? tr.querySelector(".fav").getAttribute("data-t") : "";
      var okL = !AKTIF_FILTRE || liste.indexOf(t) >= 0;
      var g = okB && okQ && okL;
      tr.style.display = g ? "" : "none";
      if (g) n++;
    });
    var say = $("uvSayac");
    if (say) say.textContent = n + " hisse";
  }

  /* ================= yıldızlar ================= */
  function yildizlariCiz() {
    var liste = aktifListe();
    tablo.querySelectorAll(".fav").forEach(function (b) {
      var on = liste.indexOf(b.getAttribute("data-t")) >= 0;
      b.textContent = on ? "★" : "☆";
      b.classList.toggle("on", on);
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("#uvTbl .fav");
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var t = b.getAttribute("data-t"), liste = aktifListe(), i = liste.indexOf(t);
    if (i >= 0) liste.splice(i, 1); else liste.push(t);
    kaydet();
  }, true);

  /* ================= Excel ================= */
  function excelAktar() {
    var ad = SECILI.size === 3 ? "tumu" : (SECILI.size === 1 ? (SECILI.has("TR") ? "turkiye" : (SECILI.has("BUY") ? "yuksek-buyume" : "yurtdisi")) : "secili");
    var head = Array.prototype.slice.call(tablo.querySelectorAll("thead th")).map(function (th) { return th.innerText.trim(); });
    var rows = Array.prototype.slice.call(tablo.querySelectorAll("tbody tr")).filter(function (r) { return r.offsetParent !== null; })
      .map(function (r) { return Array.prototype.slice.call(r.children).map(function (td) { return td.innerText.trim(); }); });
    var esc = function (v) { return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
    var xml = '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="' + ad + '"><Table>';
    xml += "<Row>" + head.map(function (h) { return '<Cell><Data ss:Type="String">' + esc(h) + "</Data></Cell>"; }).join("") + "</Row>";
    rows.forEach(function (r) { xml += "<Row>" + r.map(function (c) { return '<Cell><Data ss:Type="String">' + esc(c) + "</Data></Cell>"; }).join("") + "</Row>"; });
    xml += "</Table></Worksheet></Workbook>";
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([xml], { type: "application/vnd.ms-excel;charset=utf-8" }));
    a.download = "uzunvade-" + ad + ".xls";
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }

  /* ================= sütun seçici ================= */
  var TH = Array.prototype.slice.call(tablo.querySelectorAll("thead th"));
  var SKEY = "uv_sutun_sec_v1";
  function sutunUygula(vis) {
    TH.forEach(function (th, i) {
      th.style.display = vis[i] ? "" : "none";
      tablo.querySelectorAll("tbody tr").forEach(function (tr) {
        if (tr.children[i]) tr.children[i].style.display = vis[i] ? "" : "none";
      });
    });
    var panel = $("uvSutunPanel");
    if (panel) panel.querySelectorAll("input").forEach(function (cb, i) { cb.checked = !!vis[i]; });
  }
  function sutunDurum() {
    var vis = TH.map(function (th) { return th.getAttribute("data-def") === "1"; });
    try {
      var kayit = JSON.parse(localStorage.getItem(SKEY) || "null");
      if (Array.isArray(kayit) && kayit.length === TH.length) return kayit.map(Boolean);
    } catch (e) {}
    return vis;
  }
  function sutunPaneli() {
    var panel = $("uvSutunPanel");
    if (!panel) return;
    panel.innerHTML = TH.map(function (th, i) {
      var ad = th.innerText.trim().replace(/\s+/g, " ");
      return '<label style="display:flex;align-items:center;gap:5px;font-size:12px;color:#c4d2e6;cursor:pointer"><input type="checkbox" data-i="' + i + '"' + (th.style.display !== "none" ? " checked" : "") + '>' + ad + '</label>';
    }).join("") + '<label style="display:flex;align-items:center;gap:5px;font-size:12px;color:#93a4c0;cursor:pointer"><input type="checkbox" id="uvSutunHepsi">Tümünü göster</label>';
    panel.querySelectorAll('input[type="checkbox"]').forEach(function (cb) {
      cb.addEventListener("change", function () {
        var vis = TH.map(function (th) { return th.style.display !== "none"; });
        if (cb.id === "uvSutunHepsi") { vis = vis.map(function () { return cb.checked; }); }
        else { vis[Number(cb.getAttribute("data-i"))] = cb.checked; }
        try { localStorage.setItem(SKEY, JSON.stringify(vis)); } catch (e) {}
        sutunUygula(vis);
      });
    });
  }
  var sb = $("uvSutun");
  if (sb) sb.addEventListener("click", function () {
    var panel = $("uvSutunPanel");
    if (!panel) return;
    panel.style.display = panel.style.display === "none" ? "flex" : "none";
    if (panel.style.display === "flex") sutunPaneli();
  });

  /* ================= listeler paneli ================= */
  var panel = null;
  function panelKur() {
    if (panel) return;
    panel = document.createElement("div");
    panel.id = "uvListePanel";
    panel.style.cssText = "position:fixed;inset:0;z-index:300;background:rgba(4,8,16,.72);display:none;align-items:center;justify-content:center;padding:16px";
    panel.innerHTML = '<div style="width:min(520px,100%);background:#0e1a2d;border:1px solid #2a3f5f;border-radius:16px;padding:18px;box-shadow:0 24px 60px rgba(0,0,0,.55);color:#e8eefb;font-family:-apple-system,Segoe UI,Roboto,sans-serif">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px">' +
      '<b style="font-size:15px">İzleme listelerim</b><button type="button" id="uvLPKapat" style="background:none;border:0;color:#93a4c0;font-size:20px;cursor:pointer">×</button></div>' +
      '<div id="uvLPListe" style="display:flex;flex-direction:column;gap:6px;max-height:240px;overflow:auto;margin-bottom:12px"></div>' +
      '<div style="display:flex;gap:6px;margin-bottom:10px"><input id="uvLPAd" placeholder="Yeni liste adı…" style="flex:1;background:#0b1524;border:1px solid #2a3f5f;border-radius:9px;color:#e8eefb;padding:9px 10px;font-family:inherit">' +
      '<button type="button" id="uvLPEkle" style="background:#0ea5e9;border:1px solid #38bdf8;border-radius:9px;color:#04121f;font-weight:800;padding:9px 12px;cursor:pointer">Ekle</button></div>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;border-top:1px solid #1e2f4b;padding-top:10px">' +
      '<button type="button" id="uvLPFiltre" style="background:#132138;border:1px solid #2a3f5f;border-radius:9px;color:#dbe7f7;padding:8px 11px;cursor:pointer">Aktif listeyi filtrele</button>' +
      '<span id="uvLPDurum" style="font-size:11px;color:#7f93b2"></span></div></div>';
    document.body.appendChild(panel);
    $("uvLPKapat").onclick = function () { panel.style.display = "none"; };
    panel.addEventListener("click", function (e) { if (e.target === panel) panel.style.display = "none"; });
    $("uvLPEkle").onclick = function () {
      var ad = ($("uvLPAd").value || "").trim();
      if (!ad) return;
      if (model.listeler[ad]) { alert("Bu isimde liste var."); return; }
      model.listeler[ad] = [];
      model.aktif = ad;
      $("uvLPAd").value = "";
      kaydet(); tabloyuFiltrele();
      panel.style.display = "none";
    };
    $("uvLPFiltre").onclick = function () {
      AKTIF_FILTRE = !AKTIF_FILTRE;
      this.style.borderColor = AKTIF_FILTRE ? "#38bdf8" : "#2a3f5f";
      this.textContent = AKTIF_FILTRE ? "Tüm hisseleri göster" : "Aktif listeyi filtrele";
      tabloyuFiltrele();
    };
  }
  function panelleriCiz() {
    if (!panel) return;
    var el = $("uvLPListe");
    if (!el) return;
    el.innerHTML = Object.keys(model.listeler).map(function (ad) {
      var sec = ad === model.aktif;
      return '<div style="display:flex;align-items:center;gap:8px;padding:8px;border:1px solid ' + (sec ? "#38bdf8" : "#1e2f4b") + ';border-radius:9px;background:' + (sec ? "rgba(56,189,248,.1)" : "#0b1524") + '">' +
        '<button type="button" data-sec="' + ad.replace(/"/g, "&quot;") + '" style="flex:1;text-align:left;background:none;border:0;color:#e8eefb;font-weight:700;cursor:pointer;font-family:inherit">' + ad.replace(/</g, "&lt;") + ' <span style="color:#7f93b2;font-weight:500;font-size:11px">(' + model.listeler[ad].length + ')</span></button>' +
        '<button type="button" data-ad="' + ad.replace(/"/g, "&quot;") + '" title="Yeniden adlandır" style="background:none;border:0;color:#93a4c0;cursor:pointer">✎</button>' +
        (Object.keys(model.listeler).length > 1 ? '<button type="button" data-sil="' + ad.replace(/"/g, "&quot;") + '" title="Sil" style="background:none;border:0;color:#f87171;cursor:pointer">🗑</button>' : '') +
        '</div>';
    }).join("");
    el.querySelectorAll("[data-sec]").forEach(function (b) {
      b.onclick = function () { model.aktif = b.getAttribute("data-sec"); kaydet(); tabloyuFiltrele(); };
    });
    el.querySelectorAll("[data-ad]").forEach(function (b) {
      b.onclick = function () {
        var eski = b.getAttribute("data-ad");
        var yeni = prompt("Liste adı:", eski);
        if (!yeni || !yeni.trim() || yeni === eski) return;
        yeni = yeni.trim();
        if (model.listeler[yeni]) { alert("Bu isimde liste var."); return; }
        model.listeler[yeni] = model.listeler[eski];
        delete model.listeler[eski];
        if (model.aktif === eski) model.aktif = yeni;
        kaydet(); tabloyuFiltrele();
      };
    });
    el.querySelectorAll("[data-sil]").forEach(function (b) {
      b.onclick = function () {
        var ad = b.getAttribute("data-sil");
        if (!confirm('"' + ad + '" listesi silinsin mi?')) return;
        delete model.listeler[ad];
        if (model.aktif === ad) model.aktif = Object.keys(model.listeler)[0];
        kaydet(); tabloyuFiltrele();
      };
    });
    var durum = $("uvLPDurum");
    if (durum) durum.textContent = bulutDurum === "kaydedildi" ? "Hesaba kaydedildi ✓" : (bulutDurum === "kaydediliyor" ? "Kaydediliyor…" : (bulutDurum === "hata" ? "Hesaba kaydedilemedi — yerel" : "Yerel kayıt"));
    var ust = $("uvListe");
    if (ust) ust.textContent = "★ " + model.aktif;
  }

  /* ================= başlat ================= */
  var ara = $("uvAra");
  if (ara) ara.addEventListener("input", tabloyuFiltrele);
  function bolgeButonlariniCiz() {
    document.querySelectorAll("[data-uv-b]").forEach(function (x) {
      var k = x.getAttribute("data-uv-b");
      var on = k === "ALL" ? SECILI.size === 3 : SECILI.has(k);
      x.classList.toggle("on", on);
    });
  }
  document.querySelectorAll("[data-uv-b]").forEach(function (b) {
    b.addEventListener("click", function () {
      var k = b.getAttribute("data-uv-b");
      if (k === "ALL") {
        if (SECILI.size === 3) { SECILI = new Set(); } else { SECILI = new Set(["YD", "TR", "BUY"]); }
      } else {
        if (SECILI.has(k)) SECILI.delete(k); else SECILI.add(k);
        if (SECILI.size === 0) SECILI = new Set(["YD", "TR", "BUY"]);
      }
      bolgeButonlariniCiz();
      tabloyuFiltrele();
    });
  });
  var ex = $("uvExcel"); if (ex) ex.addEventListener("click", excelAktar);
  // tam ekran
  var uvBolum = $("uvBolum");
  if (uvBolum && !document.getElementById("uvTamStil")) {
    var st = document.createElement("style"); st.id = "uvTamStil";
    st.textContent = "#uvBolum.uv-tam{position:fixed;inset:0;z-index:400;background:#070c16;padding:14px;display:flex;flex-direction:column;overflow:hidden}" +
      "#uvBolum.uv-tam .uv-sar{flex:1;min-height:0;overflow:auto;scrollbar-width:none}" +
      "#uvBolum.uv-tam .uv-sar::-webkit-scrollbar{display:none}" +
      "body.uv-tam-kilit{overflow:hidden !important}";
    document.head.appendChild(st);
    var tb = $("uvTam");
    if (tb) tb.addEventListener("click", function () {
      var acik = uvBolum.classList.toggle("uv-tam");
      document.body.classList.toggle("uv-tam-kilit", acik);
      tb.textContent = acik ? "✕ Tam ekrandan çık" : "⛶ Tam ekran";
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && uvBolum.classList.contains("uv-tam")) {
        uvBolum.classList.remove("uv-tam"); document.body.classList.remove("uv-tam-kilit");
        var b = $("uvTam"); if (b) b.textContent = "⛶ Tam ekran";
      }
    });
  }
  var lb = $("uvListe");
  if (lb) lb.addEventListener("click", function () { panelKur(); panel.style.display = "flex"; panelleriCiz(); });
  // URL bolge desteği
  try {
    var mm = /[?&]bolge=([a-z,]+)/.exec(location.search);
    if (mm) {
      var harita = { "tr": "TR", "buyume": "BUY", "yd": "YD" };
      var sec = new Set();
      mm[1].split(",").forEach(function (x) { if (harita[x]) sec.add(harita[x]); });
      if (sec.size) SECILI = sec;
      bolgeButonlariniCiz();
    }
  } catch (e) {}
  bolgeButonlariniCiz();
  sutunUygula(sutunDurum());
  yildizlariCiz();
  tabloyuFiltrele();
  bulutYukle();
})();
