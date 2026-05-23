/* ============================================================
   BOSTON'S HOUSING LANDSCAPE · counters.js
   Animates the stat-card numbers when their section scrolls into view.

   HTML interface — add these data attributes to any .stat-num element:
     data-count-to="52"     final numeric value to count up to
     data-suffix="%"        text appended after the number (optional)
     data-prefix="$"        text prepended before the number (optional)
     data-decimals="1"      decimal places to display (default: 0)

   Each counter plays once; replays are suppressed by a WeakSet.
   Respects prefers-reduced-motion: skips animation, shows final value.
   ============================================================ */

function initCounters() {
  // Find every animatable number on the page
  const elements = document.querySelectorAll(".stat-num[data-count-to]");

  // Track which have already played so they don't replay on every scroll
  const played = new WeakSet();

  // When a section enters view, animate any counters inside it
  window.addEventListener("section-enter", (e) => {
    const target = e.detail.target;
    const nums = target.querySelectorAll(".stat-num[data-count-to]");
    nums.forEach(num => {
      if (played.has(num)) return;
      played.add(num);
      animateNumber(num);
    });
  });

  // Hero counters: play immediately on load (don't wait for scroll)
  const heroNums = document.querySelectorAll("#hero .stat-num[data-count-to]");
  heroNums.forEach(num => {
    played.add(num);
    setTimeout(() => animateNumber(num), 400);
  });
}


/**
 * Animate a single number element from 0 to its target value.
 * Uses easeOutQuart for a satisfying decel.
 */
function animateNumber(el) {
  const target  = +el.dataset.countTo;
  const prefix  = el.dataset.prefix || "";
  const suffix  = el.dataset.suffix || "";
  const decimals = +(el.dataset.decimals || 0);
  const duration = 1400;

  // Respect reduced-motion preference
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.textContent = prefix + formatNumber(target, decimals) + suffix;
    return;
  }

  const start = performance.now();

  function tick(now) {
    const elapsed = now - start;
    const t = Math.min(elapsed / duration, 1);
    // easeOutQuart — fast start, gentle finish
    const eased = 1 - Math.pow(1 - t, 4);
    const value = target * eased;
    el.textContent = prefix + formatNumber(value, decimals) + suffix;
    if (t < 1) {
      requestAnimationFrame(tick);
    } else {
      // Snap to exact final value on completion
      el.textContent = prefix + formatNumber(target, decimals) + suffix;
    }
  }

  el.textContent = prefix + formatNumber(0, decimals) + suffix;
  requestAnimationFrame(tick);
}


/** Format a number with thousand-separator commas and N decimals. */
function formatNumber(n, decimals) {
  return n.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
