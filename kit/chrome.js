(function () {
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".site-nav-toggle");
  var panel = document.querySelector(".site-nav-mobile-panel");
  var backdrop = document.querySelector(".site-nav-backdrop");

  function setHeaderHeight() {
    if (!header) return;
    document.documentElement.style.setProperty(
      "--header-h",
      header.getBoundingClientRect().height + 12 + "px",
    );
  }

  if (header) {
    setHeaderHeight();
    window.addEventListener("resize", setHeaderHeight);
  }

  if (header && header.classList.contains("is-reveal-on-scroll")) {
    var frame = 0;
    function onScroll() {
      if (frame) return;
      frame = window.requestAnimationFrame(function () {
        frame = 0;
        var solid = window.scrollY > 24;
        header.classList.toggle("is-nav-solid", solid);
        header.classList.toggle("is-nav-clear", !solid);
      });
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function setMenu(open) {
    if (!header || !panel || !backdrop || !toggle) return;
    header.classList.toggle("is-mobile-open", open);
    panel.classList.toggle("is-open", open);
    backdrop.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    document.body.classList.toggle("site-nav-mobile-open", open);
  }

  if (toggle) {
    toggle.addEventListener("click", function () {
      setMenu(!header.classList.contains("is-mobile-open"));
    });
  }

  if (backdrop) {
    backdrop.addEventListener("click", function () {
      setMenu(false);
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") setMenu(false);
  });

  if (panel) {
    panel.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMenu(false);
    });
  }

  var gallery = document.querySelector("[data-hero-board]");
  if (gallery) {
    var board = gallery.querySelector(".hero-board");
    var shots = Array.prototype.slice.call(gallery.querySelectorAll(".hero-shot"));
    var focus = 0;
    var zoomed = true;
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function frame() {
      var cell = shots[focus];
      if (!board || !cell) return;
      var cols = Number(board.getAttribute("data-cols")) || 2;
      var scale = zoomed ? (cols >= 4 ? 2.55 : 2.2) : cols >= 4 ? 1.35 : 1.08;
      var x = gallery.clientWidth / 2 - (cell.offsetLeft + cell.offsetWidth / 2) * scale;
      var y = gallery.clientHeight / 2 - (cell.offsetTop + cell.offsetHeight / 2) * scale;
      x += gallery.clientWidth * 0.1;
      board.style.transform = "translate(" + x + "px," + y + "px) scale(" + scale + ")";
      shots.forEach(function (shot, index) {
        shot.classList.toggle("is-focus", index === focus);
      });
    }

    frame();
    window.addEventListener("resize", frame);

    if (!reduced && shots.length > 1) {
      var timer = 0;
      function schedule() {
        timer = window.setTimeout(function () {
          zoomed = false;
          frame();
          timer = window.setTimeout(function () {
            var next = focus;
            while (next === focus) next = Math.floor(Math.random() * shots.length);
            focus = next;
            zoomed = true;
            frame();
            schedule();
          }, 1100);
        }, 3000);
      }
      schedule();
    }
  }

  document.querySelectorAll("[data-review-carousel]").forEach(function (root) {
    var track = root.querySelector(".review-track");
    if (!track) return;
    var cards = Array.prototype.slice.call(track.children);
    if (cards.length < 2) return;
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    cards.forEach(function (card) {
      var clone = card.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      track.appendChild(clone);
    });
    var offset = 0;
    var hovering = false;
    var dragging = false;
    var lastX = 0;
    var speed = 26;
    var last = 0;

    function loopWidth() {
      var gap = parseFloat(window.getComputedStyle(track).columnGap || window.getComputedStyle(track).gap) || 0;
      var width = 0;
      for (var i = 0; i < cards.length; i++) width += cards[i].getBoundingClientRect().width + gap;
      return width;
    }

    function paint() {
      track.style.transform = "translate3d(" + offset + "px,0,0)";
        var bounds = root.getBoundingClientRect();
        var items = track.children;
        for (var i = 0; i < items.length; i++) {
          var rect = items[i].getBoundingClientRect();
          var outside = Math.max(0, bounds.left - rect.left, rect.right - bounds.right);
          var t = Math.min(1, outside / Math.max(rect.width * 0.55, 1));
          t = t * t * (3 - 2 * t);
          var blur = t * 8;
          items[i].style.filter = blur > 0.4 ? "blur(" + blur.toFixed(2) + "px)" : "none";
          items[i].style.opacity = String(1 - t * 0.55);
        }
    }

    function frame(now) {
      if (!last) last = now;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      var loop = loopWidth();
      if (loop > 0) {
        if (!reduced && !hovering && !dragging) offset -= speed * dt;
        while (offset <= -loop) offset += loop;
        while (offset > 0) offset -= loop;
      }
      paint();
      window.requestAnimationFrame(frame);
    }

    root.addEventListener("mouseenter", function () { hovering = true; });
    root.addEventListener("mouseleave", function () { hovering = false; });
    root.addEventListener("wheel", function (event) {
      offset -= event.deltaX + event.deltaY;
      event.preventDefault();
    }, { passive: false });
    root.addEventListener("pointerdown", function (event) {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      dragging = true;
      lastX = event.clientX;
      root.classList.add("is-dragging");
      root.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    root.addEventListener("pointermove", function (event) {
      if (!dragging) return;
      offset += event.clientX - lastX;
      lastX = event.clientX;
    });
    function release() {
      dragging = false;
      root.classList.remove("is-dragging");
    }
    root.addEventListener("pointerup", release);
    root.addEventListener("pointercancel", release);
    window.requestAnimationFrame(frame);
  });

  document.querySelectorAll(".post-plus").forEach(function (button) {
    button.addEventListener("click", function () {
      var panel = document.getElementById(button.getAttribute("aria-controls"));
      if (!panel) return;
      var open = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", open ? "false" : "true");
      button.setAttribute("aria-label", open ? "Afficher le détail" : "Masquer le détail");
      panel.hidden = open;
    });
  });

  document.querySelectorAll("[data-tabs]").forEach(function (root) {
    var tabs = Array.prototype.slice.call(root.querySelectorAll("[data-tab]"));
    var panels = Array.prototype.slice.call(root.querySelectorAll("[data-panel]"));
    function select(index) {
      tabs.forEach(function (tab, i) {
        var on = i === index;
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.tabIndex = on ? 0 : -1;
      });
      panels.forEach(function (panel, i) {
        panel.hidden = i !== index;
      });
    }
    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () {
        select(index);
      });
    });
  });

  document.querySelectorAll(".contact-form").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var to = form.getAttribute("data-mailto");
      if (!to) return;
      var data = new FormData(form);
      var name = String(data.get("name") || "").trim();
      var from = String(data.get("email") || "").trim();
      var message = String(data.get("message") || "").trim();
      var subject = encodeURIComponent("Message de " + name);
      var body = encodeURIComponent(message + "\n\n— " + name + "\n" + from);
      window.location.href = "mailto:" + to + "?subject=" + subject + "&body=" + body;
    });
  });
})();
