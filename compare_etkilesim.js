/* Karşılaştır — performans grafiği ve radar için hover/crosshair katmanı */
(function () {
  "use strict";
  function basla() {
    const ana = document.getElementById("grafik");
    const radar = document.getElementById("radar");
    if (!ana && !radar) return;

    const stil = document.createElement("style");
    stil.textContent =
      "#karsTip{position:fixed;z-index:9999;display:none;pointer-events:none;background:#0b1424;border:1px solid #2a3f5f;" +
      "border-radius:9px;padding:8px 10px;color:#e8eefb;font:12px/1.5 -apple-system,Segoe UI,Roboto,sans-serif;" +
      "box-shadow:0 10px 28px rgba(0,0,0,.55);min-width:170px}" +
      "#karsTip .r{display:flex;justify-content:space-between;gap:12px}" +
      "#karsTip .r span{color:#94a3b8}";
    document.head.appendChild(stil);
    const tip = document.createElement("div");
    tip.id = "karsTip";
    document.body.appendChild(tip);

    function overlayFor(cv) {
      if (!cv || !cv.parentElement) return null;
      if (cv._karsOverlay) return cv._karsOverlay;
      const ov = document.createElement("canvas");
      ov.setAttribute("aria-hidden", "true");
      ov.style.cssText = "position:absolute;pointer-events:none;z-index:3;left:0;top:0;display:none";
      cv.parentElement.style.position = "relative";
      cv.parentElement.appendChild(ov);
      cv._karsOverlay = ov;
      return ov;
    }
    function sync(cv, ov) {
      if (!cv || !ov) return null;
      const r = cv.getBoundingClientRect(), p = cv.parentElement.getBoundingClientRect();
      ov.style.left = (r.left - p.left) + "px";
      ov.style.top = (r.top - p.top) + "px";
      ov.style.width = r.width + "px";
      ov.style.height = r.height + "px";
      const dpr = window.devicePixelRatio || 1;
      ov.width = Math.max(1, Math.round(r.width * dpr));
      ov.height = Math.max(1, Math.round(r.height * dpr));
      return { w: r.width, h: r.height, dpr };
    }
    const fmt = v => v == null ? "—" : Number(v).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const yuzde = v => v == null ? "—" : (v > 0 ? "+" : "") + Number(v).toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "%";

    /* ---------- performans grafiği ---------- */
    function anaHover(evt) {
      let VV, TT, RR;
      try { VV = VERI; TT = TF; RR = RENK; } catch (e) { return; }
      if (!VV || !VV.length) return;
      const ov = overlayFor(ana);
      const geo = sync(ana, ov);
      if (!geo) return;
      const W = geo.w, HI = geo.h, dpr = geo.dpr;
      const sol = 6, sag = 46;
      const kes = a => (typeof TT !== "undefined" && TT > 0) ? a.slice(-TT) : a;
      const seriler = VV.map(d => { const b = kes(d.bars).map(x => x.c); const ilk = b[0]; return b.map(v => v / ilk * 100); });
      const n = seriler[0].length;
      const hepsi = seriler.flat();
      let lo = Math.min(...hepsi), hi = Math.max(...hepsi);
      const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
      const X = i => sol + i * (W - sol - sag) / (n - 1);
      const Y = v => HI - 18 - (v - lo) / (hi - lo) * (HI - 36);
      const r = ana.getBoundingClientRect();
      if (evt.clientX < r.left || evt.clientX > r.right || evt.clientY < r.top || evt.clientY > r.bottom) { ov.style.display = "none"; tip.style.display = "none"; return; }
      const x = evt.clientX - r.left;
      let i = Math.round((x - sol) / ((W - sol - sag) / (n - 1)));
      i = Math.max(0, Math.min(n - 1, i));
      const ctx = ov.getContext("2d");
      ov.width = Math.round(W * dpr); ov.height = Math.round(HI * dpr);
      ov.style.display = "block";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, HI);
      ctx.strokeStyle = "rgba(148,163,184,.45)"; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(X(i), 0); ctx.lineTo(X(i), HI); ctx.stroke(); ctx.setLineDash([]);
      seriler.forEach((s, k) => {
        const renk = (RR && RR[k % RR.length]) || ["#38bdf8", "#f59e0b", "#a78bfa", "#34d399"][k % 4];
        ctx.fillStyle = renk;
        ctx.beginPath(); ctx.arc(X(i), Y(s[i]), 3.5, 0, Math.PI * 2); ctx.fill();
      });
      const bars = kes(VV[0].bars);
      const tarih = bars[i] ? String(bars[i].d) : "";
      tip.innerHTML = '<div style="font-weight:800;margin-bottom:4px">' + tarih + "</div>" +
        VV.map((d, k) => {
          const renk = (RR && RR[k % RR.length]) || ["#38bdf8", "#f59e0b", "#a78bfa", "#34d399"][k % 4];
          const getiri = seriler[k][i] - 100;
          return '<div class="r"><span><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:' + renk + ';margin-right:5px"></i>' + d.ticker + "</span><b>" + yuzde(getiri) + "</b></div>";
        }).join("");
      tip.style.display = "block";
      const tw = tip.offsetWidth || 170, th = tip.offsetHeight || 110;
      let tx = evt.clientX + 16, ty = evt.clientY + 14;
      if (tx + tw > window.innerWidth - 10) tx = evt.clientX - tw - 14;
      if (ty + th > window.innerHeight - 10) ty = evt.clientY - th - 12;
      tip.style.left = tx + "px"; tip.style.top = ty + "px";
    }

    if (ana) {
      ana.addEventListener("mousemove", anaHover);
      ana.addEventListener("mouseleave", function () {
        const ov = ana._karsOverlay; if (ov) ov.style.display = "none";
        tip.style.display = "none";
      });
    }

    /* ---------- radar hover: en yakın eksen ---------- */
    const EKSEN = ["Trend", "RSI", "52H konum", "Düşük vol.", "Trend gücü"];
    function radarSkor(d) {
      const f = +d.fiyat || 0, m50 = +d.ma50 || 0, m200 = +d.ma200 || 0;
      const rsi = +d.rsi || 50, h = +d["52h"] || 0, l = +d["52l"] || 0, atr = +d.atr || 0;
      const trend = (f > m50 ? 50 : 0) + (m50 > m200 ? 50 : 0);
      const konum = (h > l && f) ? Math.max(0, Math.min(100, (f - l) / (h - l) * 100)) : 50;
      const atrYuzde = f ? (atr / f) * 100 : 5;
      const dusukVol = Math.max(0, Math.min(100, 100 - atrYuzde * 12));
      const trendGuc = m200 ? Math.max(0, Math.min(100, 50 + (f / m200 - 1) * 250)) : 50;
      return [trend, Math.max(0, Math.min(100, rsi)), konum, dusukVol, trendGuc];
    }
    function radarHover(evt) {
      let VV, RR;
      try { VV = VERI; RR = RENK; } catch (e) { return; }
      if (!VV || !VV.length) return;
      const ov = overlayFor(radar);
      const geo = sync(radar, ov);
      if (!geo) return;
      const G = geo.w, Y = geo.h, dpr = geo.dpr;
      const cx = G / 2, cy = Y / 2 + 6, R = Math.min(G, Y) * 0.34;
      const r = radar.getBoundingClientRect();
      const dx = evt.clientX - r.left - cx, dy = evt.clientY - r.top - cy;
      if (Math.hypot(dx, dy) > R * 1.35) { ov.style.display = "none"; tip.style.display = "none"; return; }
      let aci = Math.atan2(dy, dx) + Math.PI / 2;
      if (aci < 0) aci += Math.PI * 2;
      const idx = Math.round(aci / (Math.PI * 2 / EKSEN.length)) % EKSEN.length;
      const a = -Math.PI / 2 + idx * 2 * Math.PI / EKSEN.length;
      const ctx = ov.getContext("2d");
      ov.width = Math.round(G * dpr); ov.height = Math.round(Y * dpr);
      ov.style.display = "block";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, G, Y);
      ctx.strokeStyle = "rgba(56,189,248,.5)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.stroke();
      ctx.fillStyle = "rgba(56,189,248,.85)";
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 3.5, 0, Math.PI * 2); ctx.fill();
      tip.innerHTML = '<div style="font-weight:800;margin-bottom:4px">' + EKSEN[idx] + "</div>" +
        VV.map((d, k) => {
          const renk = (RR && RR[k % RR.length]) || ["#38bdf8", "#f59e0b", "#a78bfa", "#34d399"][k % 4];
          const v = radarSkor(d)[idx];
          return '<div class="r"><span><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:' + renk + ';margin-right:5px"></i>' + d.ticker + "</span><b>" + Number(v).toFixed(0) + " / 100</b></div>";
        }).join("");
      tip.style.display = "block";
      const tw = tip.offsetWidth || 180, th = tip.offsetHeight || 110;
      let tx = evt.clientX + 16, ty = evt.clientY + 14;
      if (tx + tw > window.innerWidth - 10) tx = evt.clientX - tw - 14;
      if (ty + th > window.innerHeight - 10) ty = evt.clientY - th - 12;
      tip.style.left = tx + "px"; tip.style.top = ty + "px";
    }

    if (radar) {
      radar.addEventListener("mousemove", radarHover);
      radar.addEventListener("mouseleave", function () {
        const ov = radar._karsOverlay; if (ov) ov.style.display = "none";
        tip.style.display = "none";
      });
    }
    window.addEventListener("resize", function () {
      [ana, radar].forEach(cv => { if (cv && cv._karsOverlay) cv._karsOverlay.style.display = "none"; });
      tip.style.display = "none";
    });
    // grafik yeniden çizildiğinde overlay boyutları güncel kalsın
    setInterval(function () {
      [ana, radar].forEach(cv => { if (cv && cv._karsOverlay) sync(cv, cv._karsOverlay); });
    }, 1200);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", basla);
  else basla();
})();
