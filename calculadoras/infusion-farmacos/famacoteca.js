(() => {
  "use strict";

  /* =========================================================
     TOGGLE FICHAS
  ========================================================= */
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".toggle-sheet");
    if (!btn) return;

    const card = btn.closest(".drug-card");
    const sheet = card?.querySelector(".drug-sheet");
    if (!sheet) return;

    const isHidden = sheet.classList.toggle("hidden");
    btn.setAttribute("aria-expanded", String(!isHidden));
    btn.textContent = isHidden ? "Ver ficha" : "Ocultar ficha";
  });

  /* =========================================================
     CALCULADORAS DE INFUSIÓN ESTÁNDAR
  ========================================================= */
  document.addEventListener("input", (e) => {
    const card = e.target.closest(".drug-card");
    if (card) calcCard(card);
  });

  document.addEventListener("change", (e) => {
    const card = e.target.closest(".drug-card");
    if (card) calcCard(card);
  });

  function calcCard(card) {
    const type = card.dataset.calc;
    if (!type || type === "custom") return;

    const dil = card.querySelector(".dilucion")?.selectedOptions[0];
    if (!dil) return;

    const vel = parseFloat(card.querySelector(".velocidad")?.value);
    const peso = parseFloat(card.querySelector(".peso")?.value);

    const outConc = card.querySelector(".concentracion");
    const outRes = card.querySelector(".resultado");
    if (!outRes) return;

    let conc = NaN;
    let res = NaN;
    let unit = "";

    if (type === "mcg-kg-min") {
      conc = Number(dil.dataset.mcgPerMl);
      unit = "mcg/kg/min";
      if (outConc) outConc.textContent = Number.isFinite(conc) ? `${conc} mcg/ml` : "—";
      if (vel > 0 && peso > 0 && Number.isFinite(conc)) res = (vel * conc) / (peso * 60);
    } else if (type === "mcg-min") {
      conc = Number(dil.dataset.mcgPerMl);
      unit = "mcg/min";
      if (outConc) outConc.textContent = Number.isFinite(conc) ? `${conc} mcg/ml` : "—";
      if (vel > 0 && Number.isFinite(conc)) res = (vel * conc) / 60;
    } else if (type === "mcg-kg-h" || type === "mcg-kg-hr") {
      conc = Number(dil.dataset.mcgPerMl);
      unit = type === "mcg-kg-h" ? "mcg/kg/h" : "mcg/kg/hr";
      if (outConc) outConc.textContent = Number.isFinite(conc) ? `${conc} mcg/ml` : "—";
      if (vel > 0 && peso > 0 && Number.isFinite(conc)) res = (vel * conc) / peso;
    } else if (type === "mg-kg-h" || type === "mg-kg-hr") {
      conc = Number(dil.dataset.mgPerMl);
      unit = type === "mg-kg-h" ? "mg/kg/h" : "mg/kg/hr";
      if (outConc) outConc.textContent = Number.isFinite(conc) ? `${conc} mg/ml` : "—";
      if (vel > 0 && peso > 0 && Number.isFinite(conc)) res = (vel * conc) / peso;
    } else if (type === "mg-min") {
      conc = Number(dil.dataset.mgPerMl);
      unit = "mg/min";
      if (outConc) outConc.textContent = Number.isFinite(conc) ? `${conc} mg/ml` : "—";
      if (vel > 0 && Number.isFinite(conc)) res = (vel * conc) / 60;
    } else if (type === "ui-min") {
      conc = Number(dil.dataset.uiPerMl);
      unit = "UI/min";
      if (outConc) outConc.textContent = Number.isFinite(conc) ? `${conc} UI/ml` : "—";
      if (vel > 0 && Number.isFinite(conc)) res = (vel * conc) / 60;
    } else if (type === "mg-hr") {
      conc = Number(dil.dataset.mgPerMl);
      unit = "mg/h";
      if (outConc) outConc.textContent = Number.isFinite(conc) ? `${conc} mg/ml` : "—";
      if (vel > 0 && Number.isFinite(conc)) res = vel * conc;
    }

    outRes.textContent = Number.isFinite(res) && res > 0 ? `${res.toFixed(2)} ${unit}` : "—";
  }

  /* =========================================================
     CALCULADORAS PERSONALIZADAS: OSMÓTICOS Y TROMBOLÍTICOS
  ========================================================= */
  function num(id) {
    const el = document.getElementById(id);
    if (!el || el.value === "") return null;
    const v = Number(el.value);
    return Number.isFinite(v) ? v : null;
  }

  function setHTML(id, html) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  }

  // 1. Solución fisiológica hipertónica al 3%
  function calcularNaCl3() {
    const presSelect = document.getElementById("nacl3_ampolla");
    const opt = presSelect?.selectedOptions[0];
    const ampMeq = Number(opt?.dataset.meq || 33);
    const ampVol = Number(opt?.dataset.vol || 10);
    const ampLabel = opt?.textContent || "Ampolla NaCl 20% 10 mL (33 mEq)";

    // Preparación estándar ~3% a partir de 450 mL SF 0.9% (66 mEq)
    // Objetivo ~264 mEq en ~510 mL (≈ 3% / 513 mEq/L) -> faltan ~198 mEq
    const meqNecesariosPrep = 264 - 66; // 198 mEq
    const numAmpollasStd = Math.round(meqNecesariosPrep / ampMeq);
    const meqTotalesPrep = 66 + numAmpollasStd * ampMeq;
    const volTotalPrep = 450 + numAmpollasStd * ampVol;
    const concPct = ((meqTotalesPrep / 17.1) / volTotalPrep) * 100;

    setHTML(
      "nacl3_prep_out",
      `<strong>Preparación sugerida (~3%):</strong> 450 mL de SF 0,9% (66 mEq) + <strong>${numAmpollasStd} ampolla(s)</strong> de ${ampLabel}<br>
       <strong>Total mezcla:</strong> ${meqTotalesPrep.toFixed(0)} mEq de Na⁺ en ${volTotalPrep} mL (concentración aprox. ${concPct.toFixed(2)}% · ${(meqTotalesPrep * 1000 / volTotalPrep).toFixed(0)} mEq/L).<br>
       <strong>Bolo osmótico rápido:</strong> 150 mL en 20 minutos (aporta aprox. ${((150 / volTotalPrep) * meqTotalesPrep).toFixed(1)} mEq de Na⁺).`
    );

    // Carga lenta de sodio / reposición de déficit en 8 horas
    const peso = num("nacl3_peso");
    const naActual = num("nacl3_na_act");
    const naDeseado = num("nacl3_na_des");

    if (peso === null || naActual === null || naDeseado === null) {
      setHTML(
        "nacl3_lenta_out",
        "Complete peso, Na⁺ plasmático actual y Na⁺ deseado para calcular la reposición lenta en 8 horas."
      );
      return;
    }

    if (peso <= 0 || naDeseado <= naActual) {
      setHTML(
        "nacl3_lenta_out",
        "Verifique que el peso sea > 0 y que el Na⁺ deseado sea mayor que el Na⁺ plasmático actual."
      );
      return;
    }

    const meq8h = ((naDeseado - naActual) * 0.6 * peso) / 3;
    const meqBase500 = 77; // 500 mL SF 0.9%
    const meqExtra = Math.max(0, meq8h - meqBase500);
    const ampollasExtra = meqExtra / ampMeq;
    const ampollasRedondeadas = Math.round(ampollasExtra * 10) / 10;
    const volFinal500 = 500 + ampollasExtra * ampVol;
    const ritmoMlH = volFinal500 / 8;

    setHTML(
      "nacl3_lenta_out",
      `<strong>Sodio a administrar en 8 horas:</strong> ${meq8h.toFixed(1)} mEq<br>
       <strong>Armado con SF 0,9% 500 mL (77 mEq):</strong> añadir <strong>${ampollasRedondeadas.toFixed(1)} ampolla(s)</strong> de ${ampLabel} (${meqExtra.toFixed(1)} mEq adicionales).<br>
       <strong>Volumen total estimado:</strong> ${volFinal500.toFixed(0)} mL → infundir a <strong>${ritmoMlH.toFixed(1)} mL/h</strong> durante 8 horas.<br>
       <em>Controlar natremia cada 2–4 h y respetar límites seguros de corrección (≤ 6–8 mEq/L en 24 h).</em>`
    );
  }

  // 2. Manitol 15% o 20%
  function calcularManitol() {
    const peso = num("mani_peso");
    const dosisKg = num("mani_dosis");
    const concPct = num("mani_conc"); // 15 o 20

    if (peso === null || dosisKg === null || concPct === null || peso <= 0 || dosisKg <= 0) {
      setHTML("mani_out", "Ingrese peso (kg) y dosis deseada (0,25 a 1 g/kg).");
      return;
    }

    const gramos = peso * dosisKg;
    const gPorMl = concPct / 100; // 20% -> 0.20 g/mL; 15% -> 0.15 g/mL
    const ml = gramos / gPorMl;

    setHTML(
      "mani_out",
      `<strong>Dosis total:</strong> ${gramos.toFixed(1)} g<br>
       <strong>Volumen a administrar (Manitol ${concPct}%):</strong> ${ml.toFixed(0)} mL IV en 15–30 min.`
    );
  }

  // 3. Alteplasa (rtPA)
  function calcularAlteplasa() {
    const indicacion = document.getElementById("alt_ind")?.value;
    const peso = num("alt_peso");

    if (!indicacion || peso === null || peso <= 0) {
      setHTML("alt_out", "Seleccione la indicación clínica e ingrese el peso del paciente (kg).");
      return;
    }

    if (indicacion === "acv") {
      const dosisTotal = Math.min(peso * 0.9, 90);
      const bolo = dosisTotal * 0.1;
      const infusion = dosisTotal * 0.9;

      setHTML(
        "alt_out",
        `<strong>ACV isquémico · Dosis total (0,9 mg/kg, máx. 90 mg):</strong> ${dosisTotal.toFixed(1)} mg<br>
         • <strong>Bolo IV inicial (10% en 1 min):</strong> ${bolo.toFixed(1)} mg<br>
         • <strong>Infusión continua (90% en 60 min):</strong> ${infusion.toFixed(1)} mg (${infusion.toFixed(1)} mL/h si dilución 1 mg/mL)`
      );
    } else if (indicacion === "iam") {
      const bolo = 15;
      const inf30 = Math.min(peso * 0.75, 50);
      const inf60 = Math.min(peso * 0.5, 35);
      const total = Math.min(bolo + inf30 + inf60, 100);

      setHTML(
        "alt_out",
        `<strong>IAMCEST · Esquema acelerado (máx. 100 mg):</strong> ${total.toFixed(1)} mg totales<br>
         • <strong>Bolo IV inicial:</strong> 15,0 mg<br>
         • <strong>Infusión en 30 min (0,75 mg/kg, máx. 50 mg):</strong> ${inf30.toFixed(1)} mg<br>
         • <strong>Infusión en 60 min (0,50 mg/kg, máx. 35 mg):</strong> ${inf60.toFixed(1)} mg`
      );
    }
  }

  // 4. Tenecteplasa (TNK)
  function calcularTenecteplasa() {
    const indicacion = document.getElementById("tnk_ind")?.value;
    const peso = num("tnk_peso");
    const mayor75 = document.getElementById("tnk_75")?.value === "si";

    if (!indicacion || peso === null || peso <= 0) {
      setHTML("tnk_out", "Seleccione la indicación clínica e ingrese el peso del paciente (kg).");
      return;
    }

    if (indicacion === "acv") {
      const dosis = Math.min(peso * 0.25, 25);
      setHTML(
        "tnk_out",
        `<strong>ACV isquémico · Bolo único IV (0,25 mg/kg, máx. 25 mg):</strong> ${dosis.toFixed(1)} mg en bolo IV de 5–10 segundos.`
      );
    } else if (indicacion === "iam") {
      let dosis = 30;
      if (peso >= 90) dosis = 50;
      else if (peso >= 80) dosis = 45;
      else if (peso >= 70) dosis = 40;
      else if (peso >= 60) dosis = 35;

      const dosisFinal = mayor75 ? dosis / 2 : dosis;
      const notaEdad = mayor75
        ? `<br><em>Se aplicó reducción del 50% por edad ≥ 75 años (dosis estándar por peso: ${dosis} mg).</em>`
        : "";

      setHTML(
        "tnk_out",
        `<strong>IAMCEST · Bolo único IV:</strong> ${dosisFinal.toFixed(1)} mg (dosis máx. 50 mg)${notaEdad}`
      );
    }
  }

  /* =========================================================
     FILTRO DE FÁRMACOS
  ========================================================= */
  document.addEventListener("DOMContentLoaded", () => {
    const qInput = document.getElementById("q");
    const grupoSelect = document.getElementById("grupo");
    const resetBtn = document.getElementById("btnReset");
    const cards = Array.from(document.querySelectorAll(".drug-card"));
    const headers = Array.from(document.querySelectorAll("main h2[id]"));

    function filtrar() {
      const texto = (qInput?.value || "").toLowerCase().trim();
      const grupo = grupoSelect?.value || "all";

      cards.forEach((card) => {
        const nombre = card.querySelector("h3")?.textContent.toLowerCase() || "";
        const cardGrupo = card.dataset.group;

        const visible =
          nombre.includes(texto) &&
          (grupo === "all" || grupo === cardGrupo);

        card.style.display = visible ? "" : "none";
      });

      headers.forEach((h2) => {
        let tieneVisible = false;
        let el = h2.nextElementSibling;

        while (el && !el.matches("h2")) {
          if (el.classList.contains("drug-card") && el.style.display !== "none") {
            tieneVisible = true;
            break;
          }
          el = el.nextElementSibling;
        }

        h2.style.display = tieneVisible ? "" : "none";
      });
    }

    qInput?.addEventListener("input", filtrar);
    grupoSelect?.addEventListener("change", filtrar);

    resetBtn?.addEventListener("click", () => {
      if (qInput) qInput.value = "";
      if (grupoSelect) grupoSelect.value = "all";
      filtrar();
    });

    // Listeners de calculadoras personalizadas
    ["nacl3_ampolla", "nacl3_peso", "nacl3_na_act", "nacl3_na_des"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", calcularNaCl3);
        el.addEventListener("change", calcularNaCl3);
      }
    });
    calcularNaCl3();

    ["mani_peso", "mani_dosis", "mani_conc"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", calcularManitol);
        el.addEventListener("change", calcularManitol);
      }
    });

    ["alt_ind", "alt_peso"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", calcularAlteplasa);
        el.addEventListener("change", calcularAlteplasa);
      }
    });

    ["tnk_ind", "tnk_peso", "tnk_75"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", calcularTenecteplasa);
        el.addEventListener("change", calcularTenecteplasa);
      }
    });
  });
})();
