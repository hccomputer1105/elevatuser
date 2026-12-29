(function () {
  const STORE_KEY = "ev_sidebar_acc_state_v1";
  const TARGET_TITLES = [
    "DESARROLLO DE CURSOS",
    "PROGRAMAS DE COACHING",
    "DIAGNÓSTICOS VISUALES",
    "EJERCICIOS GUIADOS"
  ];

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function saveState(st) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(st));
    } catch (e) {}
  }

  function isSectionHeader(el) {
    if (!el || el.children.length > 0 && !el.querySelector(".ev-acc-arrow")) return false;
    const txt = (el.textContent || "").replace(/[▾▸]/g, "").trim().toUpperCase();
    return TARGET_TITLES.includes(txt);
  }

  function getHeaderKey(el) {
    return (el.textContent || "").replace(/[▾▸]/g, "").trim().toUpperCase();
  }

  function applyCollapseToSection(header, key, isOpen) {
    const arrow = header.querySelector(".ev-acc-arrow");
    if (arrow) arrow.textContent = isOpen ? "▾" : "▸";

    // Caso 1: Bloque propio #nav-section-desarrollo-cursos
    const customSec = header.closest("#nav-section-desarrollo-cursos");
    if (customSec) {
      Array.from(customSec.children).forEach(child => {
        if (child === header) return;
        child.classList.toggle("ev-acc-collapsed", !isOpen);
      });
      return;
    }

    // Caso 2: Encabezados estándar del menú lateral (hermanos hasta el siguiente encabezado)
    let sibling = header.nextElementSibling;
    while (sibling) {
      if (sibling.id === "nav-section-desarrollo-cursos" || isSectionHeader(sibling)) break;
      if (sibling.tagName === "BUTTON" || sibling.tagName === "A" || sibling.tagName === "DIV") {
        sibling.classList.toggle("ev-acc-collapsed", !isOpen);
      }
      sibling = sibling.nextElementSibling;
    }
  }

  function bindAccordions() {
    const sidebar = document.querySelector("aside");
    if (!sidebar) return;

    const st = loadState();
    const candidates = Array.from(sidebar.querySelectorAll("div, p, span, h3, h4"));

    candidates.forEach(el => {
      if (!isSectionHeader(el)) return;
      const key = getHeaderKey(el);

      if (!el.dataset.accBound) {
        el.dataset.accBound = "1";
        el.classList.add("ev-acc-header");
        if (!el.querySelector(".ev-acc-arrow")) {
          const arrow = document.createElement("span");
          arrow.className = "ev-acc-arrow";
          arrow.textContent = "▸";
          el.appendChild(arrow);
        }

        el.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          const curState = loadState();
          const currentlyOpen = !!curState[key];
          curState[key] = !currentlyOpen;
          saveState(curState);
          applyCollapseToSection(el, key, curState[key]);
        });
      }

      // Por defecto recogido (false) si el usuario aún no lo ha abierto manualmente
      const isOpen = !!st[key];
      applyCollapseToSection(el, key, isOpen);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(bindAccordions, 450);
    setTimeout(bindAccordions, 1100);
    setTimeout(bindAccordions, 2000);

    const sidebar = document.querySelector("aside");
    if (sidebar) {
      const obs = new MutationObserver(() => {
        setTimeout(bindAccordions, 120);
      });
      obs.observe(sidebar, { childList: true, subtree: true });
    }
  });
})();
