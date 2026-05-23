/* ============================================================
   BOSTON'S HOUSING LANDSCAPE · scroll.js
   Watches all [data-section] elements with IntersectionObserver.
   When a section reaches 30% visibility:
     - Toggles .is-active on the matching topnav link
     - Dispatches a "section-enter" CustomEvent on window
       → counters.js listens to this to trigger stat animations
       → view-rent-map.js listens to auto-play the rent animation
   ============================================================ */

function initScroll() {
  const sections = document.querySelectorAll("[data-section]");
  const navLinks = document.querySelectorAll(".topnav-list a[data-section]");

  // Map section ID → nav anchor (so we can toggle .is-active)
  const navItems = new Map();
  navLinks.forEach(a => navItems.set(a.dataset.section, a));

  let currentSection = null;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting && entry.intersectionRatio > 0.3) {
        const id = entry.target.dataset.section;
        if (id === currentSection) return;

        // Update topnav active state
        navItems.forEach(a => a.classList.remove("is-active"));
        const activeLink = navItems.get(id);
        if (activeLink) activeLink.classList.add("is-active");

        currentSection = id;

        // Notify views (so they can trigger counters, animations, etc.)
        window.dispatchEvent(new CustomEvent("section-enter", {
          detail: { id, target: entry.target }
        }));
      }
    });
  }, {
    rootMargin: "-25% 0px -25% 0px",
    threshold: [0, 0.3, 0.5, 1],
  });

  sections.forEach(s => observer.observe(s));
}
