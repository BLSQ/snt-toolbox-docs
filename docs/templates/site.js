// SNT Toolbox documentation: theme toggle and the Home banner's hexagon map.
// The site works without this script: navigation is plain links and a CSS drawer, and the
// theme follows the system setting. An inline script in <head> applies a stored theme
// before first paint; this one runs after the page is parsed (defer).
(function () {
  "use strict";

  var root = document.documentElement;
  var systemDark = window.matchMedia("(prefers-color-scheme: dark)");
  var STORAGE_KEY = "snt-theme";

  // The theme in effect: the stored choice (data-theme), else the system setting.
  function effectiveTheme() {
    var chosen = root.getAttribute("data-theme");
    if (chosen === "light" || chosen === "dark") return chosen;
    return systemDark.matches ? "dark" : "light";
  }

  // Banner hexagon map: cells in five purple shades, fading in from the right
  // (from the bottom on narrow banners), drawn to the banner's size.
  var hexmap = document.querySelector(".hexmap");

  function drawHex() {
    if (!hexmap) return;
    var W = hexmap.clientWidth;
    var H = hexmap.clientHeight;
    if (!W || !H) return;
    var shades =
      effectiveTheme() === "dark"
        ? ["#3B2470", "#4E2E92", "#6A43B5", "#8C68D3", "#B597EA"]
        : ["#5530A0", "#7A4FCB", "#9670DA", "#B597EA", "#D7C6F5"];
    var narrow = W < 600;
    var r = narrow ? 16 : 22;
    var w = Math.sqrt(3) * r;
    var seed = 7;
    function rnd() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    var out = "";
    for (var row = -1; row * 1.5 * r < H + r * 2; row++) {
      var y = row * 1.5 * r;
      for (var col = -1; col * w < W + w; col++) {
        var x = col * w + (row % 2 ? w / 2 : 0);
        var fade = narrow ? (y - H * 0.55) / (H * 0.3) : (x - W * 0.38) / (W * 0.3);
        var v = Math.sin(x / 95) + Math.cos(y / 70 + x / 210) + rnd() * 0.9;
        if (fade <= 0 || rnd() > 0.92) continue;
        var k = Math.max(0, Math.min(4, Math.floor(((v + 2) / 4.9) * 5)));
        var pts = [];
        for (var i = 0; i < 6; i++) {
          var a = (Math.PI / 180) * (60 * i - 30);
          pts.push((x + (r - 1.5) * Math.cos(a)).toFixed(1) + "," + (y + (r - 1.5) * Math.sin(a)).toFixed(1));
        }
        out +=
          '<polygon points="' + pts.join(" ") + '" fill="' + shades[k] +
          '" opacity="' + Math.min(1, fade).toFixed(2) + '"/>';
      }
    }
    hexmap.innerHTML = out;
  }

  // Theme toggle: its label says what a click does.
  var toggle = document.getElementById("theme-toggle");

  function syncToggle() {
    if (!toggle) return;
    var label = effectiveTheme() === "dark" ? toggle.dataset.labelLight : toggle.dataset.labelDark;
    toggle.setAttribute("aria-label", label);
    toggle.setAttribute("title", label);
  }

  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = effectiveTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch (e) {}
      syncToggle();
      drawHex();
    });
  }

  // With no stored choice, follow the system setting live.
  systemDark.addEventListener("change", function () {
    syncToggle();
    drawHex();
  });

  if (hexmap && "ResizeObserver" in window) new ResizeObserver(drawHex).observe(hexmap);

  syncToggle();
  drawHex();
})();
