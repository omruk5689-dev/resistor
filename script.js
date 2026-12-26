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
  showCircuit(Number(rawValue) === 0);
});

valueInput.addEventListener("input", clearError);
