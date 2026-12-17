// Status line for observing programmes: countdown before start, progress during, done after.
(function () {
  var DAY = 864e5;
  document.querySelectorAll(".prog[data-start]").forEach(function (el) {
    var s = new Date(el.dataset.start + "T00:00:00Z"), e = new Date(el.dataset.end + "T00:00:00Z");
    var now = new Date(), total = Math.round((e - s) / DAY), f = 0, txt;
    if (now < s) { var d = Math.ceil((s - now) / DAY); txt = "starts in " + d + (d === 1 ? " day" : " days"); }
    else if (now < e) { var k = Math.floor((now - s) / DAY) + 1; f = k / total; txt = "day " + k + " of " + total; }
    else { f = 1; txt = "completed"; }
    el.querySelector(".prog-now").textContent = txt;
    var bar = el.querySelector(".prog-bar i");
    requestAnimationFrame(function () { bar.style.width = (100 * f).toFixed(1) + "%"; });
  });
})();
