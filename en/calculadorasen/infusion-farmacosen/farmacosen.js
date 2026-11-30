/* =========================================================
   Vancomycin Continuous Infusion & Beta-Lactams - EN Script
   Critical Care Tools
========================================================= */

function round(n, d = 2) {
  if (!Number.isFinite(n)) return "—";
  const p = Math.pow(10, d);
  return (Math.round(n * p) / p).toFixed(d);
}

function show(el, html) {
  if (!el) return;
  el.innerHTML = html;
  el.classList.remove("hidden");
}

function hide(el) {
  if (!el) return;
  el.classList.add("hidden");
  el.innerHTML = "";
}

function validarInputs({ cr, edad, sexo, meta, peso }) {
  const errs = [];
  if (!Number.isFinite(cr) || cr <= 0) errs.push("Enter valid creatinine (> 0).");
  if (!Number.isFinite(edad) || edad <= 0) errs.push("Enter valid age (> 0).");
  if (sexo !== "v" && sexo !== "m") errs.push("Select sex (Male/Female).");
  if (!Number.isFinite(meta) || meta <= 0) errs.push("Enter valid target level (> 0).");
  if (!Number.isFinite(peso) || peso <= 0) errs.push("Enter valid weight (> 0).");
  return errs;
}

function calcular() {
  const cr = parseFloat(document.getElementById("cr")?.value);
  const edad = parseFloat(document.getElementById("edad")?.value);
  const sexo = document.getElementById("sexo")?.value;
  const meta = parseFloat(document.getElementById("meta")?.value);
  const peso = parseFloat(document.getElementById("peso")?.value);

  const errores = document.getElementById("errores");
  const resEgfr = document.getElementById("res-egfr");
  const resCl = document.getElementById("res-cl");
  const resMant = document.getElementById("res-mant");
  const resCarga = document.getElementById("res-carga");
  const resNotas = document.getElementById("res-notas");

  hide(errores);
  [resEgfr, resCl, resMant, resCarga, resNotas].forEach((el) => {
    if (el) el.textContent = "";
  });

  const errs = validarInputs({ cr, edad, sexo, meta, peso });
  if (errs.length) {
    show(errores, `<strong>Please review:</strong><br>${errs.map((e) => `• ${e}`).join("<br>")}`);
    return;
  }

  const sexoFactor = sexo === "v" ? 1 : 0.742;
  const egfr = 186.2 * Math.pow(cr, -1.154) * Math.pow(edad, -0.203) * sexoFactor;
  const clVanco = 0.029 * egfr + 0.94;
  const mantG24 = (clVanco * meta * 24) / 1000;

  const cargaTeorica = (peso * 25) / 1000;
  const cargaFinal = Math.min(cargaTeorica, 2);

  if (resEgfr) {
    resEgfr.innerHTML = `Estimated eGFR (MDRD): <strong>${round(egfr, 1)}</strong> mL/min/1.73m²`;
  }
  if (resCl) {
    resCl.innerHTML = `Estimated Vancomycin Clearance: <strong>${round(clVanco, 2)}</strong> L/h`;
  }
  if (resMant) {
    resMant.innerHTML = `Maintenance Dose (24h infusion): <strong>${round(mantG24, 2)}</strong> g/24 h`;
  }
  if (resCarga) {
    resCarga.innerHTML = `Loading Dose (25 mg/kg): <strong>${round(cargaFinal, 2)}</strong> g`;
  }

  const notas = [];
  if (cargaTeorica > 2) {
    notas.push("Loading dose capped at maximum <strong>2 g</strong>.");
  }
  notas.push("Interpret together with therapeutic drug monitoring and dynamic renal function.");

  if (resNotas) {
    resNotas.innerHTML = notas.join("<br>");
  }

  if (typeof gtag === "function") {
    gtag("event", "vancomycin_calculated", {
      event_category: "pharmacology_module",
      event_label: "continuous_infusion_vanco",
      language: "en",
      transport_type: "beacon"
    });
  }
}

function limpiar() {
  ["cr", "edad", "meta", "peso"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });

  const sexo = document.getElementById("sexo");
  if (sexo) sexo.value = "";

  hide(document.getElementById("errores"));

  ["res-egfr", "res-cl", "res-mant", "res-carga", "res-notas"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.textContent = "";
  });
}

/* =========================================================
   BETA-LACTAMS TABLE FILTER & SEARCH
========================================================= */
function initBetaLactamsTable() {
  const searchInput = document.getElementById("buscarAntibiotico");
  const btnTodos = document.getElementById("btnTodos");
  const btnIC = document.getElementById("btnIC");
  const counterEl = document.getElementById("contadorResultados");
  const rows = Array.from(document.querySelectorAll("#tablaBetalactamicos tbody tr"));

  if (!rows.length) return;

  let onlyIC = false;

  function applyFilter() {
    const query = (searchInput?.value || "").trim().toLowerCase();
    let visibleCount = 0;

    rows.forEach((row) => {
      const drugData = (row.getAttribute("data-antibiotico") || "").toLowerCase();
      const rowText = (row.textContent || "").toLowerCase();
      const admitsIC = row.getAttribute("data-ic") === "si";

      const matchesQuery = !query || drugData.includes(query) || rowText.includes(query);
      const matchesIC = !onlyIC || admitsIC;

      const isVisible = matchesQuery && matchesIC;
      row.style.display = isVisible ? "" : "none";
      if (isVisible) visibleCount += 1;
    });

    if (counterEl) {
      const filterLabel = onlyIC ? " (continuous infusion eligible)" : "";
      counterEl.textContent = `Showing ${visibleCount} of ${rows.length} beta-lactams${filterLabel}.`;
    }
  }

  searchInput?.addEventListener("input", applyFilter);

  btnTodos?.addEventListener("click", () => {
    onlyIC = false;
    btnTodos.classList.add("active");
    btnTodos.setAttribute("aria-pressed", "true");
    btnIC?.classList.remove("active");
    btnIC?.setAttribute("aria-pressed", "false");
    applyFilter();
  });

  btnIC?.addEventListener("click", () => {
    onlyIC = true;
    btnIC.classList.add("active");
    btnIC.setAttribute("aria-pressed", "true");
    btnTodos?.classList.remove("active");
    btnTodos?.setAttribute("aria-pressed", "false");
    applyFilter();
  });

  applyFilter();
}

document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  document.getElementById("btnCalcular")?.addEventListener("click", calcular);
  document.getElementById("btnLimpiar")?.addEventListener("click", limpiar);
  initBetaLactamsTable();
});
