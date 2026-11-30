/* ==========================================
   Critical Care Tools - EN Main Script
========================================== */

document.addEventListener("DOMContentLoaded", function () {
  "use strict";

  /* =========================
     1. Highlight Active Navigation
  ========================= */
  const currentPath = window.location.pathname;
  const navLinks = document.querySelectorAll("a");

  navLinks.forEach((link) => {
    const href = link.getAttribute("href");
    if (href && href === currentPath) {
      link.classList.add("active-link");
    }
  });

  /* =========================
     2. Track Calculator Clicks (GA4 Events)
  ========================= */
  const calculatorLinks = document.querySelectorAll(".menu a");

  calculatorLinks.forEach((link) => {
    link.addEventListener("click", function () {
      if (typeof gtag === "function") {
        gtag("event", "calculator_click", {
          event_category: "navigation",
          event_label: link.href,
          language: "en",
          transport_type: "beacon"
        });
      }
    });
  });

  /* =========================
     3. Outbound Link Tracking
  ========================= */
  const externalLinks = document.querySelectorAll("a[href^='http']");

  externalLinks.forEach((link) => {
    if (!link.href.includes(window.location.hostname)) {
      link.addEventListener("click", function () {
        if (typeof gtag === "function") {
          gtag("event", "outbound_click", {
            event_category: "external_link",
            event_label: link.href,
            language: "en",
            transport_type: "beacon"
          });
        }
      });
    }
  });

  /* =========================
     4. Smooth Scroll for Anchor Links
  ========================= */
  document.querySelectorAll("a[href^='#']").forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
      const targetId = this.getAttribute("href");
      if (!targetId || targetId === "#") return;
      const target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({
          behavior: "smooth"
        });
      }
    });
  });
});
