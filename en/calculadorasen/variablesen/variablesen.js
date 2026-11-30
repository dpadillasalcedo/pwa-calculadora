/* ==========================================
   Clinical Variables Hub - EN Script
   Critical Care Tools
========================================== */

document.addEventListener("DOMContentLoaded", function () {
  "use strict";

  const currentPath = window.location.pathname;
  const hostname = window.location.hostname;

  /* =========================
     0. Dynamic Footer Year
  ========================= */
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  /* =========================
     1. Track Card Clicks (Main KPI)
  ========================= */
  const cards = document.querySelectorAll(".menu a");

  cards.forEach((card) => {
    card.addEventListener("click", function () {
      if (typeof gtag === "function") {
        gtag("event", "clinical_module_click", {
          event_category: "navigation",
          event_label: card.getAttribute("href"),
          page_path: currentPath,
          language: "en",
          transport_type: "beacon"
        });
      }
    });
  });

  /* =========================
     2. Scroll Depth (Hub Engagement)
  ========================= */
  const scrollMarks = [25, 50, 75, 100];
  const triggered = [];

  window.addEventListener("scroll", function () {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (docHeight <= 0) return;

    const scrollPercent = Math.round((scrollTop / docHeight) * 100);

    scrollMarks.forEach((mark) => {
      if (scrollPercent >= mark && !triggered.includes(mark)) {
        triggered.push(mark);

        if (typeof gtag === "function") {
          gtag("event", "clinical_hub_scroll", {
            event_category: "engagement",
            event_label: mark + "%",
            page_path: currentPath,
            language: "en",
            transport_type: "beacon"
          });
        }
      }
    });
  }, { passive: true });

  /* =========================
     3. Breadcrumb Tracking
  ========================= */
  document.querySelectorAll(".breadcrumb-nav a, .breadcrumb a").forEach((link) => {
    link.addEventListener("click", function () {
      if (typeof gtag === "function") {
        gtag("event", "clinical_breadcrumb_click", {
          event_category: "navigation",
          event_label: link.getAttribute("href"),
          page_path: currentPath,
          language: "en",
          transport_type: "beacon"
        });
      }
    });
  });

  /* =========================
     4. Outbound Links
  ========================= */
  document.querySelectorAll("a[href^='http']").forEach((link) => {
    if (!link.href.includes(hostname)) {
      link.addEventListener("click", function () {
        if (typeof gtag === "function") {
          gtag("event", "clinical_outbound_click", {
            event_category: "external_link",
            event_label: link.href,
            page_path: currentPath,
            language: "en",
            transport_type: "beacon"
          });
        }
      });
    }
  });
});
