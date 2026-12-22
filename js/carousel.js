(function () {
  document.querySelectorAll("[data-carousel]").forEach(function (car) {
    var track = car.querySelector(".car-track");
    var slides = track.children;
    var timer;
    function step() {
      var w = slides[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0);
      return w;
    }
    function go(dir) {
      var max = track.scrollWidth - track.clientWidth;
      if (dir > 0 && track.scrollLeft >= max - 4) track.scrollTo({ left: 0 });
      else if (dir < 0 && track.scrollLeft <= 4) track.scrollTo({ left: max });
      else track.scrollBy({ left: dir * step() });
    }
    car.querySelector(".car-prev").addEventListener("click", function () { go(-1); restart(); });
    car.querySelector(".car-next").addEventListener("click", function () { go(1); restart(); });
    function start() { timer = setInterval(function () { go(1); }, 2000); }
    function stop() { clearInterval(timer); }
    function restart() { stop(); start(); }
    car.addEventListener("mouseenter", stop);
    car.addEventListener("mouseleave", start);
    car.addEventListener("touchstart", stop, { passive: true });
    car.addEventListener("touchend", restart, { passive: true });
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) start();
  });
})();
