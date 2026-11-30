/* =========================================================
   ICU Drug Formulary - EN Script
   Critical Care Tools
========================================================= */

/* =========================
   1. TOGGLE DRUG SHEETS
========================= */
document.addEventListener("click", function (e) {
  const btn = e.target.closest(".toggle-sheet");
  if (!btn) return;

  const card = btn.closest(".drug-card");
  const sheet = card?.querySelector(".drug-sheet");
  if (!sheet) return;

  sheet.classList.toggle("hidden");
  const isOpen = !sheet.classList.contains("hidden");
  btn.textContent = isOpen ? "Hide sheet" : "View sheet";
  btn.setAttribute("aria-expanded", String(isOpen));
});

/* =========================
   2. STANDARD INFUSION ENGINE
========================= */
function calculateStandard(card) {
  const type = card.dataset.calc;
  if (!type || type === "custom" || type === "none") return;

  const dilution = card.querySelector(".dilucion")?.selectedOptions[0];
  const rate = parseFloat(card.querySelector(".velocidad")?.value);
  const weight = parseFloat(card.querySelector(".peso")?.value);

  const outConc = card.querySelector(".concentracion");
  const outRes = card.querySelector(".resultado");
  if (!outRes) return;

  if (!dilution || !dilution.value) {
    if (outConc) outConc.textContent = "—";
    outRes.textContent = "—";
    return;
  }

  let conc = 0;
  let res;
  let unit = "";
  let concLabel = "mcg/ml";

  if (type === "mcg-kg-min") {
    conc = Number(dilution.dataset.mcgPerMl) || 0;
    unit = "mcg/kg/min";
    concLabel = "mcg/ml";
    if (rate > 0 && weight > 0) {
      res = (rate * conc) / (weight * 60);
    }
  } else if (type === "mcg-min") {
    conc = Number(dilution.dataset.mcgPerMl) || 0;
    unit = "mcg/min";
    concLabel = "mcg/ml";
    if (rate > 0) {
      res = (rate * conc) / 60;
    }
  } else if (type === "mcg-kg-h" || type === "mcg-kg-hr") {
    conc = Number(dilution.dataset.mcgPerMl) || 0;
    unit = "mcg/kg/h";
    concLabel = "mcg/ml";
    if (rate > 0 && weight > 0) {
      res = (rate * conc) / weight;
    }
  } else if (type === "mg-kg-h" || type === "mg-kg-hr") {
    conc = Number(dilution.dataset.mgPerMl) || 0;
    unit = "mg/kg/h";
    concLabel = "mg/ml";
    if (rate > 0 && weight > 0) {
      res = (rate * conc) / weight;
    }
  } else if (type === "mg-min") {
    conc = Number(dilution.dataset.mgPerMl) || 0;
    unit = "mg/min";
    concLabel = "mg/ml";
    if (rate > 0) {
      res = (rate * conc) / 60;
    }
  } else if (type === "mg-hr" || type === "mg-h") {
    conc = Number(dilution.dataset.mgPerMl) || 0;
    unit = "mg/h";
    concLabel = "mg/ml";
    if (rate > 0) {
      res = rate * conc;
    }
  } else if (type === "ui-min") {
    conc = Number(dilution.dataset.uiPerMl) || 0;
    unit = "IU/min";
    concLabel = "IU/ml";
    if (rate > 0) {
      res = (rate * conc) / 60;
    }
  }

  if (outConc) {
    outConc.textContent = conc > 0 ? `${conc} ${concLabel}` : "—";
  }

  if (res !== undefined && Number.isFinite(res)) {
    outRes.textContent = `${res.toFixed(2)} ${unit}`;
  } else {
    outRes.textContent = "—";
  }
}

/* =========================
   3. CUSTOM CALCULATORS (OSMOTIC & THROMBOLYTICS)
========================= */
function updateHypertonicSaline() {
  const ampSelect = document.getElementById("nacl3_ampolla");
  const prepOut = document.getElementById("nacl3_prep_out");
  const slowOut = document.getElementById("nacl3_lenta_out");

  if (ampSelect && prepOut) {
    const opt = ampSelect.selectedOptions[0];
    const ampMeq = Number(opt?.dataset.meq) || 33;
    const ampVol = Number(opt?.dataset.vol) || 10;

    // Target 3% NaCl (513 mEq/L -> ~256.5 mEq in 500 mL total)
    // Base 500 mL 0.9% NS = 77 mEq -> needs ~180 mEq added
    const neededMeq = 256.5 - 77;
    const numAmps = Math.max(1, Math.round((neededMeq / ampMeq) * 10) / 10);
    const volToRemove = Math.round(numAmps * ampVol);
    const totalMeq = Math.round(77 + numAmps * ampMeq);

    prepOut.innerHTML =
      `<strong>3% NaCl Preparation (500 mL final bag):</strong><br>` +
      `Remove <strong>${volToRemove} mL</strong> from a 500 mL 0.9% NS bag (77 mEq) and add ` +
      `<strong>${numAmps} ampoules</strong> (${Math.round(numAmps * ampMeq)} mEq) of selected hypertonic NaCl ` +
      `(total ≈ <strong>${totalMeq} mEq / 500 mL</strong>, ~513 mEq/L).<br>` +
      `<strong>Rapid osmotic bolus (severe symptomatic hyponatremia / acute ICP crisis):</strong> ` +
      `<strong>150 mL IV over 20 minutes</strong> (may repeat once if symptoms persist while checking serum Na⁺).`;
  }

  if (slowOut) {
    const weight = parseFloat(document.getElementById("nacl3_peso")?.value);
    const naAct = parseFloat(document.getElementById("nacl3_na_act")?.value);
    const naDes = parseFloat(document.getElementById("nacl3_na_des")?.value);

    if (!(weight > 0) || !(naAct > 0) || !(naDes > 0)) {
      slowOut.textContent = "Enter weight, current Na⁺, and target Na⁺ to calculate the 8-hour sodium replacement.";
      return;
    }

    if (naDes <= naAct) {
      slowOut.textContent = "Target Na⁺ must be greater than current plasma Na⁺.";
      return;
    }

    const deltaNa = naDes - naAct;
    const totalDeficit = deltaNa * 0.6 * weight;
    const meq8h = totalDeficit / 3;
    const opt = ampSelect?.selectedOptions[0];
    const ampMeq = Number(opt?.dataset.meq) || 33;
    const ampVol = Number(opt?.dataset.vol) || 10;

    const extraMeqNeeded = Math.max(0, meq8h - 77);
    const ampsNeeded = extraMeqNeeded / ampMeq;
    const mlAdded = ampsNeeded * ampVol;
    const totalVol = 500 + mlAdded;
    const rate8h = totalVol / 8;

    let warning = "";
    if (deltaNa > 8) {
      warning = `<br><strong>Safety alert:</strong> Planned rise (${deltaNa.toFixed(1)} mEq/L) exceeds 8 mEq/L; limit 24-hour correction to ≤ 6–8 mEq/L to prevent osmotic demyelination.`;
    }

    slowOut.innerHTML =
      `<strong>Total sodium deficit:</strong> ${totalDeficit.toFixed(1)} mEq · ` +
      `<strong>8-hour sodium target:</strong> <strong>${meq8h.toFixed(1)} mEq</strong><br>` +
      `<strong>Preparation on 500 mL 0.9% NS (77 mEq):</strong> Add <strong>${extraMeqNeeded.toFixed(1)} mEq</strong> ` +
      `(${ampsNeeded.toFixed(1)} ampoules ≈ ${mlAdded.toFixed(0)} mL) → Infuse <strong>${totalVol.toFixed(0)} mL over 8 h</strong> ` +
      `(<strong>${rate8h.toFixed(1)} mL/h</strong>).${warning}`;
  }
}

function updateMannitol() {
  const out = document.getElementById("mani_out");
  if (!out) return;

  const weight = parseFloat(document.getElementById("mani_peso")?.value);
  const doseGKg = parseFloat(document.getElementById("mani_dosis")?.value);
  const concPct = parseFloat(document.getElementById("mani_conc")?.value) || 20;

  if (!(weight > 0) || !(doseGKg > 0)) {
    out.textContent = "Enter body weight and dose (g/kg) to calculate grams and milliliters.";
    return;
  }

  const grams = weight * doseGKg;
  const gPerMl = concPct / 100;
  const volumeMl = grams / gPerMl;

  out.innerHTML =
    `<strong>Total dose:</strong> <strong>${grams.toFixed(1)} g</strong> (${doseGKg} g/kg) · ` +
    `<strong>Volume (${concPct}%):</strong> <strong>${volumeMl.toFixed(0)} mL</strong> IV over 15–30 minutes.`;
}

function updateAlteplase() {
  const out = document.getElementById("alt_out");
  if (!out) return;

  const ind = document.getElementById("alt_ind")?.value || "acv";
  const weight = parseFloat(document.getElementById("alt_peso")?.value);

  if (!(weight > 0)) {
    out.textContent = "Select indication and enter weight to calculate bolus and infusion.";
    return;
  }

  if (ind === "acv") {
    const total = Math.min(weight * 0.9, 90);
    const bolus = total * 0.1;
    const infusion = total * 0.9;
    out.innerHTML =
      `<strong>Acute Ischemic Stroke (0.9 mg/kg, max 90 mg):</strong><br>` +
      `Total dose: <strong>${total.toFixed(1)} mg</strong> · ` +
      `IV Bolus (10% over 1 min): <strong>${bolus.toFixed(1)} mg</strong> · ` +
      `Infusion (90% over 60 min): <strong>${infusion.toFixed(1)} mg</strong> (${infusion.toFixed(1)} mL/h if 1 mg/mL).`;
  } else {
    const bolus = 15;
    const inf30 = Math.min(weight * 0.75, 50);
    const inf60 = Math.min(weight * 0.5, 35);
    const total = Math.min(bolus + inf30 + inf60, 100);
    out.innerHTML =
      `<strong>STEMI Accelerated Regimen (max 100 mg):</strong><br>` +
      `Initial IV Bolus: <strong>15 mg</strong> · ` +
      `Next 30 min (0.75 mg/kg, max 50 mg): <strong>${inf30.toFixed(1)} mg</strong> · ` +
      `Next 60 min (0.5 mg/kg, max 35 mg): <strong>${inf60.toFixed(1)} mg</strong> · ` +
      `Total dose: <strong>${total.toFixed(1)} mg</strong>.`;
  }
}

function updateTenecteplase() {
  const out = document.getElementById("tnk_out");
  if (!out) return;

  const ind = document.getElementById("tnk_ind")?.value || "acv";
  const weight = parseFloat(document.getElementById("tnk_peso")?.value);
  const age75 = document.getElementById("tnk_75")?.value === "si";

  if (!(weight > 0)) {
    out.textContent = "Select indication and enter weight to calculate single IV bolus.";
    return;
  }

  if (ind === "acv") {
    const dose = Math.min(weight * 0.25, 25);
    out.innerHTML =
      `<strong>Acute Ischemic Stroke (0.25 mg/kg, max 25 mg):</strong><br>` +
      `Single IV bolus over 5 seconds: <strong>${dose.toFixed(1)} mg</strong>.`;
  } else {
    let dose = 30;
    if (weight >= 90) dose = 50;
    else if (weight >= 80) dose = 45;
    else if (weight >= 70) dose = 40;
    else if (weight >= 60) dose = 35;

    if (age75) {
      dose = dose * 0.5;
    }

    out.innerHTML =
      `<strong>STEMI Weight-Tiered Single IV Bolus${age75 ? " (50% reduced for age ≥ 75 yr)" : ""}:</strong><br>` +
      `Single IV bolus over 5 seconds: <strong>${dose.toFixed(1)} mg</strong>.`;
  }
}

document.addEventListener("input", function (e) {
  const card = e.target.closest(".drug-card");
  if (card) calculateStandard(card);

  if (e.target.closest("#nacl3_peso, #nacl3_na_act, #nacl3_na_des")) updateHypertonicSaline();
  if (e.target.closest("#mani_peso, #mani_dosis")) updateMannitol();
  if (e.target.closest("#alt_peso")) updateAlteplase();
  if (e.target.closest("#tnk_peso")) updateTenecteplase();
});

document.addEventListener("change", function (e) {
  const card = e.target.closest(".drug-card");
  if (card) calculateStandard(card);

  if (e.target.closest("#nacl3_ampolla")) updateHypertonicSaline();
  if (e.target.closest("#mani_conc")) updateMannitol();
  if (e.target.closest("#alt_ind")) updateAlteplase();
  if (e.target.closest("#tnk_ind, #tnk_75")) updateTenecteplase();
});

/* =========================
   4. SEARCH + GROUP FILTER
========================= */
document.addEventListener("DOMContentLoaded", function () {
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  updateHypertonicSaline();

  const searchInput = document.getElementById("q");
  const groupSelect = document.getElementById("grupo");
  const resetButton = document.getElementById("btnReset");
  const cards = document.querySelectorAll(".drug-card");
  const sectionTitles = document.querySelectorAll("main > h2");

  if (!searchInput || !groupSelect) return;

  function filterDrugs() {
    const searchText = searchInput.value.toLowerCase().trim();
    const selectedGroup = groupSelect.value;

    cards.forEach((card) => {
      const name = card.querySelector("h3")?.textContent.toLowerCase() || "";
      const sub = card.querySelector(".muted")?.textContent.toLowerCase() || "";
      const group = card.dataset.group;

      const isVisible =
        (name.includes(searchText) || sub.includes(searchText)) &&
        (selectedGroup === "all" || selectedGroup === group);

      card.style.display = isVisible ? "" : "none";
    });

    sectionTitles.forEach((title) => {
      let hasVisible = false;
      let element = title.nextElementSibling;

      while (element && !element.matches("h2")) {
        if (
          element.classList.contains("drug-card") &&
          element.style.display !== "none"
        ) {
          hasVisible = true;
          break;
        }
        element = element.nextElementSibling;
      }

      title.style.display = hasVisible ? "" : "none";
    });
  }

  searchInput.addEventListener("input", filterDrugs);
  groupSelect.addEventListener("change", filterDrugs);

  if (resetButton) {
    resetButton.addEventListener("click", function () {
      searchInput.value = "";
      groupSelect.value = "all";
      filterDrugs();
    });
  }
});
