const hero = document.querySelector(".hero");
const slides = [...document.querySelectorAll(".hero-slide")];
const slideDots = [...document.querySelectorAll(".hero-dot")];
const currentSlideLabel = document.querySelector("#current-slide");
const autoplayButton = document.querySelector("#toggle-autoplay");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const articleSearch = document.querySelector("#article-search");
const filterButtons = [...document.querySelectorAll(".filter-chip")];
const articleCards = [...document.querySelectorAll(".article-card")];
const emptyState = document.querySelector("#empty-state");

let activeFilter = "all";
let currentSlide = 0;
let autoplayTimer;
let manuallyPaused = reducedMotion.matches;
let pointerOverHero = false;
let focusWithinHero = false;

function showSlide(index) {
  currentSlide = (index + slides.length) % slides.length;

  slides.forEach((slide, slideIndex) => {
    const active = slideIndex === currentSlide;
    slide.classList.toggle("is-active", active);
    slide.setAttribute("aria-hidden", String(!active));

    if (active) {
      slide.querySelector("h1, h2").setAttribute("aria-current", "true");
    } else {
      slide.querySelector("h1, h2").removeAttribute("aria-current");
    }
  });

  slideDots.forEach((dot, dotIndex) => {
    const active = dotIndex === currentSlide;
    dot.classList.toggle("is-active", active);
    dot.setAttribute("aria-current", String(active));
  });

  currentSlideLabel.textContent = String(currentSlide + 1).padStart(2, "0");
  resetAutoplay();
}

function resetAutoplay() {
  window.clearTimeout(autoplayTimer);
  if (manuallyPaused || pointerOverHero || focusWithinHero || document.hidden) {
    return;
  }

  autoplayTimer = window.setTimeout(() => {
    showSlide(currentSlide + 1);
  }, 7200);
}

function setManuallyPaused(paused) {
  manuallyPaused = paused;
  autoplayButton.setAttribute("aria-label", paused ? "播放轮播" : "暂停轮播");
  resetAutoplay();
}

function updateArticles() {
  const query = articleSearch.value.trim().toLocaleLowerCase();
  let visibleCount = 0;

  for (const article of articleCards) {
    const matchesCategory =
      activeFilter === "all" || article.dataset.category === activeFilter;
    const searchableText = `${article.dataset.search} ${article.textContent}`.toLocaleLowerCase();
    const matchesQuery = query === "" || searchableText.includes(query);
    const isVisible = matchesCategory && matchesQuery;

    article.hidden = !isVisible;
    if (!isVisible) {
      article.open = false;
    }
    visibleCount += Number(isVisible);
  }

  emptyState.hidden = visibleCount > 0;
}

function selectFilter(filter) {
  activeFilter = filter;

  for (const button of filterButtons) {
    const selected = button.dataset.filter === filter;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  }

  updateArticles();
}

document.querySelector("#previous-slide").addEventListener("click", () => {
  showSlide(currentSlide - 1);
});

document.querySelector("#next-slide").addEventListener("click", () => {
  showSlide(currentSlide + 1);
});

slideDots.forEach((dot) => {
  dot.addEventListener("click", () => showSlide(Number(dot.dataset.slide)));
});

autoplayButton.addEventListener("click", () => {
  setManuallyPaused(!manuallyPaused);
});

hero.addEventListener("mouseenter", () => {
  pointerOverHero = true;
  resetAutoplay();
});

hero.addEventListener("mouseleave", () => {
  pointerOverHero = false;
  resetAutoplay();
});

hero.addEventListener("focusin", () => {
  focusWithinHero = true;
  resetAutoplay();
});

hero.addEventListener("focusout", () => {
  window.setTimeout(() => {
    focusWithinHero = hero.contains(document.activeElement);
    resetAutoplay();
  }, 0);
});

document.addEventListener("visibilitychange", resetAutoplay);
reducedMotion.addEventListener("change", (event) => {
  if (event.matches) {
    setManuallyPaused(true);
  }
});

for (const button of filterButtons) {
  button.addEventListener("click", () => selectFilter(button.dataset.filter));
}

document.querySelectorAll("[data-link-filter]").forEach((link) => {
  link.addEventListener("click", () => selectFilter(link.dataset.linkFilter));
});

articleSearch.addEventListener("input", updateArticles);

document.addEventListener("keydown", (event) => {
  const target = event.target;
  const isTyping =
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

  if (event.key === "/" && !isTyping) {
    event.preventDefault();
    articleSearch.focus();
  }

  if (event.key === "Escape" && target === articleSearch) {
    articleSearch.value = "";
    updateArticles();
    articleSearch.blur();
  }
});

setManuallyPaused(manuallyPaused);
