(() => {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const buscador = document.getElementById("buscarBibliografia");
    const filtroArea = document.getElementById("filtroArea");
    const contador = document.getElementById("contadorBibliografia");
    const secciones = Array.from(document.querySelectorAll(".bib-section"));

    if (!buscador || !filtroArea || secciones.length === 0) return;

    function normalizar(texto) {
      return (texto || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();
    }

    function filtrarReferencias() {
      const q = normalizar(buscador.value);
      const area = filtroArea.value;
      let totalVisibles = 0;

      secciones.forEach((sec) => {
        const areaSec = sec.dataset.area || "";
        const coincideArea = area === "all" || area === areaSec;
        const items = Array.from(sec.querySelectorAll("li"));
        let visiblesEnSeccion = 0;

        items.forEach((li) => {
          const textoItem = normalizar(li.textContent);
          const mostrar = coincideArea && (q === "" || textoItem.includes(q));
          li.style.display = mostrar ? "" : "none";
          if (mostrar) {
            visiblesEnSeccion++;
            totalVisibles++;
          }
        });

        sec.style.display = visiblesEnSeccion > 0 ? "" : "none";
      });

      if (contador) {
        if (totalVisibles === 0) {
          contador.textContent = "No se encontraron referencias con ese criterio.";
        } else if (totalVisibles === 1) {
          contador.textContent = "1 referencia encontrada.";
        } else {
          contador.textContent = `${totalVisibles} referencias encontradas.`;
        }
      }
    }

    buscador.addEventListener("input", filtrarReferencias);
    filtroArea.addEventListener("change", filtrarReferencias);
    buscador.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        buscador.value = "";
        filtroArea.value = "all";
        filtrarReferencias();
      }
    });

    filtrarReferencias();
  });
})();
