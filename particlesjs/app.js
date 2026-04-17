/* particles.js setup for landing hero:
   - legacy layer (old visual style)
   - modern layer (current subtle brand style)
*/

(() => {
  if (typeof window.particlesJS !== "function") {
    return;
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  const legacyContainer = document.getElementById("particles-js-legacy");
  const modernContainer = document.getElementById("particles-js");

  if (legacyContainer) {
    window.particlesJS("particles-js-legacy", {
      particles: {
        number: {
          value: 78,
          density: {
            enable: true,
            value_area: 900
          }
        },
        color: {
          value: "#3b82f6"
        },
        shape: {
          type: "circle",
          stroke: {
            width: 0,
            color: "#000000"
          }
        },
        opacity: {
          value: 0.36,
          random: false
        },
        size: {
          value: 3.4,
          random: true
        },
        line_linked: {
          enable: true,
          distance: 165,
          color: "#1d4ed8",
          opacity: 0.48,
          width: 1
        },
        move: {
          enable: true,
          speed: 1.15,
          direction: "none",
          random: true,
          straight: false,
          out_mode: "out"
        }
      },
      interactivity: {
        detect_on: "canvas",
        events: {
          onhover: {
            enable: true,
            mode: "grab"
          },
          onclick: {
            enable: false,
            mode: "push"
          },
          resize: true
        },
        modes: {
          grab: {
            distance: 140,
            line_linked: {
              opacity: 0.36
            }
          }
        }
      },
      retina_detect: true
    });
  }

  if (modernContainer) {
    window.particlesJS("particles-js", {
      particles: {
        number: {
          value: 26,
          density: {
            enable: true,
            value_area: 1100
          }
        },
        color: {
          value: "#1d4ed8"
        },
        shape: {
          type: "circle"
        },
        opacity: {
          value: 0.2,
          random: true
        },
        size: {
          value: 2.2,
          random: true
        },
        line_linked: {
          enable: true,
          distance: 120,
          color: "#1e3a8a",
          opacity: 0.28,
          width: 1
        },
        move: {
          enable: true,
          speed: 1.05,
          direction: "none",
          random: true,
          straight: false,
          out_mode: "out"
        }
      },
      interactivity: {
        detect_on: "canvas",
        events: {
          onhover: {
            enable: true,
            mode: "grab"
          },
          onclick: {
            enable: false,
            mode: "push"
          },
          resize: true
        },
        modes: {
          grab: {
            distance: 140,
            line_linked: {
              opacity: 0.4
            }
          }
        }
      },
      retina_detect: true
    });
  }

  if (window.AOS && typeof window.AOS.init === "function") {
    window.AOS.init();
  }
})();
