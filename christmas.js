/* Коледен слой – автоматично от 1 декември до 6 януари.
   Тест: добави ?xmas=on или ?xmas=off в адреса. */
(function () {
  var q = new URLSearchParams(location.search).get("xmas");
  var now = new Date(), m = now.getMonth() + 1, d = now.getDate();
  var season = m === 12 || (m === 1 && d <= 6);
  if (q === "off" || (!season && q !== "on")) return;

  document.documentElement.classList.add("xmas");

  var bar = document.createElement("div");
  bar.className = "xmas-bar";
  var a = document.createElement("span");
  a.textContent = "Весела Коледа и Честита Нова година!";
  var sep = document.createElement("span");
  sep.className = "xmas-sep";
  sep.textContent = "·";
  var b = document.createElement("span");
  b.className = "xmas-sub";
  b.textContent = "Екипът на Стиви";
  bar.append(a, sep, b);
  document.body.prepend(bar);

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var cv = document.createElement("canvas");
  cv.className = "xmas-snow";
  cv.setAttribute("aria-hidden", "true");
  document.body.append(cv);
  var ctx = cv.getContext("2d");
  var w, h, flakes = [], running = true, raf = 0, resizeT;

  function make(randomY) {
    return {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : -10,
      r: 1.2 + Math.random() * 2.4,
      vy: 0.4 + Math.random() * 0.9,
      vx: (Math.random() - 0.5) * 0.4,
      ph: Math.random() * 6.28
    };
  }

  function size() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    cv.width = w * dpr;
    cv.height = h * dpr;
    cv.style.width = w + "px";
    cv.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.min(w < 700 ? 35 : 70, Math.round(w / 16));
    while (flakes.length < n) flakes.push(make(true));
    flakes.length = n;
  }

  function tick(t) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(235, 244, 255, .95)";
    ctx.strokeStyle = "rgba(110, 140, 185, .5)";
    ctx.lineWidth = 0.8;
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy;
      f.x += f.vx + Math.sin(t / 1500 + f.ph) * 0.3;
      if (f.y > h + 6) { flakes[i] = f = make(false); }
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, 6.283);
      ctx.fill();
      ctx.stroke();
    }
    raf = requestAnimationFrame(tick);
  }

  function start() { if (!raf && running && !document.hidden) raf = requestAnimationFrame(tick); }
  function stop() { cancelAnimationFrame(raf); raf = 0; }

  size();
  start();

  window.addEventListener("resize", function () {
    clearTimeout(resizeT);
    resizeT = setTimeout(size, 150);
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop(); else start();
  });

  var btn = document.createElement("button");
  btn.className = "xmas-toggle";
  btn.type = "button";
  btn.textContent = "❄";
  btn.setAttribute("aria-label", "Включи или изключи снега");
  btn.setAttribute("aria-pressed", "true");
  btn.addEventListener("click", function () {
    running = !running;
    btn.setAttribute("aria-pressed", String(running));
    if (running) { cv.style.display = ""; start(); }
    else { stop(); cv.style.display = "none"; }
  });
  document.body.append(btn);
})();
