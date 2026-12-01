"use strict";

const options = [...document.querySelectorAll("[data-option]")];
const panels = [...document.querySelectorAll("[data-panel]")];

options.forEach(button => {
  button.addEventListener("click", () => {
    const selected = button.dataset.option;
    options.forEach(option => {
      option.setAttribute("aria-pressed", String(option.dataset.option === selected));
    });
    panels.forEach(panel => {
      panel.hidden = panel.dataset.panel !== selected;
    });
  });
});
