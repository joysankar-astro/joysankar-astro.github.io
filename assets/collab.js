// Collaboration globe: lines from Warsaw to every institute on my OpenAlex works.
// Data: assets/collab-data.js (rebuilt by tools/collab.py from OpenAlex).
(function () {
  var D = window.COLLAB, W = window.WORLD, box = document.getElementById("collab");
  if (!box || !D || !W || !window.d3 || !window.topojson) { if (box) box.hidden = true; return; }

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cv = box.querySelector("canvas"), ctx = cv.getContext("2d");
  var tip = box.querySelector(".ctip");
  var land = topojson.feature(W, W.objects.countries).features;
  var borders = topojson.mesh(W, W.objects.countries, function (a, b) { return a !== b; });
  var sphere = { type: "Sphere" }, grat = d3.geoGraticule10();
  var home = [D.home.lon, D.home.lat];
  var maxC = 0, k;
  for (k in D.countries) maxC = Math.max(maxC, D.countries[k]);
  var places = D.cities || D.institutions;
  var maxN = places.reduce(function (m, i) { return Math.max(m, i.n); }, 1);
  var pts = places.map(function (i, j) {
    return { d: i, p: [i.lon, i.lat], ip: d3.geoInterpolate(home, [i.lon, i.lat]), off: (j * 0.618) % 1 };
  });

  var proj = d3.geoOrthographic().clipAngle(90).precision(0.4);
  var path = d3.geoPath(proj, ctx);
  var rot = [-35, -38], target = null;  // start over Europe, tilted so India and Africa sit lower
  var size = 0, dpr = 1;
  var C = {};

  function readColors() {
    var s = getComputedStyle(document.documentElement);
    ["--bg", "--ink", "--soft", "--faint", "--rule", "--green", "--orange"].forEach(function (v) {
      C[v.slice(2)] = s.getPropertyValue(v).trim();
    });
  }

  function resize() {
    var w = cv.parentNode.clientWidth;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    size = w;
    cv.width = w * dpr; cv.height = w * dpr;
    cv.style.height = w + "px";
    proj.translate([w / 2, w / 2]).scale(w / 2 - 2);
    draw(performance.now());
  }

  function visible(p) {
    return d3.geoDistance(p, [-rot[0], -rot[1]]) < Math.PI / 2 - 0.02;
  }

  function draw(t) {
    proj.rotate(rot);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    // ocean and graticule
    ctx.beginPath(); path(sphere);
    ctx.fillStyle = C.green; ctx.globalAlpha = 0.05; ctx.fill(); ctx.globalAlpha = 1;
    ctx.beginPath(); path(grat);
    ctx.strokeStyle = C.rule; ctx.lineWidth = 0.6; ctx.stroke();

    // land, shaded by number of joint works
    land.forEach(function (f) {
      var n = D.countries[f.id] || 0;
      ctx.beginPath(); path(f);
      if (n) { ctx.fillStyle = C.green; ctx.globalAlpha = 0.28 + 0.6 * n / maxC; }
      else { ctx.fillStyle = C.faint; ctx.globalAlpha = 0.22; }
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.beginPath(); path(borders);
    ctx.strokeStyle = C.bg; ctx.lineWidth = 0.5; ctx.stroke();

    // great-circle lines from Warsaw
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = C.orange;
    pts.forEach(function (q) {
      ctx.globalAlpha = 0.12 + 0.4 * q.d.n / maxN;
      ctx.beginPath(); path({ type: "LineString", coordinates: [home, q.p] }); ctx.stroke();
    });

    // a small light travelling along each line
    if (!reduce) {
      ctx.fillStyle = C.orange;
      pts.forEach(function (q) {
        var f = (t / 5200 + q.off) % 1, g = q.ip(f);
        if (!visible(g)) return;
        var xy = proj(g);
        ctx.globalAlpha = Math.sin(Math.PI * f) * 0.9;
        ctx.beginPath(); ctx.arc(xy[0], xy[1], 1.4, 0, 7); ctx.fill();
      });
    }

    // institutes
    ctx.globalAlpha = 1;
    pts.forEach(function (q) {
      if (!visible(q.p)) { q.xy = null; return; }
      q.xy = proj(q.p);
      ctx.beginPath(); ctx.arc(q.xy[0], q.xy[1], 1.3 + 1.1 * Math.sqrt(q.d.n), 0, 7);
      ctx.fillStyle = C.orange; ctx.globalAlpha = 0.85; ctx.fill();
      ctx.globalAlpha = 1; ctx.strokeStyle = C.bg; ctx.lineWidth = 0.6; ctx.stroke();
    });

    // Warsaw, with a slow pulse
    if (visible(home)) {
      var h = proj(home);
      if (!reduce) {
        var ph = (t / 2400) % 1;
        ctx.beginPath(); ctx.arc(h[0], h[1], 4 + 14 * ph, 0, 7);
        ctx.strokeStyle = C.green; ctx.globalAlpha = 1 - ph; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.beginPath(); ctx.arc(h[0], h[1], 5, 0, 7);
      ctx.fillStyle = C.green; ctx.fill();
      ctx.strokeStyle = C.bg; ctx.lineWidth = 1.5; ctx.stroke();
    }

    // rim
    ctx.beginPath(); path(sphere);
    ctx.strokeStyle = C.faint; ctx.globalAlpha = 0.6; ctx.lineWidth = 1; ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // ---- motion: slow spin, drag to turn, click a country to fly there ----
  var running = false, last = 0, dragging = null, hold = 0;

  function frame(t) {
    if (!running) return;
    var dt = Math.min(t - last, 50); last = t;
    if (target) {
      var dl = ((target[0] - rot[0] + 540) % 360) - 180;
      rot[0] += dl * 0.08; rot[1] += (target[1] - rot[1]) * 0.08;
      if (Math.abs(dl) < 0.2 && Math.abs(target[1] - rot[1]) < 0.2) { target = null; hold = t + 4000; }
    } else if (!dragging && !reduce && t > hold) {
      rot[0] = (rot[0] + dt * 0.006) % 360;
    }
    draw(t);
    requestAnimationFrame(frame);
  }
  function start() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  function stop() { running = false; }

  cv.addEventListener("pointerdown", function (e) {
    dragging = { x: e.clientX, y: e.clientY, r: rot.slice() };
    target = null;
    cv.setPointerCapture(e.pointerId);
    start();
  });
  cv.addEventListener("pointermove", function (e) {
    if (dragging) {
      var s = 90 / (size / 2);
      rot[0] = dragging.r[0] + (e.clientX - dragging.x) * s;
      rot[1] = Math.max(-75, Math.min(75, dragging.r[1] - (e.clientY - dragging.y) * s));
      if (!running) draw(performance.now());
      tip.hidden = true;
      return;
    }
    hover(e);
  });
  function endDrag() { if (dragging) { dragging = null; hold = performance.now() + 3000; } }
  cv.addEventListener("pointerup", function (e) { var d = dragging; endDrag(); if (d && Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) < 4) hover(e); });
  cv.addEventListener("pointercancel", endDrag);
  cv.addEventListener("pointerleave", function () { tip.hidden = true; });

  function hover(e) {
    var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    var best = null, bd = 12 * 12;
    pts.forEach(function (q) {
      if (!q.xy) return;
      var d = (q.xy[0] - x) * (q.xy[0] - x) + (q.xy[1] - y) * (q.xy[1] - y);
      if (d < bd) { bd = d; best = q; }
    });
    var hp = visible(home) && proj(home);
    if (hp && (hp[0] - x) * (hp[0] - x) + (hp[1] - y) * (hp[1] - y) < 100) {
      return showTip(x, y, "<b>" + D.home.name + "</b><br>home institute");
    }
    if (!best) { tip.hidden = true; cv.style.cursor = "grab"; return; }
    cv.style.cursor = "pointer";
    hold = performance.now() + 2500;
    var d = best.d, list = d.insts || [d.name], more = list.length > 4 ? "<br>and " + (list.length - 4) + " more" : "";
    showTip(x, y, "<b>" + esc(d.city || list[0]) + ", " + cname(d.cc) + "</b> &middot; " + d.n + (d.n > 1 ? " works" : " work") +
      "<br><span>" + list.slice(0, 4).map(esc).join("<br>") + more + "</span>");
  }
  function showTip(x, y, html) {
    tip.innerHTML = html; tip.hidden = false;
    var w = tip.offsetWidth;
    tip.style.left = Math.max(0, Math.min(size - w, x - w / 2)) + "px";
    tip.style.top = (y - tip.offsetHeight - 12) + "px";
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  var names = window.Intl && Intl.DisplayNames ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
  function cname(cc) { try { return names ? names.of(cc) : cc; } catch (e) { return cc; } }

  // ---- side panel: totals and the top countries ----
  box.querySelector(".cstats").innerHTML =
    "<span><b>" + D.papers + "</b> works</span> &middot; <span><b>" + (D.institutions.length + 1) + "</b> institutes</span> &middot; <span><b>" +
    Object.keys(D.countries).length + "</b> countries</span>";
  var list = box.querySelector(".ctry"), cc = Object.keys(D.countries), top = cc.slice(0, 8);
  top.forEach(function (c) {
    var li = document.createElement("li"), b = document.createElement("button");
    b.type = "button";
    b.innerHTML = "<span>" + esc(cname(c)) + "</span><i style=\"width:" + (100 * D.countries[c] / maxC) + "%\"></i><em>" + D.countries[c] + "</em>";
    b.addEventListener("click", function () {
      var f = land.filter(function (g) { return g.id === c; })[0];
      if (!f) return;
      var ce = d3.geoCentroid(f);
      target = [-ce[0], Math.max(-75, Math.min(75, -ce[1]))];
      start();
    });
    li.appendChild(b); list.appendChild(li);
  });
  if (cc.length > top.length) {
    var more = document.createElement("li");
    more.className = "more";
    var rest = cc.slice(top.length).map(cname);
    more.textContent = "+ " + rest.length + " more countries";
    more.title = rest.join(", ");
    list.appendChild(more);
  }
  box.querySelector(".cupd").textContent = D.updated;

  // ---- lifecycle ----
  readColors();
  resize();
  window.addEventListener("resize", resize);
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { readColors(); draw(performance.now()); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) start(); else stop(); });
    }).observe(cv);
  } else start();
})();
