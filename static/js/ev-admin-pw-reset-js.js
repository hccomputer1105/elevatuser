(function () {
  function isCoachView() {
    const txt = document.body.innerText || "";
    return txt.includes("Admin · Alumnos y Libros") || txt.includes("ADMINISTRADOR · COACH");
  }

  async function runResetFlow(prefillEmail) {
    const email = (prefillEmail || prompt("Escribe el correo del participante:") || "").trim().toLowerCase();
    if (!email) return;
    const tempPw = prompt(
      "Para " + email + ":\n\n" +
      "• Escribe una nueva clave temporal (mín. 6 caracteres), O\n" +
      "• Déjalo VACÍO y pulsa Aceptar para generar un código de 6 dígitos (válido 30 min):"
    );
    if (tempPw === null) return;
    try {
      const res = await fetch("/api/coach/reset-student-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, new_password: tempPw.trim() })
      });
      const data = await res.json();
      alert(res.ok ? (data.message || "Listo.") : (data.error || "No se pudo actualizar la clave."));
    } catch (e) {
      alert("Error de conexión al comunicarse con el servidor.");
    }
  }

  function injectSidebarResetTool() {
    if (!isCoachView() || document.getElementById("nav-admin-pw-reset")) return;
    const acc = document.getElementById("nav-section-herramientas-admin");
    const devCursos = document.getElementById("nav-section-desarrollo-cursos");
    const sidebar = document.querySelector("aside");
    if (!sidebar) return;

    const btn = document.createElement("button");
    btn.id = "nav-admin-pw-reset";
    btn.type = "button";
    btn.style.cssText = "width:100%; display:flex; align-items:center; gap:0.5rem; padding:0.5rem 0.75rem; border-radius:0.65rem; font-size:0.78rem; font-weight:700; color:#e6f4f1; background:rgba(232,168,85,0.18); border:1px solid rgba(232,168,85,0.4); margin-top:0.28rem; cursor:pointer; text-align:left;";
    btn.innerHTML = "<span>🔑</span><span>Clave de Participante</span>";
    btn.addEventListener("mouseenter", () => { btn.style.background = "rgba(232,168,85,0.34)"; });
    btn.addEventListener("mouseleave", () => { btn.style.background = "rgba(232,168,85,0.18)"; });
    btn.addEventListener("click", () => runResetFlow(""));

    if (acc) {
      acc.appendChild(btn);
    } else if (devCursos && devCursos.parentElement) {
      devCursos.parentElement.insertBefore(btn, devCursos);
    }
  }

  function injectCardResetButtons() {
    if (!isCoachView()) return;
    // Buscar en cualquier tarjeta de usuario que tenga un botón de acción (Suspender/Reactivar/Eliminar/Permisos)
    const buttons = Array.from(document.querySelectorAll("main button"));
    buttons.forEach(refBtn => {
      const txt = (refBtn.textContent || "").trim();
      if (!(txt.includes("Suspender") || txt.includes("Reactivar"))) return;
      const parent = refBtn.parentElement;
      if (!parent || parent.querySelector(".ev-card-pw-btn")) return;

      const card = refBtn.closest("div.rounded-2xl, div.rounded-xl, div.border, tr") || parent.parentElement;
      const emailMatch = card ? (card.textContent || "").match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/) : null;
      const email = emailMatch ? emailMatch[0] : "";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ev-card-pw-btn";
      btn.textContent = "🔑 Clave";
      btn.style.cssText = "padding:0.32rem 0.65rem; border-radius:0.55rem; border:1px solid #c3d8e4; background:#eef4f8; color:#2b5c74; font-size:0.72rem; font-weight:800; cursor:pointer; margin-right:0.35rem;";
      btn.addEventListener("click", () => runResetFlow(email));
      parent.insertBefore(btn, refBtn);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => { injectSidebarResetTool(); injectCardResetButtons(); }, 650);
    setTimeout(() => { injectSidebarResetTool(); injectCardResetButtons(); }, 1600);
    const obs = new MutationObserver(() => {
      setTimeout(() => { injectSidebarResetTool(); injectCardResetButtons(); }, 250);
    });
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();
