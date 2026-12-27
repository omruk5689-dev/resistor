const form = document.getElementById("resistor-form");
const valueInput = document.getElementById("resistance-value");
const unitSide = document.getElementById("unit-side");
const unitBar = document.getElementById("unit-bar");
const circuitCard = document.getElementById("circuit-card");
const normalImage = circuitCard.querySelector(".circuit-img--normal");
const brokenImage = circuitCard.querySelector(".circuit-img--broken");
const errorMessage = document.getElementById("value-error");
const circuitStatus = document.getElementById("circuit-status");
const readout = document.getElementById("simulation-readout");
const currentReading = document.getElementById("current-reading");
const currentMessage = document.getElementById("current-message");

const unitSelects = [unitSide, unitBar];
const unitScales = {
  ohm: 1,
  kiloohm: 1e3,
  megaohm: 1e6,
  milliohm: 1e-3,
};

// Circuit defaults: 5 V supply, 2 V LED forward voltage, 20 mA recommended max.
const SUPPLY_VOLTAGE = 5;
const LED_FORWARD_VOLTAGE = 2;
const LED_MAX_CURRENT = 0.02;
const LED_BURNOUT_CURRENT = 0.03;

function syncUnit(event) {
  unitSelects.forEach((select) => {
    if (select !== event.currentTarget) {
      select.value = event.currentTarget.value;
    }
  });
}

unitSelects.forEach((select) => {
  select.addEventListener("change", syncUnit);
});

function parseResistance(text) {
  // Accept thousands separators like 220,000 and decimal commas like 0,22.
  if (/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(text)) {
    return Number(text.replace(/,/g, ""));
  }
  if (/^(?:\d+(?:\.\d*)?|\.\d+|\d+,\d+|,\d+)$/.test(text)) {
    return Number(text.replace(",", "."));
  }
  return NaN;
}

function formatMagnitude(value) {
  if (value >= 100) return value.toFixed(0);
  if (value >= 10) return value.toFixed(1);
  return value.toFixed(2);
}

function formatCurrent(amps) {
  if (!Number.isFinite(amps)) return "short circuit";
  const units = [
    [1e6, "MA"],
    [1e3, "kA"],
    [1, "A"],
    [1e-3, "mA"],
    [1e-6, "µA"],
    [1e-9, "nA"],
  ];
  for (const [scale, label] of units) {
    if (amps >= scale) {
      return `${formatMagnitude(amps / scale)} ${label}`;
    }
  }
  return `${formatMagnitude(amps / 1e-12)} pA`;
}

function showCircuit(broken) {
  circuitCard.classList.toggle("is-broken", broken);
  circuitCard.classList.toggle("is-lit", !broken);
  normalImage.setAttribute("aria-hidden", String(broken));
  brokenImage.setAttribute("aria-hidden", String(!broken));
}

function showReadout(currentText, message, severity) {
  readout.hidden = false;
  currentReading.textContent = `Current: ${currentText}`;
  currentMessage.textContent = message;
  currentMessage.classList.toggle("is-warning", severity === "warning");
  currentMessage.classList.toggle("is-critical", severity === "critical");
  circuitStatus.textContent = `Current: ${currentText}. ${message}`;
}

function clearError() {
  form.classList.remove("is-invalid");
  valueInput.removeAttribute("aria-invalid");
  errorMessage.hidden = true;
}

function showError() {
  form.classList.remove("is-invalid");
  void form.offsetWidth;
  form.classList.add("is-invalid");
  valueInput.setAttribute("aria-invalid", "true");
  errorMessage.hidden = false;
  valueInput.focus();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const value = parseResistance(valueInput.value.trim());

  if (!Number.isFinite(value)) {
    showError();
    return;
  }

  clearError();

  const ohms = Number((value * unitScales[unitBar.value]).toPrecision(12));

  // With no resistance there is no finite current to calculate.
  if (!(ohms > 0)) {
    circuitCard.style.setProperty("--led-level", "0");
    showCircuit(true);
    showReadout(
      "short circuit",
      "Critical: 0 Ω lets unlimited current flow, so the LED has burnt out.",
      "critical"
    );
    return;
  }

  const current = (SUPPLY_VOLTAGE - LED_FORWARD_VOLTAGE) / ohms;
  const currentText = formatCurrent(current);
  const currentRatio = current / LED_MAX_CURRENT;
  const burntOut = current > LED_BURNOUT_CURRENT;

  let message;
  let severity = "";

  if (burntOut) {
    message =
      current >= LED_MAX_CURRENT * 3
        ? `Critical: extremely high current — over the ${formatCurrent(LED_MAX_CURRENT)} LED limit. The LED has burnt out.`
        : `Critical: dangerously high current — over the ${formatCurrent(LED_BURNOUT_CURRENT)} absolute maximum. The LED has burnt out.`;
    severity = "critical";
  } else if (current > LED_MAX_CURRENT) {
    message = `Warning: very high current — above the ${formatCurrent(LED_MAX_CURRENT)} recommended limit. LED burnout risk.`;
    severity = "warning";
  } else if (currentRatio >= 0.95) {
    message = "Near the recommended maximum — safe.";
  } else if (currentRatio >= 0.5) {
    message = "Bright LED — safe.";
  } else if (currentRatio >= 0.2) {
    message = "Normal, comfortable brightness.";
  } else if (currentRatio >= 0.05) {
    message = "Noticeably dimmer.";
  } else if (currentRatio >= 0.005) {
    message = "Very dim.";
  } else if (currentRatio >= 0.0005) {
    message = "Almost off.";
  } else {
    message = "Completely or nearly off.";
  }

  // Perceived brightness follows the calculated current, capped at the rated maximum.
  const safeCurrent = Math.min(current, LED_MAX_CURRENT);
  const ledLevel = burntOut ? 0 : Math.sqrt(safeCurrent / LED_MAX_CURRENT);
  circuitCard.style.setProperty("--led-level", ledLevel.toFixed(3));
  showCircuit(burntOut);
  showReadout(currentText, message, severity);
});

valueInput.addEventListener("input", clearError);

/* Corner doodles wobble when the pointer comes close. */
const doodles = Array.from(document.querySelectorAll(".doodle"));
const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const NEAR_RADIUS = 115;
let pointerX = -9999;
let pointerY = -9999;
let pointerActive = false;
let doodleFrame = 0;

function setDoodleNear(doodle, near, closeness) {
  if (doodle._near === near) return;
  doodle._near = near;
  doodle.classList.toggle("is-near", near);
  if (near) {
    doodle.style.setProperty("--wobble-duration", `${(0.66 - closeness * 0.26).toFixed(2)}s`);
    doodle.style.setProperty("--wobble-tilt", `${(8 + closeness * 8).toFixed(1)}deg`);
    doodle.style.setProperty("--wobble-scale", (1.04 + closeness * 0.08).toFixed(3));
  }
}

function updateDoodles() {
  doodleFrame = 0;
  if (!pointerActive || motionQuery.matches) return;

  for (const doodle of doodles) {
    const rect = doodle.getBoundingClientRect();
    const dx = pointerX - (rect.left + rect.width / 2);
    const dy = pointerY - (rect.top + rect.height / 2);
    const distance = Math.hypot(dx, dy);
    const radius = doodle._near ? NEAR_RADIUS + 24 : NEAR_RADIUS;
    const near = distance < radius;
    setDoodleNear(doodle, near, Math.max(0, 1 - distance / NEAR_RADIUS));
  }
}

function queueDoodleUpdate() {
  if (!doodleFrame) {
    doodleFrame = requestAnimationFrame(updateDoodles);
  }
}

function releaseDoodles() {
  pointerActive = false;
  doodles.forEach((doodle) => setDoodleNear(doodle, false, 0));
}

window.addEventListener("pointermove", (event) => {
  if (event.pointerType === "touch") return;
  pointerX = event.clientX;
  pointerY = event.clientY;
  pointerActive = true;
  queueDoodleUpdate();
}, { passive: true });

document.documentElement.addEventListener("mouseleave", releaseDoodles);
document.documentElement.addEventListener("pointerleave", releaseDoodles);
window.addEventListener("blur", releaseDoodles);
window.addEventListener("scroll", () => {
  if (pointerActive) queueDoodleUpdate();
}, { passive: true });

if (motionQuery.addEventListener) {
  motionQuery.addEventListener("change", (event) => {
    if (event.matches) releaseDoodles();
  });
}
