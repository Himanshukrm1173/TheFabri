"use strict";

const filmDialog = document.querySelector("#film-dialog");
if (filmDialog && typeof filmDialog.showModal === "function") {
  const filmTitle = filmDialog.querySelector("h2");
  const player = filmDialog.querySelector("video");
  let launcher = null;

  document.querySelectorAll("a[data-film]").forEach(link => {
    link.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      launcher = link;
      filmTitle.textContent = link.dataset.film;
      player.poster = link.dataset.poster;
      player.src = link.href;
      filmDialog.showModal();
      player.play().catch(() => {});
    });
  });

  filmDialog.querySelector("button").addEventListener("click", () => filmDialog.close());
  filmDialog.addEventListener("click", event => {
    if (event.target === filmDialog) filmDialog.close();
  });
  filmDialog.addEventListener("close", () => {
    player.pause();
    player.removeAttribute("src");
    player.load();
    launcher?.focus();
  });
}
