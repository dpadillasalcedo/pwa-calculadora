/* =========================================================
   HELPERS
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

/* =========================================================
   INIT
========================================================= */
document.addEventListener("DOMContentLoaded", () => {
  setHTML("resultadoPeso", "");
  setHTML("resultadoPCO2", "");
  setHTML("resultadoPCO2Detalle", "");
  setHTML("resultadoDeltaP", "");
  setHTML("interpretacionDeltaP", "");

  const btn = document.getElementById("ptp-btn");
  if (btn) {
    btn.addEventListener("click", calcularTranspulmonar);
  }
});

/* =========================================================
   PBW (ARDSnet)
========================================================= */
function calcularPesoIdeal() {
  const talla = numVal("talla");
  const sexo = document.getElementById("sexo")?.value;

  if (talla === null || talla < 80 || talla > 250) {
    setHTML("resultadoPeso", "Ingrese una talla válida (80–250 cm).");
    return;
  }

  if (!sexo) {
    setHTML("resultadoPeso", "Seleccione el sexo.");
    return;
  }

  const base = sexo === "hombre" ? 50 : 45.5;
  const pbw = base + 0.91 * (talla - 152.4);

  const vt6 = pbw * 6;
  const vt7 = pbw * 7;
  const vt8 = pbw * 8;

  setHTML(
    "resultadoPeso",
    `<strong>PBW:</strong> ${pbw.toFixed(1)} kg<br>
     <strong>VT protector:</strong><br>
- 6 ml/kg → <strong>${vt6.toFixed(0)} mL</strong><br>
- 7 ml/kg → <strong>${vt7.toFixed(0)} mL</strong><br>
- 8 ml/kg → <strong>${vt8.toFixed(0)} mL</strong>`
  );
}

/* =========================================================
   AJUSTE DE PCO2
========================================================= */
function ajustarPCO2() {
  const pco2Act = numVal("pco2Act");
  const pco2Des = numVal("pco2Des");

  if (pco2Act === null || pco2Des === null || pco2Act <= 0 || pco2Des <= 0) {
    setHTML("resultadoPCO2", "Ingrese PCO₂ actual y deseada (valores > 0).");
    setHTML("resultadoPCO2Detalle", "");
    return;
  }

  let vminActual = numVal("vmin_actual"); // L/min
  const fr = numVal("fr_actual");         // rpm
  const vt = numVal("vt_actual");         // mL

  if ((vminActual === null || vminActual <= 0) && fr && vt) {
    vminActual = (fr * vt) / 1000; // L/min
  }

  if (vminActual === null || vminActual <= 0) {
    setHTML("resultadoPCO2", "Ingrese ventilación minuto o FR + VT.");
    setHTML("resultadoPCO2Detalle", "");
    return;
  }

  const ratio = pco2Act / pco2Des;
  const vminObjetivo = vminActual * ratio;

  setHTML(
    "resultadoPCO2",
    `<strong>Ventilación minuto objetivo:</strong> ${vminObjetivo.toFixed(2)} L/min`
  );

  let detalle = `<strong>Relación aplicada:</strong> ${ratio.toFixed(2)}×<br>
                 <strong>Vmin actual:</strong> ${vminActual.toFixed(2)} L/min<br>
                 <strong>Vmin objetivo:</strong> ${vminObjetivo.toFixed(2)} L/min<br>`;

  if (fr !== null && fr > 0) {
    const frObjetivo = fr * ratio;
    detalle += `• <strong>FR sugerida</strong> (si mantienes VT): ${frObjetivo.toFixed(0)} rpm<br>`;
    detalle += `• <strong>FR a aumentar</strong>: ${(frObjetivo - fr).toFixed(0)} rpm<br>`;
  }

  if (vt !== null && vt > 0) {
    const vtMax = vt * ratio;
    detalle += `• <strong>VT máximo orientativo</strong> (si mantienes FR): ${vtMax.toFixed(0)} mL<br>`;
    detalle += `• <strong>VT a aumentar</strong>: ${(vtMax - vt).toFixed(0)} mL<br>`;
  }

  detalle += `<em>Nota: ajustar priorizando seguridad pulmonar (VT protector, presión plateau, ΔP, etc.).</em>`;

  setHTML("resultadoPCO2Detalle", detalle);
}

/* =========================================================
   DRIVING PRESSURE Y COMPLIANCE ESTÁTICA
========================================================= */
function calcularDeltaP() {
  const pplat = parseFloat(document.getElementById("pplat")?.value);
  const peep = parseFloat(document.getElementById("peep")?.value);
  const vt = parseFloat(document.getElementById("vt")?.value);

  if (isNaN(pplat) || isNaN(peep) || isNaN(vt)) {
    setHTML("resultadoDeltaP", "⚠️ Completa todos los campos");
    setHTML("interpretacionDeltaP", "");
    return;
  }

  const deltaP = pplat - peep;

  if (deltaP <= 0) {
    setHTML("resultadoDeltaP", "⚠️ ΔP inválida");
    setHTML("interpretacionDeltaP", "");
    return;
  }

  const compliance = vt / deltaP;

  setHTML(
    "resultadoDeltaP",
    `ΔP (estática): <b>${deltaP.toFixed(1)} cmH₂O</b><br>
     Compliance del sistema respiratorio (estática): <b>${compliance.toFixed(1)} ml/cmH₂O</b>`
  );

  let interpretacion = "";

  if (deltaP <= 15) {
    interpretacion += "ΔP dentro de rango protector. ";
  } else {
    interpretacion += "ΔP elevada → mayor riesgo de lesión pulmonar. ";
  }

  if (compliance > 50) {
    interpretacion += "Compliance del sistema respiratorio (pulmón + caja torácica) conservada.";
  } else if (compliance >= 30) {
    interpretacion += "Compliance del sistema respiratorio (pulmón + caja torácica) moderadamente reducida.";
  } else {
    interpretacion += "Compliance del sistema respiratorio (pulmón + caja torácica) severamente disminuida (SDRA probable).";
  }

  setHTML("interpretacionDeltaP", interpretacion);
}

/* =========================================================
   COMPONENTE RESISTIVO Y RAW
========================================================= */
function calcularComponenteResistivo() {
  const ppico = parseFloat(document.getElementById("ppico")?.value);
  const pplat = parseFloat(document.getElementById("pplat_res")?.value);
  const flujoMin = parseFloat(document.getElementById("flujo_insp")?.value);

  const resultado = document.getElementById("resultadoResistivo");
  const interpretacion = document.getElementById("interpretacionResistivo");

  if (!resultado || !interpretacion) return;

  resultado.innerHTML = "";
  interpretacion.textContent = "";

  if (isNaN(ppico) || isNaN(pplat)) {
    resultado.textContent = "⚠️ Completá Presión pico y Presión plateau.";
    return;
  }

  if (ppico < pplat) {
    resultado.textContent =
      "⚠️ La presión pico no puede ser menor que la presión plateau.";
    return;
  }

  const componenteResistivo = ppico - pplat;

  let textoResultado = `
    Componente resistivo: <b>${componenteResistivo.toFixed(1)} cmH₂O</b>
  `;

  let textoInterpretacion = "";

  if (componenteResistivo <= 5) {
    textoInterpretacion =
      "Componente resistivo dentro de rango esperado (<5 cmH₂O).";
  } else if (componenteResistivo <= 10) {
    textoInterpretacion =
      "Componente resistivo discretamente aumentado (5–10 cmH₂O). Interpretar según flujo.";
  } else {
    textoInterpretacion =
      "Componente resistivo elevado (>10 cmH₂O). Puede sugerir aumento de resistencia o flujo alto.";
  }

  if (!isNaN(flujoMin) && flujoMin > 0) {
    const flujoSeg = flujoMin / 60;
    const raw = componenteResistivo / flujoSeg;

    textoResultado += `
      <br>Flujo: <b>${flujoMin.toFixed(1)} L/min</b> (${flujoSeg.toFixed(2)} L/s)
      <br>Resistencia (Raw): <b>${raw.toFixed(1)} cmH₂O/L/s</b>
    `;

    if (raw < 10) {
      textoInterpretacion +=
        " Resistencia de la vía aérea dentro de rango esperado (5–10 cmH₂O/L/s).";
    } else if (raw <= 15) {
      textoInterpretacion +=
        " Resistencia moderadamente aumentada (10–15 cmH₂O/L/s).";
    } else {
      textoInterpretacion +=
        " Resistencia elevada, sugerente de obstrucción significativa (>15 cmH₂O/L/s: broncoespasmo, secreciones, tubo acodado).";
    }
  } else {
    textoInterpretacion +=
      " Ingresá el flujo en L/min para calcular la resistencia (Raw).";
  }

  resultado.innerHTML = textoResultado;
  interpretacion.textContent = textoInterpretacion;
}

/* =========================================================
   TOGGLE P0.1 Y POCC
========================================================= */
function toggleTablasDriveRespiratorio() {
  const box = document.getElementById("contenidoTablasDriveRespiratorio");
  const btn = document.querySelector("#tablas-drive-respiratorio .toggle-btn");

  if (!box || !btn) return;

  box.classList.toggle("active");

  const abierto = box.classList.contains("active");

  btn.textContent = abierto
    ? "Ocultar tablas P0.1 y POCC"
    : "Mostrar tablas P0.1 y POCC";

  btn.setAttribute("aria-expanded", abierto ? "true" : "false");
}

/* =========================================================
   PRESIÓN TRANSPULMONAR (MEDICIONES DINÁMICAS)
========================================================= */
function obtenerNumero(id) {
  const campo = document.getElementById(id);

  if (!campo) {
    alert("No se encontró el campo: " + id);
    return null;
  }

  const valor = campo.value.trim().replace(",", ".");

  if (valor === "") {
    return null;
  }

  const numero = Number(valor);

  if (!Number.isFinite(numero)) {
    return null;
  }

  return numero;
}

function calcularTranspulmonar() {
  const pplat = obtenerNumero("ptp-pplat");
  const peep = obtenerNumero("ptp-peep");
  const pesInsp = obtenerNumero("ptp-pes-insp");
  const pesExp = obtenerNumero("ptp-pes-exp");
  const vt = obtenerNumero("ptp-vt");

  if (
    pplat === null ||
    peep === null ||
    pesInsp === null ||
    pesExp === null ||
    vt === null
  ) {
    alert("Completa todos los campos.");
    return;
  }

  if (pplat <= 0 || peep < 0 || pesInsp < 0 || pesExp < 0 || vt <= 0) {
    alert("Ingresa valores positivos válidos.");
    return;
  }

  const plInsp = pplat - pesInsp;
  const plExp = peep - pesExp;

  const dpLung = Math.abs(plInsp - plExp);
  const dpRS = Math.abs(pplat - peep);
  const dpChest = Math.abs(pesInsp - pesExp);

  if (dpLung === 0 || dpRS === 0 || dpChest === 0) {
    alert("Las diferencias de presión no pueden ser cero.");
    return;
  }

  const cRS = vt / dpRS;
  const cLung = vt / dpLung;
  const cChest = vt / dpChest;

  const lungComponent = (dpLung / dpRS) * 100;
  const chestComponent = (dpChest / dpRS) * 100;

  document.getElementById("ptp-pl-insp").textContent = plInsp.toFixed(1);
  document.getElementById("ptp-pl-exp").textContent = plExp.toFixed(1);
  document.getElementById("ptp-dp-lung").textContent = dpLung.toFixed(1);

  document.getElementById("ptp-crs").textContent = cRS.toFixed(1);
  document.getElementById("ptp-clung").textContent = cLung.toFixed(1);
  document.getElementById("ptp-cchest").textContent = cChest.toFixed(1);

  document.getElementById("ptp-lung-component").textContent = lungComponent.toFixed(1);
  document.getElementById("ptp-chest-component").textContent = chestComponent.toFixed(1);
}

/* =========================================================
   EXPOSE GLOBAL (por onclick inline)
========================================================= */
window.calcularPesoIdeal = calcularPesoIdeal;
window.ajustarPCO2 = ajustarPCO2;
window.calcularDeltaP = calcularDeltaP;
window.calcularComponenteResistivo = calcularComponenteResistivo;
window.toggleTablasDriveRespiratorio = toggleTablasDriveRespiratorio;
