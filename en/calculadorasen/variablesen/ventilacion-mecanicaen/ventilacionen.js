/* =========================================================
   Mechanical Ventilation - EN Script
   Critical Care Tools
========================================================= */

function setHTML(id, html) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = html;
}

function numVal(id) {
  const el = document.getElementById(id);
  if (!el || el.value === "") return null;
  const v = Number(el.value);
  return Number.isFinite(v) ? v : null;
}

document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  setHTML("resultadoPeso", "");
  setHTML("resultadoPCO2", "");
  setHTML("resultadoPCO2Detalle", "");
  setHTML("resultadoDeltaP", "");
  setHTML("interpretacionDeltaP", "");
  setHTML("resultadoResistivo", "");
  setHTML("interpretacionResistivo", "");

  const ptpBtn = document.getElementById("ptp-btn");
  if (ptpBtn) {
    ptpBtn.addEventListener("click", calculateTranspulmonary);
  }
});

/* =========================================================
   PREDICTED BODY WEIGHT (PBW - ARDSnet)
========================================================= */
function calcularPesoIdeal() {
  const height = numVal("talla");
  const sex = document.getElementById("sexo")?.value;

  if (height === null || height < 80 || height > 250) {
    setHTML("resultadoPeso", "Enter a valid height (80–250 cm).");
    return;
  }

  if (!sex) {
    setHTML("resultadoPeso", "Select sex.");
    return;
  }

  const base = sex === "hombre" ? 50 : 45.5;
  const pbw = base + 0.91 * (height - 152.4);

  const vt6 = pbw * 6;
  const vt7 = pbw * 7;
  const vt8 = pbw * 8;

  setHTML(
    "resultadoPeso",
    `<strong>PBW:</strong> ${pbw.toFixed(1)} kg<br>
     <strong>Protective VT:</strong><br>
     • 6 mL/kg → <strong>${vt6.toFixed(0)} mL</strong><br>
     • 7 mL/kg → <strong>${vt7.toFixed(0)} mL</strong><br>
     • 8 mL/kg → <strong>${vt8.toFixed(0)} mL</strong>`
  );
}

/* =========================================================
   PCO2 ADJUSTMENT
========================================================= */
function ajustarPCO2() {
  const pco2Current = numVal("pco2Act");
  const pco2Target = numVal("pco2Des");

  if (pco2Current === null || pco2Target === null || pco2Current <= 0 || pco2Target <= 0) {
    setHTML("resultadoPCO2", "Enter current and target PCO₂ values (> 0).");
    setHTML("resultadoPCO2Detalle", "");
    return;
  }

  let minuteVentCurrent = numVal("vmin_actual");
  const rr = numVal("fr_actual");
  const vt = numVal("vt_actual");

  if ((minuteVentCurrent === null || minuteVentCurrent <= 0) && rr && vt) {
    minuteVentCurrent = (rr * vt) / 1000;
  }

  if (minuteVentCurrent === null || minuteVentCurrent <= 0) {
    setHTML("resultadoPCO2", "Enter minute ventilation or RR + VT.");
    setHTML("resultadoPCO2Detalle", "");
    return;
  }

  const ratio = pco2Current / pco2Target;
  const minuteVentTarget = minuteVentCurrent * ratio;

  setHTML(
    "resultadoPCO2",
    `<strong>Target minute ventilation:</strong> ${minuteVentTarget.toFixed(2)} L/min`
  );

  let detail =
    `<strong>Applied ratio:</strong> ${ratio.toFixed(2)}×<br>` +
    `<strong>Current minute ventilation:</strong> ${minuteVentCurrent.toFixed(2)} L/min<br>` +
    `<strong>Target minute ventilation:</strong> ${minuteVentTarget.toFixed(2)} L/min<br>`;

  if (rr !== null && rr > 0) {
    const rrTarget = rr * ratio;
    detail += `• <strong>Suggested RR</strong> (if VT is kept constant): ${rrTarget.toFixed(0)} breaths/min<br>`;
    detail += `• <strong>Change in RR</strong>: ${(rrTarget - rr).toFixed(0)} breaths/min<br>`;
  }

  if (vt !== null && vt > 0) {
    const vtMax = vt * ratio;
    detail += `• <strong>Estimated VT</strong> (if RR is kept constant): ${vtMax.toFixed(0)} mL<br>`;
    detail += `• <strong>Change in VT</strong>: ${(vtMax - vt).toFixed(0)} mL<br>`;
  }

  detail += `<em>Note: adjust while prioritizing lung safety (protective VT, plateau pressure, ΔP, auto-PEEP, etc.).</em>`;

  setHTML("resultadoPCO2Detalle", detail);
}

/* =========================================================
   DRIVING PRESSURE & COMPLIANCE
========================================================= */
function calcularDeltaP() {
  const pplat = numVal("pplat");
  const peep = numVal("peep");
  const vt = numVal("vt");

  if (pplat === null || peep === null || vt === null) {
    setHTML("resultadoDeltaP", "⚠️ Complete all fields.");
    setHTML("interpretacionDeltaP", "");
    return;
  }

  const deltaP = pplat - peep;

  if (deltaP <= 0) {
    setHTML("resultadoDeltaP", "⚠️ Invalid ΔP (Plateau pressure must be greater than PEEP).");
    setHTML("interpretacionDeltaP", "");
    return;
  }

  const compliance = vt / deltaP;

  setHTML(
    "resultadoDeltaP",
    `ΔP: <b>${deltaP.toFixed(1)} cmH₂O</b><br>
     Compliance: <b>${compliance.toFixed(1)} mL/cmH₂O</b>`
  );

  let interpretation = "";

  if (deltaP <= 15) {
    interpretation += "ΔP within protective range. ";
  } else {
    interpretation += "Elevated ΔP → increased risk of lung injury. ";
  }

  if (compliance > 50) {
    interpretation += "Preserved compliance.";
  } else if (compliance >= 30) {
    interpretation += "Moderately reduced compliance.";
  } else {
    interpretation += "Severely reduced compliance (possible ARDS or chest wall load).";
  }

  setHTML("interpretacionDeltaP", interpretation);
}

/* =========================================================
   RESISTIVE COMPONENT
========================================================= */
function calcularComponenteResistivo() {
  const ppeak = numVal("ppico");
  const pplat = numVal("pplat_res");
  const flowMin = numVal("flujo_insp");

  const result = document.getElementById("resultadoResistivo");
  const interpretation = document.getElementById("interpretacionResistivo");

  if (!result || !interpretation) return;

  result.innerHTML = "";
  interpretation.textContent = "";

  if (ppeak === null || pplat === null) {
    result.textContent = "⚠️ Complete Peak Pressure and Plateau Pressure.";
    return;
  }

  if (ppeak < pplat) {
    result.textContent = "⚠️ Peak pressure cannot be lower than plateau pressure.";
    return;
  }

  const resistiveComponent = ppeak - pplat;

  let resultText = `Resistive component: <b>${resistiveComponent.toFixed(1)} cmH₂O</b>`;
  let interpretationText = "";

  if (resistiveComponent <= 5) {
    interpretationText = "Resistive component within expected range.";
  } else if (resistiveComponent <= 10) {
    interpretationText = "Mildly increased resistive component. Interpret according to flow.";
  } else {
    interpretationText = "Elevated resistive component. May suggest increased resistance or high flow.";
  }

  if (flowMin !== null && flowMin > 0) {
    const flowSec = flowMin / 60;
    const raw = resistiveComponent / flowSec;

    resultText +=
      `<br>Flow: <b>${flowMin.toFixed(1)} L/min</b> (${flowSec.toFixed(2)} L/s)` +
      `<br>Airway resistance (Raw): <b>${raw.toFixed(1)} cmH₂O/L/s</b>`;

    if (raw < 10) {
      interpretationText += " Airway resistance within expected range.";
    } else if (raw <= 15) {
      interpretationText += " Moderately increased airway resistance.";
    } else {
      interpretationText += " Elevated airway resistance, suggesting significant obstruction (bronchospasm, secretions, or kinked tube).";
    }
  } else {
    interpretationText += " Enter inspiratory flow in L/min to calculate airway resistance (Raw).";
  }

  result.innerHTML = resultText;
  interpretation.textContent = interpretationText;
}

/* =========================================================
   TRANSPULMONARY PRESSURE & MECHANICS
========================================================= */
function calculateTranspulmonary() {
  const pplat = numVal("ptp-pplat");
  const peep = numVal("ptp-peep");
  const pesInsp = numVal("ptp-pes-insp");
  const pesExp = numVal("ptp-pes-exp");
  const vt = numVal("ptp-vt");

  if ([pplat, peep, pesInsp, pesExp, vt].includes(null) || vt <= 0) {
    setHTML("ptp-pl-insp", "--");
    setHTML("ptp-pl-exp", "--");
    setHTML("ptp-dp-lung", "--");
    setHTML("ptp-crs", "--");
    setHTML("ptp-clung", "--");
    setHTML("ptp-cchest", "--");
    setHTML("ptp-lung-component", "--");
    setHTML("ptp-chest-component", "--");
    return;
  }

  const plInsp = pplat - pesInsp;
  const plExp = peep - pesExp;
  const dpLung = plInsp - plExp;

  const dpRs = pplat - peep;
  const dpChest = pesInsp - pesExp;

  const crs = dpRs > 0 ? vt / dpRs : null;
  const clung = dpLung > 0 ? vt / dpLung : null;
  const cchest = dpChest > 0 ? vt / dpChest : null;

  const lungPct = dpRs > 0 ? (dpLung / dpRs) * 100 : null;
  const chestPct = dpRs > 0 ? (dpChest / dpRs) * 100 : null;

  setHTML("ptp-pl-insp", plInsp.toFixed(1));
  setHTML("ptp-pl-exp", plExp.toFixed(1));
  setHTML("ptp-dp-lung", dpLung.toFixed(1));

  setHTML("ptp-crs", crs !== null ? crs.toFixed(1) : "--");
  setHTML("ptp-clung", clung !== null ? clung.toFixed(1) : "--");
  setHTML("ptp-cchest", cchest !== null ? cchest.toFixed(1) : "--");

  setHTML("ptp-lung-component", lungPct !== null ? lungPct.toFixed(0) : "--");
  setHTML("ptp-chest-component", chestPct !== null ? chestPct.toFixed(0) : "--");
}

window.calcularPesoIdeal = calcularPesoIdeal;
window.ajustarPCO2 = ajustarPCO2;
window.calcularDeltaP = calcularDeltaP;
window.calcularComponenteResistivo = calcularComponenteResistivo;
window.calculateTranspulmonary = calculateTranspulmonary;
