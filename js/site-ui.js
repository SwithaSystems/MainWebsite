(() => {
  const initCursor = () => {
    if (!window.matchMedia("(pointer: fine)").matches) {
      return;
    }

    const cursor = document.createElement("div");
    cursor.className = "cursor";
    cursor.innerHTML = '<div class="cursor-ring"></div><div class="cursor-dot"></div>';
    document.body.prepend(cursor);

    window.addEventListener("mousemove", (event) => {
      cursor.style.transform = `translate(${event.clientX}px, ${event.clientY}px)`;
    });

    document.querySelectorAll("a, button, .nav-link, .nav-cta").forEach((node) => {
      node.addEventListener("mouseenter", () => cursor.classList.add("is-active"));
      node.addEventListener("mouseleave", () => cursor.classList.remove("is-active"));
    });
  };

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

  window.addEventListener("DOMContentLoaded", () => {
    initCursor();
    initReveal();
  });
})();
