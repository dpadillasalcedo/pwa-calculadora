/* =========================================================
   Hemodynamic Monitoring - EN Script
   Critical Care Tools
========================================================= */

function getNum(id) {
  const el = document.getElementById(id);
  if (!el) return null;

  const raw = String(el.value ?? "").trim();
  if (raw === "") return null;

  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function setHTML(id, html) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = html;
}

function clearHTML(id) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = "";
}

function claseValor(valor, bajo, alto) {
  if (valor < bajo || valor > alto) return "result-warn";
  return "result-normal";
}

function setResultState(id, state = "") {
  const el = document.getElementById(id);
  if (!el) return;

  el.classList.remove("result-ok", "result-warn", "result-bad");
  if (state) el.classList.add(state);
}

function showError(resultId, noteId, message) {
  setHTML(resultId, message);
  if (noteId) setHTML(noteId, "");
  setResultState(resultId, "result-warn");
}

/* =========================
   INITIAL CLEANUP
========================= */
document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  [
    "resultadoGCEco",
    "interpretacionGCEco",
    "resultadoFA",
    "interpretacionFA",
    "resultadoOxigenacionDetalle",
    "resultadoRVS",
    "interpretacionRVS",
    "resultado",
    "interpretacionSwan"
  ].forEach(clearHTML);

  [
    "resultadoGCEco",
    "resultadoFA",
    "resultadoOxigenacionDetalle",
    "resultadoRVS"
  ].forEach((id) => setResultState(id, ""));
});

/* =========================
   CARDIAC OUTPUT BY ECHO (VTI)
========================= */
function calculateEchoCO() {
  const d = getNum("eco_dtsvi");
  const vti = getNum("eco_vti");
  const hr = getNum("eco_fc");

  if ([d, vti, hr].includes(null)) {
    showError("resultadoGCEco", "interpretacionGCEco", "Please complete all variables.");
    return;
  }

  if (d <= 0 || vti <= 0 || hr <= 0) {
    showError("resultadoGCEco", "interpretacionGCEco", "Values must be greater than 0.");
    return;
  }

  const co = ((Math.PI * (d / 2) ** 2) * vti * hr) / 1000;
  const co15 = co * 1.15;
  const normal = "Normal: 4–6 L/min";

  let interpretation = "";
  let resultClass = "";

  if (co < 4) {
    interpretation = "Low cardiac output";
    resultClass = "result-bad";
  } else if (co <= 6) {
    interpretation = "Normal cardiac output";
    resultClass = "result-ok";
  } else {
    interpretation = "Hyperdynamic state";
    resultClass = "result-warn";
  }

  setHTML(
    "resultadoGCEco",
    `<strong>CO:</strong> ${co.toFixed(2)} L/min<br>
     <strong>CO +10% (fluid responder threshold):</strong> ${co10.toFixed(2)} L/min`
  );

  setHTML(
    "interpretacionGCEco",
    `${interpretation} (${normal}).<br>
     A patient is generally considered a <strong>fluid responder</strong> if CO reaches or exceeds
     <strong>${co15.toFixed(2)} L/min</strong> (+15%).`
  );

  setResultState("resultadoGCEco", resultClass);
}

/* =========================
   FRACTIONAL SHORTENING (FS)
========================= */
function calculateFS() {
  const dd = getNum("fa_ddvi");
  const ds = getNum("fa_dsvi");

  if (dd === null || ds === null) {
    showError("resultadoFA", "interpretacionFA", "Please complete all variables.");
    return;
  }

  if (dd <= 0 || ds < 0 || ds >= dd) {
    showError(
      "resultadoFA",
      "interpretacionFA",
      "LV end-systolic diameter must be lower than LV end-diastolic diameter."
    );
    return;
  }

  const fs = ((dd - ds) / dd) * 100;

  let interpretation = "";
  let resultClass = "";

  if (fs < 28) {
    interpretation = "Depressed systolic function";
    resultClass = "result-bad";
  } else if (fs <= 45) {
    interpretation = "Preserved systolic function";
    resultClass = "result-ok";
  } else {
    interpretation = "Hyperdynamic state";
    resultClass = "result-warn";
  }

  setHTML("resultadoFA", `<strong>FS:</strong> ${fs.toFixed(1)} %`);
  setHTML("interpretacionFA", `${interpretation} (Normal: 28–45%)`);
  setResultState("resultadoFA", resultClass);
}

/* =========================
   OXYGEN DELIVERY / CONSUMPTION
========================= */
function calculateOxygenation() {
  const co = getNum("oxi_gc");
  const hb = getNum("oxi_hb");
  const sao2 = getNum("oxi_sao2");
  const pao2 = getNum("oxi_pao2");
  const svo2 = getNum("oxi_svo2");
  const pvo2 = getNum("oxi_pvo2");

  if ([co, hb, sao2, pao2, svo2, pvo2].includes(null)) {
    showError("resultadoOxigenacionDetalle", null, "Please complete all variables.");
    return;
  }

  if (
    co <= 0 ||
    hb <= 0 ||
    sao2 < 0 || sao2 > 100 ||
    svo2 < 0 || svo2 > 100 ||
    pao2 < 0 ||
    pvo2 < 0
  ) {
    showError(
      "resultadoOxigenacionDetalle",
      null,
      "Enter valid values. Saturations must be between 0 and 100%."
    );
    return;
  }

  const CaO2 = hb * 1.34 * (sao2 / 100) + pao2 * 0.003;
  const CvO2 = hb * 1.34 * (svo2 / 100) + pvo2 * 0.003;
  const DO2 = co * CaO2 * 10;
  const VO2 = co * (CaO2 - CvO2) * 10;
  const ERO2 = DO2 > 0 ? (VO2 / DO2) * 100 : 0;

  let interpDO2 = "";
  let resultClass = "";

  if (DO2 < 900) {
    interpDO2 = "Inadequate oxygen delivery.";
    resultClass = "result-bad";
  } else if (DO2 <= 1100) {
    interpDO2 = "Adequate oxygen delivery.";
    resultClass = "result-ok";
  } else {
    interpDO2 = "High oxygen delivery.";
    resultClass = "result-warn";
  }

  const interpERO2 =
    ERO2 < 25 ? "Low oxygen extraction." :
    ERO2 <= 30 ? "Adequate oxygen extraction." :
    "Increased oxygen extraction.";

  setHTML(
    "resultadoOxigenacionDetalle",
    `<ul>
      <li><strong>CaO₂:</strong> ${CaO2.toFixed(2)} mL/dL</li>
      <li><strong>CvO₂:</strong> ${CvO2.toFixed(2)} mL/dL</li>
      <li><strong>DO₂:</strong> ${DO2.toFixed(0)} mL/min (900–1100) → ${interpDO2}</li>
      <li><strong>VO₂:</strong> ${VO2.toFixed(0)} mL/min (200–250)</li>
      <li><strong>ERO₂:</strong> ${ERO2.toFixed(1)} % (25–30) → ${interpERO2}</li>
    </ul>`
  );

  setResultState("resultadoOxigenacionDetalle", resultClass);
}

/* =========================
   SYSTEMIC VASCULAR RESISTANCE
========================= */
function calculateSVR() {
  const map = getNum("rvs_tam");
  const cvp = getNum("rvs_pvc") || 0;
  const co = getNum("rvs_gc");

  if (map === null || co === null) {
    showError("resultadoRVS", "interpretacionRVS", "Please complete MAP and cardiac output.");
    return;
  }

  if (map <= 0 || co <= 0 || cvp < 0) {
    showError("resultadoRVS", "interpretacionRVS", "Values must be valid and greater than 0.");
    return;
  }

  const svr = ((map - cvp) / co) * 80;

  let interpretation = "";
  let resultClass = "";

  if (svr < 800) {
    interpretation = "Low systemic vascular resistance.";
    resultClass = "result-bad";
  } else if (svr <= 1200) {
    interpretation = "Normal systemic vascular resistance.";
    resultClass = "result-ok";
  } else {
    interpretation = "Elevated systemic vascular resistance.";
    resultClass = "result-warn";
  }

  setHTML(
    "resultadoRVS",
    `<strong>SVR:</strong> ${svr.toFixed(0)} dyn·s·cm⁻⁵ (800–1200)`
  );
  setHTML("interpretacionRVS", interpretation);
  setResultState("resultadoRVS", resultClass);
}

/* =========================
   EADYN & VASOPRESSOR CONTEXT
========================= */
function calculateEadyn() {
  const ppv = getNum("ppv");
  const svv = getNum("svv");
  const map = getNum("map");
  const vaso = getNum("vaso");

  if (ppv === null || svv === null) {
    showError("resultado", null, "Please enter both PPV and SVV.");
    return;
  }

  if (svv <= 0) {
    showError("resultado", null, "SVV must be greater than zero.");
    return;
  }

  const eadyn = ppv / svv;

  let html = `
    <div class="result">
      <strong>Eadyn:</strong> ${eadyn.toFixed(2)}
    </div>
  `;

  if (eadyn >= 1.0) {
    html += `
      <div class="result good">
        ✔ Elevated Eadyn<br>
        → Higher likelihood that an increase in stroke volume translates into a rise in MAP.<br>
        → Suggests favorable dynamic arterial-ventricular load coupling.<br>
        → If preload-responsive, volume expansion may improve arterial pressure.
      </div>
    `;
  } else if (eadyn >= 0.8) {
    html += `
      <div class="result warn">
        ⚠ Gray zone<br>
        → MAP response to increased stroke volume is uncertain.<br>
        → Integrate with echocardiography, lactate, peripheral perfusion, urine output, and vasopressor trajectory.
      </div>
    `;
  } else {
    html += `
      <div class="result bad">
        ✖ Low Eadyn<br>
        → Lower likelihood that increased stroke volume will raise MAP.<br>
        → Suggests pressure-volume uncoupling or predominant vasoplegia.<br>
        → Consider vascular tone optimization according to clinical context.
      </div>
    `;
  }

  if (map !== null && vaso !== null) {
    if (map >= 65 && eadyn >= 1.0 && vaso <= 0.1) {
      html += `
        <div class="result good">
          🟢 Profile compatible with potential gradual vasopressor tapering if perfusion is adequate.
        </div>
      `;
    } else if (map >= 65 && eadyn < 0.8) {
      html += `
        <div class="result warn">
          🟡 Acceptable MAP, but low Eadyn: monitor vasoplegia and perfusion before tapering vasopressors.
        </div>
      `;
    } else {
      html += `
        <div class="result warn">
          🟡 Not optimal for vasopressor weaning: assess MAP, dose, perfusion, and clinical trend.
        </div>
      `;
    }
  }

  html += `
    <div class="note">
      Eadyn = PPV / SVV. Reflects the ability of stroke volume change to generate arterial pressure change.
      Does not predict fluid responsiveness by itself. Use only under valid conditions: controlled mechanical
      ventilation, sinus rhythm, absence of significant respiratory effort, and reliable PPV/SVV measurements.
    </div>
  `;

  setResultState("resultado", "");
  setHTML("resultado", html);
}

/* =========================
   SWAN-GANZ (PULMONARY ARTERY CATHETER)
========================= */
function calculateSwanGanz() {
  const PAS = getNum("pas");
  const PAD = getNum("pad");
  const FC = getNum("fc");
  const GC = getNum("gc");
  const SC = getNum("sc");

  const PVC = getNum("pvc");
  const PAPM = getNum("papm");
  const PAPD = getNum("papd");
  const PW = getNum("pw");

  const Hb = getNum("hb");
  const SaO2 = getNum("sao2");
  const SvO2 = getNum("svo2");

  const PaO2 = getNum("pao2");
  const PvO2 = getNum("pvo2");

  const campos = [
    PAS, PAD, FC, GC, SC,
    PVC, PAPM, PAPD, PW,
    Hb, SaO2, SvO2,
    PaO2, PvO2
  ];

  if (campos.includes(null)) {
    showError("interpretacionSwan", null, "Please complete all Swan-Ganz fields.");
    return;
  }

  if (FC <= 0 || GC <= 0 || SC <= 0) {
    showError("interpretacionSwan", null, "HR, CO, and BSA must be greater than zero.");
    return;
  }

  if (SaO2 < 0 || SaO2 > 100 || SvO2 < 0 || SvO2 > 100) {
    showError("interpretacionSwan", null, "SaO₂ and SvO₂ must be between 0 and 100%.");
    return;
  }

  const TAM = PAD + ((PAS - PAD) / 3);
  const IC = GC / SC;
  const VS = (GC * 1000) / FC;
  const IVS = VS / SC;

  const ITSVI = IVS * (TAM - PW) * 0.0136;
  const ITSVD = IVS * (PAPM - PVC) * 0.0136;

  const RVS = ((TAM - PVC) * 80) / GC;

  const RVP_WU = (PAPM - PW) / GC;
  const RVP = RVP_WU * 80;

  const TPG = PAPM - PW;
  const DPG = PAPD - PW;

  const CaO2 = (Hb * 1.34 * (SaO2 / 100)) + (PaO2 * 0.0031);
  const CvO2 = (Hb * 1.34 * (SvO2 / 100)) + (PvO2 * 0.0031);

  const IDO2 = IC * CaO2 * 10;
  const IVO2 = IC * (CaO2 - CvO2) * 10;
  const EXTO2 = IDO2 > 0 ? (IVO2 / IDO2) * 100 : 0;

  setHTML("r_tam", `<span class="${claseValor(TAM, 70, 100)}">${TAM.toFixed(1)} mmHg</span>`);
  setHTML("r_ic", `<span class="${claseValor(IC, 2.5, 4.5)}">${IC.toFixed(2)} L/min/m²</span>`);
  setHTML("r_vs", `<span class="${claseValor(VS, 60, 100)}">${VS.toFixed(0)} mL/beat</span>`);
  setHTML("r_ivs", `<span class="${claseValor(IVS, 33, 47)}">${IVS.toFixed(1)} mL/beat/m²</span>`);
  setHTML("r_itsvi", `<span class="${claseValor(ITSVI, 45, 60)}">${ITSVI.toFixed(1)} g·m/m²</span>`);
  setHTML("r_itsvd", `<span class="${claseValor(ITSVD, 5, 10)}">${ITSVD.toFixed(1)} g·m/m²</span>`);
  setHTML("r_rvs", `<span class="${claseValor(RVS, 800, 1200)}">${RVS.toFixed(0)} dyn·s·cm⁻⁵</span>`);
  setHTML("r_rvp", `<span class="${RVP > 160 ? "result-bad" : "result-normal"}">${RVP.toFixed(0)} dyn·s·cm⁻⁵</span>`);
  setHTML("r_rvp_wu", `<span class="${RVP_WU > 2 ? "result-bad" : "result-normal"}">${RVP_WU.toFixed(2)} WU</span>`);
  setHTML("r_tpg", `<span class="${TPG >= 12 ? "result-warn" : "result-normal"}">${TPG.toFixed(1)} mmHg</span>`);
  setHTML("r_dpg", `<span class="${DPG >= 7 ? "result-bad" : "result-normal"}">${DPG.toFixed(1)} mmHg</span>`);
  setHTML("r_cao2", `<span class="${claseValor(CaO2, 16, 22)}">${CaO2.toFixed(2)} mL/dL</span>`);
  setHTML("r_cvo2", `<span class="${claseValor(CvO2, 12, 16)}">${CvO2.toFixed(2)} mL/dL</span>`);
  setHTML("r_ido2", `<span class="${claseValor(IDO2, 500, 700)}">${IDO2.toFixed(0)} mL/min/m²</span>`);
  setHTML("r_ivo2", `<span class="${claseValor(IVO2, 110, 160)}">${IVO2.toFixed(0)} mL/min/m²</span>`);
  setHTML("r_ext", `<span class="${claseValor(EXTO2, 20, 30)}">${EXTO2.toFixed(1)} %</span>`);

  const perfil = [];

  if (PAPM <= 20) {
    perfil.push("✅ Does not meet hemodynamic criteria for pulmonary hypertension: mPAP ≤ 20 mmHg.");
  }
  if (PAPM > 20 && PW <= 15 && RVP_WU > 2) {
    perfil.push("🫁 Pre-capillary pulmonary hypertension: mPAP > 20 mmHg, PAWP ≤ 15 mmHg, and PVR > 2 WU.");
  }
  if (PAPM > 20 && PW > 15 && RVP_WU <= 2) {
    perfil.push("🫁 Isolated post-capillary pulmonary hypertension: mPAP > 20 mmHg, PAWP > 15 mmHg, and PVR ≤ 2 WU. Suggests left heart origin.");
  }
  if (PAPM > 20 && PW > 15 && RVP_WU > 2) {
    perfil.push("🫁 Combined pre- and post-capillary pulmonary hypertension: mPAP > 20 mmHg, PAWP > 15 mmHg, and PVR > 2 WU.");
  }
  if (PAPM > 20 && PW <= 15 && RVP_WU <= 2) {
    perfil.push("⚠ Elevated mPAP with normal PAWP and non-elevated PVR. Verify measurements, high cardiac output, or hyperdynamic state.");
  }

  if (DPG >= 7) {
    perfil.push("🔴 Elevated DPG: suggests significant pulmonary vascular component or vascular remodeling.");
  } else {
    perfil.push("✅ Non-elevated DPG: lower support for a fixed pulmonary vascular component by this parameter.");
  }

  if (TPG >= 12) perfil.push("🟠 Elevated TPG: increased transpulmonary gradient.");
  if (RVP_WU > 2) perfil.push("🟠 Elevated PVR: increased right ventricular afterload.");
  if (PW > 15) perfil.push("🟣 Elevated PAWP: suggests increased left-sided filling pressures.");

  if (IC < 2.2) perfil.push("🔴 Low cardiac index.");
  if (IC > 4.5) perfil.push("🟠 Hyperdynamic state.");

  if (VS < 60) perfil.push("🔴 Low stroke volume.");
  if (IVS < 33) perfil.push("🟡 Low stroke volume index.");

  if (ITSVD < 5) perfil.push("🟡 Low right ventricular stroke work index.");
  if (ITSVI < 45) perfil.push("🟡 Low left ventricular stroke work index.");

  if (CaO2 < 16) perfil.push("🔴 Low arterial oxygen content.");
  if (CvO2 < 12) perfil.push("🟡 Low venous oxygen content.");

  if (IDO2 < 500) perfil.push("🔴 Low indexed oxygen delivery.");
  if (EXTO2 > 30) perfil.push("🔴 Increased tissue oxygen extraction.");

  setHTML(
    "interpretacionSwan",
    `<strong>Hemodynamic interpretation:</strong>
     <ul>
       <li>${perfil.join("</li><li>")}</li>
     </ul>
     <p>
       <strong>Note:</strong> Pulmonary hypertension classification requires clinical integration.
       PAWP should be properly measured, ideally at end-expiration. DPG supports interpretation
       and does not replace classification based on mPAP, PAWP, and PVR.
     </p>`
  );
}

/* =========================================
   TAPSE / MAPSE CALCULATOR
========================================= */
document.addEventListener("DOMContentLoaded", () => {
  const tapseInput = document.getElementById("tapseValue");
  const mapseInput = document.getElementById("mapseValue");
  const tapseResult = document.getElementById("tapseResult");
  const mapseResult = document.getElementById("mapseResult");
  const combinedResult = document.getElementById("combinedResult");
  const rvSummary = document.getElementById("rvSummary");
  const lvSummary = document.getElementById("lvSummary");
  const shockInterpretation = document.getElementById("shockInterpretation");

  if (!tapseInput || !mapseInput) return;

  function interpretTAPSE(value) {
    if (value === null || isNaN(value)) {
      return { text: "Enter TAPSE value", className: "neutral", summary: "Not assessed" };
    }
    if (value >= 17) {
      return { text: "Normal RV longitudinal systolic function", className: "normal", summary: "Preserved" };
    }
    if (value >= 14) {
      return { text: "Mildly reduced RV longitudinal function", className: "abnormal", summary: "Mildly reduced" };
    }
    if (value >= 10) {
      return { text: "Moderately reduced RV longitudinal function", className: "abnormal", summary: "Moderately reduced" };
    }
    return { text: "Severely reduced RV longitudinal function", className: "severe", summary: "Severely reduced" };
  }

  function interpretMAPSE(value) {
    if (value === null || isNaN(value)) {
      return { text: "Enter MAPSE value", className: "neutral", summary: "Not assessed" };
    }
    if (value >= 10) {
      return { text: "Normal LV longitudinal systolic function", className: "normal", summary: "Preserved" };
    }
    if (value >= 8) {
      return { text: "Mildly reduced LV longitudinal function", className: "abnormal", summary: "Mildly reduced" };
    }
    if (value >= 6) {
      return { text: "Moderately reduced LV longitudinal function", className: "abnormal", summary: "Moderately reduced" };
    }
    return { text: "Severely reduced LV longitudinal function", className: "severe", summary: "Severely reduced" };
  }

  function updateCalculator() {
    const tapse = tapseInput.value === "" ? null : parseFloat(tapseInput.value);
    const mapse = mapseInput.value === "" ? null : parseFloat(mapseInput.value);

    const tapseInterp = interpretTAPSE(tapse);
    const mapseInterp = interpretMAPSE(mapse);

    if (tapseResult) {
      tapseResult.className = `result-box ${tapseInterp.className}`;
      tapseResult.textContent = tapseInterp.text;
    }

    if (mapseResult) {
      mapseResult.className = `result-box ${mapseInterp.className}`;
      mapseResult.textContent = mapseInterp.text;
    }

    if (combinedResult) {
      if (tapse !== null && mapse !== null) {
        combinedResult.classList.remove("hidden");
        if (rvSummary) rvSummary.textContent = tapseInterp.summary;
        if (lvSummary) lvSummary.textContent = mapseInterp.summary;

        if (shockInterpretation) {
          if (tapse < 17 && mapse < 10) {
            shockInterpretation.textContent =
              "Both TAPSE and MAPSE are reduced, suggesting biventricular longitudinal systolic dysfunction. In shock, integrate with LVOT VTI, RV size and function, ventricular interdependence, filling pressures, and clinical context.";
          } else if (tapse < 17 && mapse >= 10) {
            shockInterpretation.textContent =
              "Reduced TAPSE with preserved MAPSE suggests predominant RV longitudinal systolic dysfunction. Consider increased RV afterload, pulmonary embolism, pulmonary hypertension, mechanical ventilation/PEEP, or RV ischemia.";
          } else if (tapse >= 17 && mapse < 10) {
            shockInterpretation.textContent =
              "Preserved TAPSE with reduced MAPSE suggests predominant LV longitudinal systolic dysfunction. Integrate with LV ejection fraction, LVOT VTI, strain, and loading conditions.";
          } else {
            shockInterpretation.textContent =
              "Both TAPSE and MAPSE are within reference ranges. This does not exclude shock or low cardiac output. Assess LVOT VTI, preload, afterload, ventricular interaction, and other causes of instability.";
          }
        }
      } else {
        combinedResult.classList.add("hidden");
      }
    }
  }

  tapseInput.addEventListener("input", updateCalculator);
  mapseInput.addEventListener("input", updateCalculator);
  updateCalculator();
});

/* =========================================
   VENTRICULO-ARTERIAL COUPLING (VAC)
========================================= */
function calculateVAC() {
  const pas = parseFloat(document.getElementById("vac_pas")?.value);
  const vtd = parseFloat(document.getElementById("vac_vtd")?.value);
  const vts = parseFloat(document.getElementById("vac_vts")?.value);

  const resultados = document.getElementById("vac_resultados");
  const errorBox = document.getElementById("vac_error");
  const interpretacion = document.getElementById("vac_interpretacion");

  if (errorBox) {
    errorBox.hidden = true;
    errorBox.textContent = "";
  }
  if (resultados) resultados.hidden = true;
  if (interpretacion) {
    interpretacion.innerHTML = "";
    interpretacion.className = "vac-interpretation";
  }

  if (!Number.isFinite(pas) || pas <= 0) {
    mostrarErrorVAC("Enter a valid systolic blood pressure (SBP).");
    return;
  }

  if (!Number.isFinite(vtd) || vtd <= 0) {
    mostrarErrorVAC("Enter a valid end-diastolic volume (EDV).");
    return;
  }

  if (!Number.isFinite(vts) || vts <= 0) {
    mostrarErrorVAC("Enter a valid end-systolic volume (ESV).");
    return;
  }

  if (vts >= vtd) {
    mostrarErrorVAC("End-systolic volume (ESV) must be lower than end-diastolic volume (EDV).");
    return;
  }

  const pes = 0.9 * pas;
  const vs = vtd - vts;
  const ea = pes / vs;
  const ees = pes / vts;
  const vac = ea / ees;

  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setTxt("vac_res_pes", pes.toFixed(1));
  setTxt("vac_res_vts", vts.toFixed(1));
  setTxt("vac_res_vs", vs.toFixed(1));
  setTxt("vac_res_ea", ea.toFixed(2));
  setTxt("vac_res_ees", ees.toFixed(2));
  setTxt("vac_res_ratio", vac.toFixed(2));

  let mensaje = "";
  let clase = "";

  if (vac < 0.5) {
    mensaje =
      "<strong>Low ventriculo-arterial coupling.</strong> Ventricular elastance is relatively high compared with arterial load. Interpret alongside hemodynamic state and ventricular function.";
    clase = "vac-low";
  } else if (vac <= 1.0) {
    mensaje =
      "<strong>Relatively efficient ventriculo-arterial ratio.</strong> The ratio between effective arterial elastance and ventricular end-systolic elastance falls within a physiologically favorable range in this simplified model.";
    clase = "vac-normal";
  } else if (vac <= 1.36) {
    mensaje =
      "<strong>Elevated ventriculo-arterial coupling.</strong> Arterial load is relatively high compared with ventricular elastance. Evaluate individual contributions of Ea and Ees.";
    clase = "vac-warning-result";
  } else {
    mensaje =
      "<strong>Possible ventriculo-arterial uncoupling.</strong> An elevated Ea/Ees ratio may reflect increased effective arterial load, reduced ventricular elastance, or both.";
    clase = "vac-high";
  }

  if (interpretacion) {
    interpretacion.className = "vac-interpretation " + clase;
    interpretacion.innerHTML = mensaje;
  }
  if (resultados) resultados.hidden = false;
}

function mostrarErrorVAC(mensaje) {
  const errorBox = document.getElementById("vac_error");
  if (!errorBox) return;
  errorBox.textContent = mensaje;
  errorBox.hidden = false;
}

function clearVAC() {
  ["vac_pas", "vac_vtd", "vac_vts"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });

  const resultados = document.getElementById("vac_resultados");
  const errorBox = document.getElementById("vac_error");
  const interpretacion = document.getElementById("vac_interpretacion");

  if (resultados) resultados.hidden = true;
  if (errorBox) errorBox.hidden = true;
  if (interpretacion) {
    interpretacion.innerHTML = "";
    interpretacion.className = "vac-interpretation";
  }

  ["vac_res_pes", "vac_res_vts", "vac_res_vs", "vac_res_ea", "vac_res_ees", "vac_res_ratio"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.textContent = "—";
  });
}

/* =========================
   GLOBAL EXPORTS & ALIASES
========================= */
window.calculateEchoCO = calculateEchoCO;
window.calculateFS = calculateFS;
window.calculateOxygenation = calculateOxygenation;
window.calculateSVR = calculateSVR;
window.calculateEadyn = calculateEadyn;
window.calculateSwanGanz = calculateSwanGanz;
window.calculateVAC = calculateVAC;
window.clearVAC = clearVAC;

window.calcularGCEco = calculateEchoCO;
window.calcularFA = calculateFS;
window.calcularOxigenacion = calculateOxygenation;
window.calcularRVS = calculateSVR;
window.calcularEadyn = calculateEadyn;
window.calcularSwanGanz = calculateSwanGanz;
window.calcularVAC = calculateVAC;
window.limpiarVAC = clearVAC;
