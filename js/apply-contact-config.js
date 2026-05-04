import { CONTACT_CONFIG } from "./contact-config.js";

function applyContactConfig() {
  document.querySelectorAll("[data-contact-email-link]").forEach((el) => {
    el.setAttribute("href", `mailto:${CONTACT_CONFIG.email}`);
    el.textContent = CONTACT_CONFIG.email;
  });

  document.querySelectorAll("[data-contact-phone-link]").forEach((el) => {
    el.setAttribute("href", `tel:${CONTACT_CONFIG.phoneLink}`);
    el.textContent = CONTACT_CONFIG.phoneDisplay;
  });

  document.querySelectorAll("[data-contact-email-href]").forEach((el) => {
    el.setAttribute("href", `mailto:${CONTACT_CONFIG.email}`);
  });

  document.querySelectorAll("[data-contact-phone-href]").forEach((el) => {
    el.setAttribute("href", `tel:${CONTACT_CONFIG.phoneLink}`);
  });
}

window.addEventListener("DOMContentLoaded", applyContactConfig);
