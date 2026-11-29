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
       Botón Configurar cookies
    ========================= */
    const cookieBtn = document.getElementById("btn-cookie-settings");
    const cookieStatus = document.getElementById("cookie-status");

    if (cookieBtn) {
      cookieBtn.addEventListener("click", () => {
        if (window.Cookiebot && typeof window.Cookiebot.show === "function") {
          window.Cookiebot.show();
        } else if (cookieStatus) {
          cookieStatus.textContent =
            "El panel de gestión de cookies no está activo en este momento o fue bloqueado por el navegador. Puedes administrar o borrar las cookies directamente desde la configuración de privacidad de tu navegador.";
          cookieStatus.hidden = false;
        }
      });
    }

    /* =========================
       Foco por hash (TOC / enlaces internos)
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
