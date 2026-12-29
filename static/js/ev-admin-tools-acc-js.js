(function () {
  const STORE_KEY = "ev_sidebar_acc_state_v1";
  const ACC_KEY = "HERRAMIENTAS DEL ADMINISTRADOR";
  const TARGET_LABELS = [
    "publicidad y tips",
    "bitácora y análisis",
    "bitacora y analisis"
  ];

  function isCoachView() {
    const txt = document.body.innerText || "";
    return txt.includes("ADMINISTRADOR · COACH");
  }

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

  function matchesTarget(btn) {
    if (!btn) return false;
    const t = (btn.textContent || "").trim().toLowerCase();
    return TARGET_LABELS.some(lbl => t.includes(lbl));
  }

  function applyState(section, header, isOpen) {
    const arrow = header.querySelector(".ev-acc-arrow");
    if (arrow) arrow.textContent = isOpen ? "▾" : "▸";
    Array.from(section.children).forEach(child => {
      if (child === header) return;
      child.classList.toggle("ev-acc-collapsed", !isOpen);
    });
  }

  function buildAdminToolsAccordion() {
    if (!isCoachView()) return;
    const sidebar = document.querySelector("aside");
    if (!sidebar) return;

    let section = document.getElementById("nav-section-herramientas-admin");
    let header = section ? section.querySelector(".ev-acc-header") : null;

    if (!section) {
      section = document.createElement("div");
      section.id = "nav-section-herramientas-admin";
      section.style.cssText = "margin:0.65rem 0 0.45rem 0; padding:0.45rem 0 0.25rem 0; border-top:1px solid rgba(255,255,255,0.12); border-bottom:1px solid rgba(255,255,255,0.12);";

      header = document.createElement("div");
      header.className = "ev-acc-header";
      header.dataset.accBound = "1";
      header.style.cssText = "font-size:0.62rem; font-weight:800; letter-spacing:0.08em; text-transform:uppercase; color:#9ec5be; padding:0.35rem 0.5rem;";
      header.innerHTML = `<span>Herramientas del Administrador</span><span class="ev-acc-arrow">▸</span>`;

      header.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const cur = loadState();
        cur[ACC_KEY] = !cur[ACC_KEY];
        saveState(cur);
        applyState(section, header, !!cur[ACC_KEY]);
      });

      section.appendChild(header);

      // Ubicar el acordeón arriba de "DESARROLLO DE CURSOS" si existe
      const devCursos = document.getElementById("nav-section-desarrollo-cursos");
      if (devCursos && devCursos.parentElement) {
        devCursos.parentElement.insertBefore(section, devCursos);
      } else {
        const refBtn = Array.from(sidebar.querySelectorAll("button, a")).find(matchesTarget);
        if (refBtn && refBtn.parentElement) {
          refBtn.parentElement.insertBefore(section, refBtn);
        } else {
          sidebar.appendChild(section);
        }
      }
    }

    // Mover dentro del acordeón los dos botones seleccionados
    const candidates = Array.from(sidebar.querySelectorAll("button, a"));
    candidates.forEach(el => {
      if (section.contains(el)) return;
      if (matchesTarget(el)) {
        el.style.marginTop = "0.28rem";
        el.style.width = "100%";
        el.classList.remove("ev-acc-collapsed");
        section.appendChild(el);
      }
    });

    const st = loadState();
    applyState(section, header, !!st[ACC_KEY]);
  }

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(buildAdminToolsAccordion, 550);
    setTimeout(buildAdminToolsAccordion, 1300);
    setTimeout(buildAdminToolsAccordion, 2200);
  });
})();
