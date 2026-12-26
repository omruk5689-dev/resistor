const form = document.getElementById("resistor-form");
const valueInput = document.getElementById("resistance-value");
const unitSide = document.getElementById("unit-side");
const unitBar = document.getElementById("unit-bar");
const circuitCard = document.getElementById("circuit-card");
const normalImage = circuitCard.querySelector(".circuit-img--normal");
const brokenImage = circuitCard.querySelector(".circuit-img--broken");
const errorMessage = document.getElementById("value-error");
const circuitStatus = document.getElementById("circuit-status");

const unitSelects = [unitSide, unitBar];
const unitScales = {
  ohm: 1,
  kiloohm: 1e3,
  megaohm: 1e6,
  milliohm: 1e-3,
};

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

function showCircuit(broken) {
  circuitCard.classList.toggle("is-broken", broken);
  circuitCard.classList.toggle("is-lit", !broken);
  normalImage.setAttribute("aria-hidden", String(broken));
  brokenImage.setAttribute("aria-hidden", String(!broken));
  circuitStatus.textContent = broken
    ? "Zero resistance lets too much electricity through, so the LED has burst."
    : "The LED is working normally.";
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

  const rawValue = valueInput.value.trim().replace(",", ".");
  const isNumber = /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(rawValue);

  if (!isNumber) {
    showError();
    return;
  }

  clearError();

  const value = Number(rawValue);
  const ohms = value * unitScales[unitBar.value];
  // Brighter for lower resistance (higher current), stepping evenly per decade.
  const ledLevel = ohms > 0 ? Math.min(1, Math.max(0, (6 - Math.log10(ohms)) / 4)) : 0;
  circuitCard.style.setProperty("--led-level", ledLevel.toFixed(3));
  showCircuit(value === 0);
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
