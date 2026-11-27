/* Endeksler — grafik hover etkileşimi + satır seçince grafiğe yumuşak kaydırma */
(function () {
  "use strict";

  function basla() {
    const cv = document.getElementById("grafik");
    if (!cv) return;
    const panel = cv.closest(".panel");
    if (panel) panel.style.position = "relative";

    const overlay = document.createElement("canvas");
    overlay.setAttribute("aria-hidden", "true");
    overlay.style.cssText = "position:absolute;pointer-events:none;z-index:3;left:0;top:0;display:none";
    if (panel) panel.appendChild(overlay);

    const tip = document.createElement("div");
    tip.id = "grafikTip";
    tip.style.cssText = "position:fixed;z-index:9999;display:none;pointer-events:none;background:#0b1424;" +
      "border:1px solid #2a3f5f;border-radius:9px;padding:8px 10px;color:#e8eefb;font:12px/1.5 -apple-system,Segoe UI,Roboto,sans-serif;" +
      "box-shadow:0 10px 28px rgba(0,0,0,.55);min-width:150px";
    document.body.appendChild(tip);

    function boyutla() {
      const r = cv.getBoundingClientRect();
      if (!panel) return;
      const pr = panel.getBoundingClientRect();
      overlay.style.left = (r.left - pr.left) + "px";
      overlay.style.top = (r.top - pr.top) + "px";
      overlay.style.width = r.width + "px";
      overlay.style.height = r.height + "px";
      const dpr = window.devicePixelRatio || 1;
      overlay.width = Math.max(1, Math.round(r.width * dpr));
      overlay.height = Math.max(1, Math.round(r.height * dpr));
      overlay.style.display = "none";
    }

    function veriAl() {
      try {
        if (typeof VERI === "undefined" || !VERI || !VERI.endeksler) return null;
        const e = VERI.endeksler.find(x => x.kod === SECILI) || VERI.endeksler[0];
        return e || null;
      } catch (e) { return null; }
    }

    function ciz(evt) {
      const e = veriAl();
      if (!e || !e.seri || e.seri.length < 2) return;
      const r = cv.getBoundingClientRect();
      const w = r.width, h = r.height;
      const pad = { l: 8, r: 56, t: 10, b: 18 };
      if (evt.clientX < r.left || evt.clientX > r.right || evt.clientY < r.top || evt.clientY > r.bottom) {
        overlay.style.display = "none"; tip.style.display = "none"; return;
      }
      const tam = e.seri; let seri = tam;
      try { if (typeof ARALIK !== 'undefined' && ARALIK > 0) seri = tam.slice(-ARALIK); } catch (e) {}
      const fiyatlar = seri.map(x => x[4]);
      const ma = (n) => fiyatlar.map((_, i) => i < n - 1 ? null : fiyatlar.slice(i - n + 1, i + 1).reduce((a, b) => a + b, 0) / n);
      const ma50 = ma(50), ma200 = ma(200);
      const tum = [...fiyatlar, ...ma50.filter(Boolean), ...ma200.filter(Boolean)];
      const min = Math.min(...tum), max = Math.max(...tum), rg = (max - min) || 1;
      const X = i => pad.l + (i / (seri.length - 1)) * (w - pad.l - pad.r);
      const Y = v => pad.t + (1 - (v - min) / rg) * (h - pad.t - pad.b);
      const x = evt.clientX - r.left;
      let i = Math.round(((x - pad.l) / (w - pad.l - pad.r)) * (seri.length - 1));
      i = Math.max(0, Math.min(seri.length - 1, i));
      const bar = seri[i];
      if (!bar) return;
      const kapanis = bar[4];
      const onceki = i > 0 ? seri[i - 1][4] : null;
      const gunluk = onceki ? (kapanis / onceki - 1) * 100 : null;

      const dpr = window.devicePixelRatio || 1;
      overlay.width = Math.round(w * dpr); overlay.height = Math.round(h * dpr);
      overlay.style.display = "block";
      const ctx = overlay.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(148,163,184,.45)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(X(i), pad.t); ctx.lineTo(X(i), h - pad.b); ctx.stroke();
      const y = Y(kapanis);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath(); ctx.arc(X(i), y, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0b1424"; ctx.strokeStyle = "#38bdf8";
      ctx.beginPath(); ctx.arc(X(i), y, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      let tarih = String(bar[0] || "");
      try { tarih = new Date(tarih + "T00:00:00").toLocaleDateString("tr-TR", { day: "2-digit", month: "short", year: "numeric" }); } catch (e) {}
      const f = v => v == null ? "—" : Number(v).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const ma50v = ma50[i] == null ? "—" : f(ma50[i]);
      const ma200v = ma200[i] == null ? "—" : f(ma200[i]);
      const renk = gunluk == null ? "#94a3b8" : gunluk > 0 ? "#34d399" : gunluk < 0 ? "#f87171" : "#94a3b8";
      tip.innerHTML = '<div style="font-weight:800;font-size:12px;margin-bottom:3px">' + e.ad + "</div>" +
        '<div style="color:#7dd3fc;margin-bottom:4px">' + tarih + "</div>" +
        '<div style="display:flex;justify-content:space-between;gap:12px"><span style="color:#94a3b8">Kapanış</span><b>' + f(kapanis) + "</b></div>" +
        '<div style="display:flex;justify-content:space-between;gap:12px"><span style="color:#94a3b8">Günlük</span><b style="color:' + renk + '">' + (gunluk == null ? "—" : (gunluk > 0 ? "+" : "") + gunluk.toFixed(2).replace(".", ",") + "%") + "</b></div>" +
        '<div style="display:flex;justify-content:space-between;gap:12px"><span style="color:#94a3b8">MA50</span><b>' + ma50v + "</b></div>" +
        '<div style="display:flex;justify-content:space-between;gap:12px"><span style="color:#94a3b8">MA200</span><b>' + ma200v + "</b></div>";
      tip.style.display = "block";
      const tw = tip.offsetWidth || 170, th = tip.offsetHeight || 110;
      let tx = evt.clientX + 16, ty = evt.clientY + 14;
      if (tx + tw > window.innerWidth - 10) tx = evt.clientX - tw - 14;
      if (ty + th > window.innerHeight - 10) ty = evt.clientY - th - 12;
      tip.style.left = tx + "px"; tip.style.top = ty + "px";
    }

    cv.addEventListener("mousemove", ciz);
    cv.addEventListener("mouseleave", function () {
      overlay.style.display = "none"; tip.style.display = "none";
    });
    window.addEventListener("resize", function () {
      overlay.style.display = "none"; tip.style.display = "none"; boyutla();
    });
    boyutla();
    setTimeout(boyutla, 500);

    // tablodan seçim yapınca grafiğe dön
    document.addEventListener("click", function (ev) {
      const tr = ev.target.closest("#tbl tbody tr");
      if (!tr) return;
      setTimeout(function () {
        if (!panel) return;
        const r = panel.getBoundingClientRect();
        if (r.top < -20 || r.bottom > window.innerHeight) {
          panel.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 80);
    }, true);

    // canvas üstüne tıklayınca da tooltip kalsın
    cv.addEventListener("click", ciz);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", basla);
  else basla();
})();
