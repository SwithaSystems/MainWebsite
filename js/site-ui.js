(() => {
  const initReveal = () => {
    const reveals = document.querySelectorAll(".reveal");
    if (!reveals.length) {
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14 });

    reveals.forEach((node) => observer.observe(node));
  };

  const initCaseToggles = () => {
    const toggles = document.querySelectorAll(".case-toggle");
    if (!toggles.length) {
      return;
    }

    toggles.forEach((button) => {
      button.addEventListener("click", () => {
        const card = button.closest(".case-card");
        if (!card) {
          return;
        }

        const action = button.getAttribute("data-case-toggle");
        const shouldExpand = action === "open" ? true : action === "close" ? false : !card.classList.contains("is-expanded");

        card.classList.toggle("is-expanded", shouldExpand);
        card.querySelectorAll(".case-toggle").forEach((toggle) => {
          toggle.setAttribute("aria-expanded", String(shouldExpand));
        });
      });
    });
  };

  const initLandingMotion = () => {
    const hero = document.querySelector(".hero");
    const panel = document.querySelector(".hero-panel");
    if (!hero || !panel) {
      return;
    }

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!prefersReduced) {
      const rows = panel.querySelectorAll(".signal-row");
      if (rows.length) {
        let activeIndex = 0;
        rows[0].classList.add("is-active");
        window.setInterval(() => {
          rows[activeIndex].classList.remove("is-active");
          activeIndex = (activeIndex + 1) % rows.length;
          rows[activeIndex].classList.add("is-active");
        }, 1700);
      }
    }

    if (!window.matchMedia("(pointer: fine)").matches || prefersReduced) {
      return;
    }

    const setHeroGlow = (event) => {
      const rect = hero.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      hero.style.setProperty("--hero-glow-x", `${x}%`);
      hero.style.setProperty("--hero-glow-y", `${y}%`);
    };

    hero.addEventListener("mousemove", setHeroGlow);

    panel.addEventListener("mousemove", (event) => {
      const rect = panel.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      const tiltY = (px - 0.5) * 10;
      const tiltX = (0.5 - py) * 8;
      panel.style.setProperty("--panel-tilt-y", `${tiltY.toFixed(2)}deg`);
      panel.style.setProperty("--panel-tilt-x", `${tiltX.toFixed(2)}deg`);
      panel.style.setProperty("--panel-shift-x", `${((px - 0.5) * 8).toFixed(2)}px`);
      panel.style.setProperty("--panel-glare-x", `${(px * 100).toFixed(1)}%`);
      panel.style.setProperty("--panel-glare-y", `${(py * 100).toFixed(1)}%`);
    });

    panel.addEventListener("mouseleave", () => {
      panel.style.setProperty("--panel-tilt-y", "0deg");
      panel.style.setProperty("--panel-tilt-x", "0deg");
      panel.style.setProperty("--panel-shift-x", "0px");
      panel.style.setProperty("--panel-glare-x", "18%");
      panel.style.setProperty("--panel-glare-y", "26%");
    });

    document.querySelectorAll(".hero-actions .btn-primary-shell, .hero-actions .btn-secondary-shell").forEach((button) => {
      button.addEventListener("mousemove", (event) => {
        const rect = button.getBoundingClientRect();
        const mx = ((event.clientX - rect.left) / rect.width - 0.5) * 12;
        const my = ((event.clientY - rect.top) / rect.height - 0.5) * 10;
        button.style.setProperty("--mx", `${mx.toFixed(2)}px`);
        button.style.setProperty("--my", `${my.toFixed(2)}px`);
      });

      button.addEventListener("mouseleave", () => {
        button.style.setProperty("--mx", "0px");
        button.style.setProperty("--my", "0px");
      });
    });
  };

  const initAmbientCycles = () => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      return;
    }

    const cycleClass = (selector, className, intervalMs) => {
      const items = Array.from(document.querySelectorAll(selector));
      if (items.length < 2) {
        return;
      }

      let activeIndex = 0;
      items[activeIndex].classList.add(className);

      window.setInterval(() => {
        items[activeIndex].classList.remove(className);
        activeIndex = (activeIndex + 1) % items.length;
        items[activeIndex].classList.add(className);
      }, intervalMs);
    };

    cycleClass(".about-point", "is-active", 2200);
    cycleClass(".process-node", "is-active", 2100);
    cycleClass(".portfolio-row", "is-active", 2400);
  };

  window.addEventListener("DOMContentLoaded", () => {
    initReveal();
    initCaseToggles();
    initLandingMotion();
    initAmbientCycles();
  });
})();
