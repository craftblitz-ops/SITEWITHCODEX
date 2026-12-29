// Mobile menu
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    const open = navLinks.classList.toggle("show");
    menuToggle.setAttribute("aria-expanded", String(open));
  });

  const closeMenu = () => {
    navLinks.classList.remove("show");
    menuToggle.setAttribute("aria-expanded", "false");
  };

  navLinks.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
  document.addEventListener("click", (event) => {
    if (!navLinks.contains(event.target) && !menuToggle.contains(event.target)) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });
}

// Tools dropdown: click/tap toggles it (hover and keyboard focus are handled in CSS)
document.querySelectorAll(".nav-dropdown > button").forEach((button) => {
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    const dropdown = button.parentElement;
    const open = dropdown.classList.toggle("open");
    button.setAttribute("aria-expanded", String(open));
  });
});

document.addEventListener("click", () => {
  document.querySelectorAll(".nav-dropdown.open").forEach((d) => d.classList.remove("open"));
});

// Footer year
const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

// Add a review → saved to the Google Sheet ("Reviews" tab) and emailed to us.
// Same web app address as sheetUrl in landing-a-settings.js.
const FORM_ENDPOINT = (window.FUNNEL && window.FUNNEL.sheetUrl) ||
  "https://script.google.com/macros/s/AKfycbzPGKBHeHn14oWRf_i7mlfYzZs5MozbQ_AzthqZ25olnTrO7fUly-moq1U60LQ1qpczjQ/exec";

const reviewDialog = document.getElementById("reviewDialog");
const reviewForm = document.getElementById("reviewForm");
const reviewDone = document.getElementById("reviewDone");

if (reviewDialog && reviewForm) {
  const showForm = () => { reviewForm.hidden = false; if (reviewDone) reviewDone.hidden = true; };

  document.querySelectorAll("[data-review-open]").forEach((btn) => {
    btn.addEventListener("click", () => { showForm(); reviewDialog.showModal(); });
  });

  reviewDialog.querySelectorAll("[data-review-close]").forEach((btn) => {
    btn.addEventListener("click", () => reviewDialog.close());
  });

  // Close when clicking the backdrop
  reviewDialog.addEventListener("click", (event) => {
    if (event.target === reviewDialog) reviewDialog.close();
  });

  reviewForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!reviewForm.reportValidity()) return;

    const data = new FormData(reviewForm);
    const review = {
      rating: Number(data.get("rating")),
      name: data.get("name").trim(),
      business: data.get("business").trim(),
      review: data.get("review").trim(),
      publish: data.get("publish"),
      page: location.pathname,
    };

    const sendBtn = document.getElementById("rvSend");
    const error = document.getElementById("rvError");
    sendBtn.disabled = true;
    sendBtn.textContent = "Sending…";
    if (error) error.textContent = "";

    try {
      await fetch(FORM_ENDPOINT, {
        method: "POST", mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ type: "review", review }),
      });
      reviewForm.reset();
      reviewForm.hidden = true;
      if (reviewDone) reviewDone.hidden = false;
    } catch (e) {
      if (error) error.textContent = "Could not send. Please check your internet and try again.";
    } finally {
      sendBtn.disabled = false;
      sendBtn.textContent = "Send review";
    }
  });
}

// Hide the mobile sticky button while the qualifying form is on screen
const stickyCta = document.getElementById("stickyCta");
const qualify = document.getElementById("qualify");
if (stickyCta && qualify && "IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    stickyCta.classList.toggle("hidden", entry.isIntersecting);
  }).observe(qualify);
}

// ---------- Gentle animations ----------
// Sections fade up as they scroll into view. Skipped for people who ask for less motion.
(function () {
  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const SEL = [
    ".section-head", ".section > .container > h2", ".section > .container > .section-label",
    ".cards > *", ".promises > div", ".contact-card", ".faq-item", ".panel", ".cta-box",
    ".split > *", ".offer", ".loss-box", ".comparison-table", ".promise-box", ".vsl", ".reviews-foot",
  ].join(",");
  const targets = document.querySelectorAll(SEL);

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add("in");
      io.unobserve(el);
      // Once it has arrived, hand back to the normal hover effects
      setTimeout(() => { el.classList.remove("reveal", "in"); el.style.transitionDelay = ""; }, 1200);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

  targets.forEach((el) => {
    // Calculator inputs and results are always visible
    if (el.closest(".tool-layout")) return;
    // Leave anything already on screen alone, so nothing flickers on load
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    // Cards in a row come in one after another
    const n = Math.min([...el.parentElement.children].filter((c) => c.matches(SEL)).indexOf(el), 3);
    if (n > 0) el.style.transitionDelay = n * 90 + "ms";
    el.classList.add("reveal");
    io.observe(el);
  });
})();
