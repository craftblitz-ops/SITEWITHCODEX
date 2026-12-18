// Mobile menu
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    const open = navLinks.classList.toggle("show");
    menuToggle.setAttribute("aria-expanded", String(open));
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => navLinks.classList.remove("show"));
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

// Add a review
const reviewDialog = document.getElementById("reviewDialog");
const reviewForm = document.getElementById("reviewForm");

if (reviewDialog && reviewForm) {
  document.querySelectorAll("[data-review-open]").forEach((btn) => {
    btn.addEventListener("click", () => reviewDialog.showModal());
  });

  reviewDialog.querySelectorAll("[data-review-close]").forEach((btn) => {
    btn.addEventListener("click", () => reviewDialog.close());
  });

  // Close when clicking the backdrop
  reviewDialog.addEventListener("click", (event) => {
    if (event.target === reviewDialog) reviewDialog.close();
  });

  reviewForm.querySelectorAll("[data-review-send]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!reviewForm.reportValidity()) return;

      const data = new FormData(reviewForm);
      const rating = Number(data.get("rating"));
      const stars = "★".repeat(rating) + "☆".repeat(5 - rating);
      const business = data.get("business").trim();

      const message = [
        "New review for R. Agrawal & Co.",
        "",
        `Rating: ${stars} (${rating}/5)`,
        `Name: ${data.get("name").trim()}`,
        business ? `Business: ${business}` : null,
        `Show on website: ${data.get("publish")}`,
        "",
        data.get("review").trim(),
      ]
        .filter((line) => line !== null)
        .join("\n");

      if (btn.dataset.reviewSend === "whatsapp") {
        window.open(`https://wa.me/919232111200?text=${encodeURIComponent(message)}`, "_blank", "noopener");
      } else {
        window.location.href =
          `mailto:businessrahul.1191@gmail.com?subject=${encodeURIComponent("Review for R. Agrawal & Co.")}` +
          `&body=${encodeURIComponent(message)}`;
      }

      reviewDialog.close();
      reviewForm.reset();
    });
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
