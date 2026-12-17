// SPA port of the static-site motion.js. Same generic, markup-agnostic
// wiring (scroll reveal, spotlight cards, magnetic buttons, decision
// pulses, terminal typewriter, counters, nav underline, logo radar) —
// re-run on every route mount via useEffect, since React Router swaps
// the DOM out from under it on each navigation.
//
// The floating page-switcher dock is NOT handled here — in the SPA it's
// a proper React component (see src/components/Dock.jsx) so React Router
// can drive its active-link state instead of string-matching the URL.
import { useEffect } from "react";

function initReveal(root) {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var candidates = root.querySelectorAll(
    "main > section, main section > div > article, [data-component-id='card-elevated'], " +
      "[data-component-id='card-interactive-2'], [data-component-id='card-interactive'], " +
      "[data-component-id='card-action'], tbody tr, main li"
  );
  if (reduceMotion || !("IntersectionObserver" in window)) return () => {};

  var io = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("rf-visible");
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
  );

  var i = 0;
  candidates.forEach(function (el) {
    if (el.closest(".rf-dock")) return;
    el.classList.add("rf-reveal");
    el.style.transitionDelay = Math.min(i % 8, 8) * 45 + "ms";
    i++;
    io.observe(el);
  });
  return () => io.disconnect();
}

function initSpotlight(root) {
  var cards = root.querySelectorAll(
    "[data-component-id='card-elevated'], [data-component-id='card-interactive-2'], " +
      "[data-component-id='card-interactive'], [data-component-id='card-action']"
  );
  var handlers = [];
  cards.forEach(function (card) {
    card.classList.add("rf-spotlight");
    var fn = function (e) {
      var rect = card.getBoundingClientRect();
      card.style.setProperty("--rf-mx", e.clientX - rect.left + "px");
      card.style.setProperty("--rf-my", e.clientY - rect.top + "px");
    };
    card.addEventListener("mousemove", fn);
    handlers.push([card, fn]);
  });
  return () => handlers.forEach(([el, fn]) => el.removeEventListener("mousemove", fn));
}

function initMagnetic(root) {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) return () => {};
  var buttons = root.querySelectorAll(
    "[data-component-id='button-with-icon'], [data-component-id='button-primary'], " +
      "a.font-label.text-label-lg, button.font-label.text-label-lg"
  );
  var handlers = [];
  buttons.forEach(function (btn) {
    btn.classList.add("rf-magnetic");
    var move = function (e) {
      var rect = btn.getBoundingClientRect();
      var relX = (e.clientX - rect.left - rect.width / 2) * 0.18;
      var relY = (e.clientY - rect.top - rect.height / 2) * 0.3;
      btn.style.transform = "translate(" + relX.toFixed(1) + "px," + relY.toFixed(1) + "px)";
    };
    var leave = function () {
      btn.style.transform = "";
    };
    btn.addEventListener("mousemove", move);
    btn.addEventListener("mouseleave", leave);
    handlers.push([btn, move, leave]);
  });
  return () =>
    handlers.forEach(([el, move, leave]) => {
      el.removeEventListener("mousemove", move);
      el.removeEventListener("mouseleave", leave);
    });
}

function initDecisionPulses(root) {
  var all = root.querySelectorAll("span, td, div, p");
  var re = /^(ALLOWED|ALLOW|AUTHORIZED)$/i;
  var reBlock = /^(BLOCKED|BLOCK|DENIED|DENY|NOT AUTHORIZED|REVOKED)$/i;
  var observers = [];
  all.forEach(function (el) {
    if (el.children.length > 0) return;
    var txt = (el.textContent || "").trim();
    if (!txt) return;
    if (re.test(txt)) observers.push(markDecision(el, "rf-decision-allow"));
    else if (reBlock.test(txt)) observers.push(markDecision(el, "rf-decision-block"));
  });
  return () => observers.forEach((io) => io && io.disconnect());
}
function markDecision(el, cls) {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!("IntersectionObserver" in window) || reduceMotion) {
    el.classList.add(cls);
    return null;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add(cls);
        io.unobserve(entry.target);
      }
    });
  });
  io.observe(el);
  return io;
}

function initLogRows(root) {
  var rows = root.querySelectorAll("tbody tr, ul.rf-log-list > li, [data-log-row]");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  rows.forEach(function (row, i) {
    row.classList.add("rf-scan-row");
    if (reduceMotion) return;
    row.style.animationDelay = Math.min(i, 14) * 55 + "ms";
    row.classList.add("rf-row-in");
  });
}

function initTerminalBlocks(root) {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) return () => {};
  var observers = [];
  var containers = root.querySelectorAll("div, section");
  containers.forEach(function (container) {
    var kids = Array.prototype.filter.call(container.children, function (c) {
      return c.tagName === "P" || c.tagName === "DIV";
    });
    if (kids.length < 3) return;
    // Stitch sometimes puts font-mono on the line itself, and sometimes
    // on the wrapping container (so every line inherits it via CSS
    // cascade without carrying the class itself) — match either case,
    // otherwise panels like the hero CLI snapshot never get detected.
    var containerIsMono = container.classList.contains("font-mono");
    var monoKids = kids.filter(function (k) {
      return containerIsMono || k.classList.contains("font-mono");
    });
    if (monoKids.length !== kids.length) return;
    if (container.dataset.rfTerminalDone) return;
    container.dataset.rfTerminalDone = "1";
    observers.push(animateTerminal(monoKids));
  });
  return () => observers.forEach((io) => io && io.disconnect());
}
function animateTerminal(lines) {
  lines.forEach(function (line) {
    line.style.visibility = "hidden";
  });
  var target = lines[0] && (lines[0].closest("section, div").parentElement || lines[0]);
  if (!target) return null;
  var io = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.disconnect();
        var i = 0;
        function next() {
          if (i >= lines.length) return;
          var line = lines[i];
          line.style.visibility = "visible";
          line.classList.add("rf-row-in");
          if (i === lines.length - 1) line.classList.add("rf-caret");
          i++;
          setTimeout(next, 160);
        }
        next();
      });
    },
    { threshold: 0.4 }
  );
  io.observe(target);
  return io;
}

function initCounters(root) {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var metrics = root.querySelectorAll("[data-design-text-token='mono-metric']");
  var observers = [];
  metrics.forEach(function (el) {
    var raw = el.textContent.trim();
    var match = raw.match(/^([^\d]*)([\d,]+(?:\.\d+)?)(.*)$/);
    if (!match) return;
    var prefix = match[1], numStr = match[2], suffix = match[3];
    var target = parseFloat(numStr.replace(/,/g, ""));
    if (isNaN(target)) return;
    var decimals = (numStr.split(".")[1] || "").length;
    el.classList.add("rf-counting");
    if (reduceMotion || !("IntersectionObserver" in window)) return;

    var done = false;
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting || done) return;
          done = true;
          io.unobserve(el);
          runCount(el, target, decimals, prefix, suffix);
        });
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    observers.push(io);
  });
  return () => observers.forEach((io) => io.disconnect());
}
function runCount(el, target, decimals, prefix, suffix) {
  var duration = 1100;
  var start = null;
  function format(v) {
    var fixed = v.toFixed(decimals);
    var parts = fixed.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return prefix + parts.join(".") + suffix;
  }
  function easeOutExpo(t) {
    return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
  }
  function step(ts) {
    if (start === null) start = ts;
    var progress = Math.min((ts - start) / duration, 1);
    el.textContent = format(target * easeOutExpo(progress));
    if (progress < 1) requestAnimationFrame(step);
    else el.textContent = format(target);
  }
  requestAnimationFrame(step);
}

function initNavIndicator(root) {
  var nav = root.querySelector("header nav[aria-label], header nav");
  if (!nav) return () => {};
  var links = nav.querySelectorAll("a");
  if (links.length < 2) return () => {};
  nav.style.position = "relative";
  var indicator = document.createElement("span");
  indicator.className = "rf-nav-indicator";
  nav.appendChild(indicator);

  function moveTo(link) {
    var navRect = nav.getBoundingClientRect();
    var rect = link.getBoundingClientRect();
    indicator.style.left = rect.left - navRect.left + "px";
    indicator.style.width = rect.width + "px";
    indicator.classList.add("rf-active");
  }
  var handlers = [];
  links.forEach(function (link) {
    var fn = function () {
      moveTo(link);
    };
    link.addEventListener("mouseenter", fn);
    handlers.push([link, fn]);
  });
  var leaveFn = function () {
    indicator.classList.remove("rf-active");
  };
  nav.addEventListener("mouseleave", leaveFn);

  return () => {
    handlers.forEach(([el, fn]) => el.removeEventListener("mouseenter", fn));
    nav.removeEventListener("mouseleave", leaveFn);
    indicator.remove();
  };
}

function initLogoRadar(root) {
  // Brand mark is the real logo image now (data-rf-brand-icon), not an
  // icon-font ligature — keep the rotating radar-sweep ring around it.
  root.querySelectorAll("[data-rf-brand-icon]").forEach(function (el) {
    el.classList.add("rf-logo-radar");
  });
}

function initHeadingUnderline(root) {
  var headings = root.querySelectorAll("main h2.font-headline");
  headings.forEach(function (h) {
    h.classList.add("rf-underline-draw");
  });
}

/**
 * Wires the full motion layer against the currently-mounted page.
 * Call once per page component — it scopes to document, which is safe
 * here because React Router unmounts the previous route's DOM first.
 */
export function useMotionLayer() {
  useEffect(() => {
    var root = document;
    var cleanups = [
      initReveal(root),
      initSpotlight(root),
      initMagnetic(root),
      initDecisionPulses(root),
      initTerminalBlocks(root),
      initCounters(root),
      initNavIndicator(root),
    ];
    initLogRows(root);
    initLogoRadar(root);
    initHeadingUnderline(root);

    return () => cleanups.forEach((fn) => fn && fn());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
