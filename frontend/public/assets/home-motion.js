"use strict";

const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const opening = document.querySelector(".home-opening");
const openingVideo = opening.querySelector("video");
const motionButton = opening.querySelector(".opening-toggle");
const motionLabel = motionButton.querySelector(".sr");
const connection = navigator.connection;
const filmModal = document.querySelector("#film-dialog");
let openingVisible = !("IntersectionObserver" in window);
let pausedByVisitor = false;
let previewUnavailable = false;

function updateMotionButton() {
  motionLabel.textContent = openingVideo.paused ? "Play background video" : "Pause background video";
  motionButton.toggleAttribute("data-paused", openingVideo.paused);
}

function syncOpeningVideo() {
  if (motionPreference.matches || connection?.saveData || previewUnavailable) {
    openingVideo.pause();
    if (openingVideo.hasAttribute("src")) {
      openingVideo.removeAttribute("src");
      openingVideo.load();
    }
    openingVideo.hidden = true;
    motionButton.hidden = true;
    return;
  }

  if (pausedByVisitor || !openingVisible || document.hidden || filmModal.open) {
    openingVideo.pause();
    return;
  }

  if (!openingVideo.hasAttribute("src")) openingVideo.src = openingVideo.dataset.src;
  openingVideo.play().catch(error => {
    if (error.name === "AbortError") return;
    previewUnavailable = true;
    syncOpeningVideo();
  });
}

openingVideo.addEventListener("playing", () => {
  openingVideo.hidden = false;
  motionButton.hidden = false;
  updateMotionButton();
});
openingVideo.addEventListener("pause", updateMotionButton);
motionButton.addEventListener("click", () => {
  pausedByVisitor = !openingVideo.paused;
  syncOpeningVideo();
});
motionPreference.addEventListener?.("change", syncOpeningVideo);
connection?.addEventListener?.("change", syncOpeningVideo);
document.addEventListener("visibilitychange", syncOpeningVideo);
new MutationObserver(syncOpeningVideo).observe(filmModal, { attributeFilter: ["open"] });

if ("IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    openingVisible = entry.isIntersecting;
    syncOpeningVideo();
  }).observe(opening);

  if (typeof Element.prototype.animate === "function") {
    const reveal = new IntersectionObserver(entries => {
      entries.filter(entry => entry.isIntersecting).forEach(({ target }) => {
        reveal.unobserve(target);
        if (motionPreference.matches || target.contains(document.activeElement)) return;
        target.animate(
          [{ opacity: .65, transform: "translateY(13px)" }, { opacity: 1, transform: "translateY(0)" }],
          { duration: 460, easing: "cubic-bezier(.18,.7,.28,1)" }
        );
      });
    }, { threshold: .13 });
    document.querySelectorAll("[data-reveal]").forEach(section => reveal.observe(section));
  }
}

syncOpeningVideo();

const preview = document.querySelector(".concept-preview");
const previewImage = preview.querySelector("img");
const previewName = preview.querySelector("strong");
const previewType = preview.querySelector("small");

const concepts = document.querySelectorAll("[data-concept-image]");
let previewedConcept;
function previewConcept(concept) {
  if (previewedConcept === concept) return;
  previewedConcept?.removeAttribute("data-current");
  previewedConcept = concept;
  concept.setAttribute("data-current", "");
  previewImage.src = concept.dataset.conceptImage;
  preview.href = concept.href;
  previewName.textContent = concept.dataset.conceptName;
  previewType.textContent = concept.dataset.conceptType;
  preview.setAttribute("aria-label", "Open " + concept.dataset.conceptName + " concept");
}
concepts.forEach(concept => {
  concept.addEventListener("focus", () => previewConcept(concept));
  concept.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse") previewConcept(concept);
  });
});
