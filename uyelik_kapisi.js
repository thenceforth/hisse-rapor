/* Üyelik kapısı — Hisse Ekranı gelişmiş özellikleri yalnızca giriş yapanlara */
(function () {
  "use strict";
  var A = window.HT_UYELIK_AYAR || window.HT_AYAR || {};
  var KILITLI = ["uvExcel", "uvTam", "uvSutun", "uvListe"];
  var GETIRI_KOL = ["r1h", "r1a", "r1y", "p3y", "p5y"];
  var uye = false;

  function token() {
    try { var s = JSON.parse(localStorage.getItem("ht_oturum") || "null"); return s && s.access_token ? s.access_token : null; } catch (e) { return null; }
  }

  function stilEkle() {
    if (document.getElementById("uyelikKapiStil")) return;
    var st = document.createElement("style");
    st.id = "uyelikKapiStil";
    st.textContent = [
      ".uv-kilitli{position:relative;cursor:pointer}",
      ".uv-kilitli::after{content:'🔒';position:absolute;right:-3px;top:-4px;font-size:10px}",
      "#uvKapiBanner{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px;padding:10px 13px;",
      "  border:1px solid rgba(56,189,248,.3);background:linear-gradient(90deg,rgba(56,189,248,.1),rgba(52,211,153,.06));",
      "  border-radius:11px;font-size:12px;color:#cfe7ff}",
      "#uvKapiBanner b{color:#fff}",
      "#uvKapiBanner .btn-giris{margin-left:auto;background:linear-gradient(180deg,#38bdf8,#0ea5e9);color:#04121f;",
      "  font-weight:800;border-radius:8px;padding:7px 12px;text-decoration:none;white-space:nowrap}",
      "#uvKapiModal{position:fixed;inset:0;z-index:600;background:rgba(4,8,16,.72);display:none;align-items:center;justify-content:center;padding:16px}",
      "#uvKapiModal .kart{width:min(440px,100%);background:#0e1a2d;border:1px solid #2a3f5f;border-radius:16px;padding:22px;",
      "  text-align:center;color:#e8eefb;font-family:-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 24px 60px rgba(0,0,0,.55)}",
      "#uvKapiModal h3{margin:0 0 8px;font-size:17px}",
      "#uvKapiModal p{margin:0 0 14px;color:#93a4c0;font-size:12.5px;line-height:1.65}",
      ".uv-getiri-kilit{color:#7dd3fc;font-size:11px}",
      "@media(max-width:640px){#uvKapiBanner{font-size:11px}}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function modal() {
    var m = document.getElementById("uvKapiModal");
    if (m) return m;
    m = document.createElement("div");
    m.id = "uvKapiModal";
    m.innerHTML = '<div class="kart"><div style="font-size:34px;margin-bottom:6px">🔒</div>' +
      '<h3>Bu özellik üyelere özel</h3>' +
      '<p>Excel dışa aktarma, tam ekran, sütun seçici, çoklu izleme listeleri ve getiri verileri üyelere açık. Beta süresince üyelik ücretsiz.</p>' +
      '<a class="btn-giris" style="display:inline-block;background:linear-gradient(180deg,#38bdf8,#0ea5e9);color:#04121f;font-weight:800;border-radius:9px;padding:10px 18px;text-decoration:none" href="giris.html">Ücretsiz giriş / kayıt</a>' +
      '<div style="margin-top:12px"><button type="button" id="uvKapiKapat" style="background:none;border:0;color:#93a4c0;cursor:pointer;font-size:12px">Şimdi değil</button></div></div>';
    document.body.appendChild(m);
    m.addEventListener("click", function (e) { if (e.target === m) m.style.display = "none"; });
    m.querySelector("#uvKapiKapat").onclick = function () { m.style.display = "none"; };
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") m.style.display = "none"; });
    return m;
  }
  function kapıGöster() { modal().style.display = "flex"; }

  function banner() {
    var uv = document.getElementById("uvBolum");
    if (!uv || document.getElementById("uvKapiBanner")) return;
    var b = document.createElement("div");
    b.id = "uvKapiBanner";
    b.innerHTML = "<span>🔓 <b>Ücretsiz üye ol:</b> Excel, tam ekran, sütun seçici, çoklu izleme listeleri ve 1H–5Y getiri verileri açılır.</span>" +
      '<a class="btn-giris" href="giris.html">Giriş / kayıt</a>';
    var arac = uv.querySelector(".uv-arac");
    if (arac && arac.parentNode) arac.parentNode.insertBefore(b, arac.nextSibling);
    else uv.insertBefore(b, uv.firstChild);
  }

  function getiriKilitle() {
    if (uye) return;
    GETIRI_KOL.forEach(function (k) {
      var th = document.querySelector('#uvTbl thead th[data-col="' + k + '"]');
      if (th && !th.querySelector(".uv-kilit-ikon")) {
        var i = document.createElement("span");
        i.className = "uv-kilit-ikon uv-getiri-kilit"; i.textContent = " 🔒"; th.appendChild(i);
      }
      document.querySelectorAll('#uvTbl tbody td[data-k="' + k + '"], #uvTbl tbody td:nth-child(' + (0) + ')').forEach(function () {});
    });
    // hücreleri kilitle
    var idx = Array.prototype.slice.call(document.querySelectorAll("#uvTbl thead th")).map(function (th) { return th.getAttribute("data-col"); });
    document.querySelectorAll("#uvTbl tbody tr").forEach(function (tr) {
      GETIRI_KOL.forEach(function (k) {
        var i = idx.indexOf(k);
        if (i < 0) return;
        var td = tr.children[i];
        if (!td || td.getAttribute("data-kilitli") === "1") return;
        td.setAttribute("data-asil", td.innerHTML);
        td.setAttribute("data-kilitli", "1");
        td.innerHTML = '<span class="uv-getiri-kilit">🔒 üye</span>';
      });
    });
  }

  function kilitle() {
    stilEkle(); banner(); getiriKilitle();
    // ★ favori yıldızları da üyelere özel
    document.querySelectorAll("#uvTbl .fav").forEach(function (b) {
      b.classList.add("uv-kilitli");
      b.setAttribute("title", "Favoriler üyelere özel");
    });
    KILITLI.forEach(function (id) {
      var el = document.getElementById(id);
      if (el && !el.classList.contains("uv-kilitli")) el.classList.add("uv-kilitli");
    });
    document.addEventListener("click", function (e) {
      if (uye) return;
      var hedef = e.target.closest("#uvExcel, #uvTam, #uvSutun, #uvListe, #uvTbl .fav, #uvTbl thead th[data-col='r1h'], #uvTbl thead th[data-col='r1a'], #uvTbl thead th[data-col='r1y'], #uvTbl thead th[data-col='p3y'], #uvTbl thead th[data-col='p5y']");
      if (!hedef) return;
      e.preventDefault(); e.stopPropagation();
      kapıGöster();
    }, true);
  }

  function ac() {
    uye = true;
    var b = document.getElementById("uvKapiBanner"); if (b) b.remove();
    KILITLI.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.classList.remove("uv-kilitli");
    });
    document.querySelectorAll("#uvTbl tbody td[data-kilitli='1']").forEach(function (td) {
      td.innerHTML = td.getAttribute("data-asil") || "—"; td.removeAttribute("data-kilitli");
    });
    document.querySelectorAll(".uv-kilit-ikon").forEach(function (i) { i.remove(); });
    document.querySelectorAll("#uvTbl .fav").forEach(function (b) { b.classList.remove("uv-kilitli"); b.removeAttribute("title"); });
  }

  var t = token();
  if (!t || !A.SUPABASE_URL) { kilitle(); return; }
  fetch(String(A.SUPABASE_URL).replace(/\/$/, "") + "/auth/v1/user", {
    headers: { "apikey": A.SUPABASE_KEY, "Authorization": "Bearer " + t }
  }).then(function (r) {
    if (r.ok) { try { return r.json(); } catch (e) { return null; } }
    return null;
  }).then(function (u) {
    if (u && (u.email || u.id)) ac(); else kilitle();
  }).catch(function () { kilitle(); });
})();
