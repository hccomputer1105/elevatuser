(function () {
  const STORE_KEY = "ev_onboarding_v1";

  function isCoachView() {
    const txt = document.body.innerText || "";
    return txt.includes("ADMINISTRADOR · COACH");
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return { dismissed: false, s1: false, s2: false, s3: false };
      return JSON.parse(raw);
    } catch (e) {
      return { dismissed: false, s1: false, s2: false, s3: false };
    }
  }

  function saveState(st) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(st)); } catch (e) {}
  }

  function autoDetectProgress(st) {
    try {
      const dpRaw = localStorage.getItem("ev_dp_course_v1");
      if (dpRaw) {
        const dp = JSON.parse(dpRaw);
        if ((dp.viewed && dp.viewed.length > 0) || (dp.completed && dp.completed.length > 0)) {
          st.s3 = true;
        }
      }
    } catch (e) {}
    const waInp = Array.from(document.querySelectorAll("aside input")).find(i =>
      (i.placeholder || "").toLowerCase().includes("whatsapp")
    );
    if (waInp && waInp.value.trim().length >= 7) {
      st.s1 = true;
    }
    return st;
  }

  function clickNavByText(term) {
    const sidebar = document.querySelector("aside");
    if (!sidebar) return false;
    const btn = Array.from(sidebar.querySelectorAll("button, a")).find(el =>
      (el.textContent || "").toLowerCase().includes(term.toLowerCase())
    );
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  }

  function buildModal() {
    if (document.getElementById("ev-onb-overlay")) return document.getElementById("ev-onb-overlay");
    const overlay = document.createElement("div");
    overlay.id = "ev-onb-overlay";
    overlay.innerHTML = `<div class="ev-onb-card" id="ev-onb-card"></div>`;
    document.body.appendChild(overlay);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeModal(true);
    });
    return overlay;
  }

  function closeModal(markDismissed) {
    const ov = document.getElementById("ev-onb-overlay");
    if (ov) ov.classList.remove("open");
    if (markDismissed) {
      const st = loadState();
      st.dismissed = true;
      saveState(st);
    }
  }

  function renderModal() {
    const ov = buildModal();
    const card = document.getElementById("ev-onb-card");
    const st = autoDetectProgress(loadState());
    saveState(st);

    const steps = [
      { key: "s1", num: "1", title: "Guarda tu WhatsApp", desc: "Agrégalo en el menú izquierdo para recibir acompañamiento de tu coach.", cta: "Ir al campo", action: () => {
        st.s1 = true; saveState(st); closeModal(false);
        const inp = Array.from(document.querySelectorAll("aside input")).find(i => (i.placeholder || "").toLowerCase().includes("whatsapp"));
        if (inp) { inp.scrollIntoView({ behavior: "smooth", block: "center" }); inp.focus(); }
      }},
      { key: "s2", num: "2", title: "Completa tu Rueda de la Vida", desc: "Evalúa tus áreas actuales para saber por dónde empezar.", cta: "Abrir Rueda", action: () => {
        st.s2 = true; saveState(st); closeModal(false);
        clickNavByText("rueda de la vida");
      }},
      { key: "s3", num: "3", title: "Haz la Lección 1", desc: "Abre Desarrollo Personal y comienza tu primera lección guiada.", cta: "Ir al curso", action: () => {
        st.s3 = true; saveState(st); closeModal(false);
        clickNavByText("desarrollo personal");
      }}
    ];

    const doneCount = steps.filter(s => st[s.key]).length;

    card.innerHTML = `
      <div class="ev-onb-head">
        <small>ElevaTuVida · Guía de Inicio (${doneCount}/3)</small>
        <h2>¡Bienvenido/a a tu Espacio!</h2>
        <p>Empieza en menos de 5 minutos siguiendo estos 3 pasos:</p>
      </div>
      <div class="ev-onb-body">
        ${steps.map(s => `
          <div class="ev-onb-step ${st[s.key] ? "done" : ""}">
            <div class="ev-onb-num">${st[s.key] ? "✓" : s.num}</div>
            <div class="ev-onb-info">
              <strong>${s.title}</strong>
              <span>${s.desc}</span>
            </div>
            <button type="button" class="ev-onb-go" data-onb-step="${s.key}">${st[s.key] ? "Ir de nuevo" : s.cta}</button>
          </div>
        `).join("")}
      </div>
      <div class="ev-onb-foot">
        <button type="button" class="ev-onb-skip" id="ev-onb-skip">No volver a mostrar</button>
        <button type="button" class="ev-onb-close" id="ev-onb-close">Cerrar por ahora</button>
      </div>
    `;

    steps.forEach(s => {
      const btn = card.querySelector(`[data-onb-step="${s.key}"]`);
      if (btn) btn.addEventListener("click", s.action);
    });
    card.querySelector("#ev-onb-skip").addEventListener("click", () => closeModal(true));
    card.querySelector("#ev-onb-close").addEventListener("click", () => closeModal(false));

    ov.classList.add("open");
  }

  function injectHelpTrigger() {
    if (isCoachView() || document.getElementById("ev-onb-reopen-btn")) return;
    const sidebar = document.querySelector("aside");
    if (!sidebar) return;
    const btn = document.createElement("button");
    btn.id = "ev-onb-reopen-btn";
    btn.type = "button";
    btn.style.cssText = "width:100%; display:flex; align-items:center; justify-content:center; gap:0.4rem; padding:0.42rem 0.7rem; border-radius:0.6rem; background:rgba(125,211,200,0.14); border:1px solid rgba(125,211,200,0.35); color:#d8f3ee; font-size:0.74rem; font-weight:800; margin:0.35rem 0; cursor:pointer;";
    btn.innerHTML = "<span>🚀</span><span>Guía de Inicio (3 pasos)</span>";
    btn.addEventListener("click", renderModal);

    const waBtn = document.getElementById("ev-stu-wa-admin-btn");
    if (waBtn && waBtn.parentElement) {
      waBtn.parentElement.insertBefore(btn, waBtn.nextSibling);
    } else {
      sidebar.appendChild(btn);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => {
      if (isCoachView()) return;
      injectHelpTrigger();
      const st = autoDetectProgress(loadState());
      const allDone = st.s1 && st.s2 && st.s3;
      if (!st.dismissed && !allDone) {
        renderModal();
      }
    }, 900);
  });
})();
