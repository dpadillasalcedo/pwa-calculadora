(() => {
  "use strict";

  function initFiltroBetalactamicos() {
    const tabla = document.getElementById("tablaBetalactamicos");
    const buscador = document.getElementById("buscarAntibiotico");
    const btnTodos = document.getElementById("btnTodos");
    const btnIC = document.getElementById("btnIC");
    const contador = document.getElementById("contadorResultados");

    if (!tabla || !btnTodos || !btnIC) return;

    const filas = Array.from(tabla.querySelectorAll("tbody tr"));
    let filtroActual = "todos";

    function normalizar(texto) {
      return (texto || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();
    }

    function admiteIC(fila) {
      const attr = normalizar(fila.dataset.ic || "");
      if (attr === "si" || attr === "true" || attr === "1") return true;
      const textoFila = normalizar(fila.textContent || "");
      return textoFila.includes("admite ic") || textoFila.includes("infusion continua");
    }

    function filtrarTabla() {
      const textoBusqueda = normalizar(buscador ? buscador.value : "");
      let visibles = 0;

      filas.forEach((fila) => {
        const antibiotico = normalizar(fila.dataset.antibiotico || "");
        const contenido = normalizar(fila.textContent || "");

        const coincideBusqueda =
          textoBusqueda === "" ||
          antibiotico.includes(textoBusqueda) ||
          contenido.includes(textoBusqueda);

        const coincideFiltro =
          filtroActual === "todos" ||
          (filtroActual === "ic" && admiteIC(fila));

        const mostrar = coincideBusqueda && coincideFiltro;
        fila.classList.toggle("fila-oculta", !mostrar);
        fila.style.display = mostrar ? "" : "none";

        if (mostrar) visibles++;
      });

      if (contador) {
        if (visibles === 0) contador.textContent = "No se encontraron antibióticos.";
        else if (visibles === 1) contador.textContent = "1 antibiótico encontrado.";
        else contador.textContent = `${visibles} antibióticos encontrados.`;
      }
    }

    function activarBoton(activo) {
      btnTodos.classList.toggle("active", activo === "todos");
      btnIC.classList.toggle("active", activo === "ic");
      btnTodos.setAttribute("aria-pressed", String(activo === "todos"));
      btnIC.setAttribute("aria-pressed", String(activo === "ic"));
    }

    btnTodos.addEventListener("click", (e) => {
      e.preventDefault();
      filtroActual = "todos";
      activarBoton("todos");
      filtrarTabla();
    });

    btnIC.addEventListener("click", (e) => {
      e.preventDefault();
      filtroActual = "ic";
      activarBoton("ic");
      filtrarTabla();
    });

    if (buscador) {
      buscador.addEventListener("input", filtrarTabla);
      buscador.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;
        buscador.value = "";
        filtroActual = "todos";
        activarBoton("todos");
        filtrarTabla();
      });
    }

    activarBoton("todos");
    filtrarTabla();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initFiltroBetalactamicos, { once: true });
  } else {
    initFiltroBetalactamicos();
  }
})();
