const menuButton = document.querySelector(".menu-toggle");
const siteNav = document.querySelector("#site-nav");

if (menuButton && siteNav) {
  menuButton.addEventListener("click", () => {
    const expanded = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!expanded));
    menuButton.setAttribute("aria-label", expanded ? "Abrir menú" : "Cerrar menú");
    siteNav.classList.toggle("is-open", !expanded);
  });

  siteNav.addEventListener("click", (event) => {
    if (!event.target.closest("a")) return;
    siteNav.classList.remove("is-open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Abrir menú");
  });
}

const year = document.querySelector("#current-year");
if (year) year.textContent = String(new Date().getFullYear());

const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
if ("IntersectionObserver" in window && !motionPreference.matches) {
  const observed = document.querySelectorAll(".step-card, .tool-card, .trust-rules article");
  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in-view");
      currentObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12 });

  observed.forEach((element) => {
    element.classList.add("will-reveal");
    observer.observe(element);
  });
}