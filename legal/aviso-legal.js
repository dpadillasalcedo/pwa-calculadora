(() => {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    /* =========================
       Año dinámico en footer
    ========================= */
    const yearEl = document.getElementById("year");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }

    /* =========================
       Foco accesible al navegar por #anclas
    ========================= */
    if (window.location.hash) {
      const target = document.querySelector(window.location.hash);
      if (target) {
        target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      }
    }
  });
})();
