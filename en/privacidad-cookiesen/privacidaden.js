/* ==========================================
   Privacy & Cookies - EN Script
   Critical Care Tools
========================================== */

document.addEventListener("DOMContentLoaded", function () {
  "use strict";

  const currentPath = window.location.pathname;

  /* =========================
     1. Dynamic Footer Year
  ========================= */
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  /* =========================
     2. Cookie Settings Button
  ========================= */
  const cookieBtn = document.getElementById("btn-cookie-settings");
  if (cookieBtn) {
    cookieBtn.addEventListener("click", function () {
      if (typeof Cookiebot !== "undefined" && typeof Cookiebot.renew === "function") {
        Cookiebot.renew();
      }

      if (typeof gtag === "function") {
        gtag("event", "cookie_settings_opened", {
          event_category: "privacy",
          page_path: currentPath,
          language: "en",
          transport_type: "beacon"
        });
      }
    });
  }

  /* =========================
     3. Scroll Depth (Legal Engagement)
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
          gtag("event", "privacy_scroll_depth", {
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
     4. Internal Link Tracking (TOC)
  ========================= */
  document.querySelectorAll(".toc a").forEach((link) => {
    link.addEventListener("click", function () {
      if (typeof gtag === "function") {
        gtag("event", "privacy_section_navigation", {
          event_category: "navigation",
          event_label: link.getAttribute("href"),
          page_path: currentPath,
          language: "en",
          transport_type: "beacon"
        });
      }
    });
  });
});
