(function () {
  const SECTIONS = [
    {
      key: "blandas",
      title: "1. Habilidades Blandas y Actitud Profesional",
      icon: "🧠",
      questions: [
        "Comunico mis ideas de forma clara, respetuosa y asertiva tanto por escrito como en persona.",
        "Mantengo la calma y el autocontrol emocional ante situaciones de presión o imprevistos.",
        "Escucho activamente sin interrumpir y confirmo que entendí correctamente las instrucciones.",
        "Recibo la retroalimentación constructiva con apertura y la aplico para mejorar.",
        "Me adapto con rapidez a cambios de prioridades, procesos o herramientas.",
        "Cumplo con mis horarios, compromisos y normas éticas de manera consistente."
      ]
    },
    {
      key: "equipo",
      title: "2. Manejo de Trabajo en Equipo",
      icon: "🤝",
      questions: [
        "Colaboro proactivamente con mis compañeros para alcanzar metas comunes.",
        "Cuando surge un desacuerdo, busco soluciones constructivas enfocadas en el problema y no en la persona.",
        "Comparto información y recursos relevantes para que todo el equipo pueda avanzar.",
        "Respeto y valoro puntos de vista distintos a los míos al tomar decisiones grupales.",
        "Asumo mi responsabilidad cuando cometo un error en lugar de culpar a otros.",
        "Apoyo a compañeros que tienen mayor carga o dudas cuando tengo disponibilidad."
      ]
    },
    {
      key: "coordinador",
      title: "3. Habilidades de Coordinador",
      icon: "📋",
      questions: [
        "Organizo y priorizo tareas según urgencia, impacto y fechas límite.",
        "Doy seguimiento oportuno al avance de las tareas asignadas a otras personas.",
        "Identifico riesgos o retrasos a tiempo y comunico planes de contingencia claros.",
        "Redacto acuerdos concretos definiendo responsable, entregable y fecha.",
        "Sé distribuir la carga de trabajo de manera equilibrada según las fortalezas del equipo.",
        "Coordino eficientemente entre distintas áreas o personas para evitar cuellos de botella."
      ]
    },
    {
      key: "gerencia",
      title: "4. Habilidades de Gerencia y Liderazgo",
      icon: "🎯",
      questions: [
        "Tomo decisiones fundamentadas en datos y criterios claros, incluso bajo incertidumbre.",
        "Comunico la visión y los objetivos del negocio de forma que motiven y alineen al equipo.",
        "Negocio acuerdos ganar-ganar con clientes, proveedores o directivos cuidando la relación.",
        "Doy retroalimentación honesta y oportuna para desarrollar el talento de las personas a cargo.",
        "Gestiono el presupuesto, el tiempo y los recursos con enfoque en rentabilidad y resultados.",
        "Mantengo el foco estratégico sin quedarme atrapado únicamente en tareas operativas."
      ]
    }
  ];

  let answers = {};
  let submittedFlag = false;
  let shareResultFlag = false;
  let sharedEvaluation = null;

  function isCoachView() {
    const txt = document.body.innerText || "";
    return txt.includes("Admin · Alumnos y Libros") || txt.includes("ADMINISTRADOR · COACH");
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function renderQuestionnaire() {
    const sec = document.getElementById("section-rrhh");
    if (!sec) return;

    if (submittedFlag && !isCoachView()) {
      if (shareResultFlag && sharedEvaluation) {
        const ev = sharedEvaluation;
        const badgeBg = ev.level === "high" ? "#e3f5ee" : ev.level === "mid" ? "#fef4dc" : "#fbecee";
        const badgeColor = ev.level === "high" ? "#1f6b5d" : ev.level === "mid" ? "#8c5f0b" : "#b63d48";
        const catsHtml = Object.values(ev.categories || {}).map(c => `
          <div style="background:#f8fbfa; border:1px solid #e1ebe7; border-radius:0.8rem; padding:0.65rem 0.85rem; text-align:left;">
            <div style="display:flex; justify-content:space-between; font-size:0.82rem; font-weight:800; color:#13282c;">
              <span>${escapeHtml(c.label)}</span>
              <span style="color:#1d6f8a;">${c.pct}% (${c.score}/${c.max} · prom ${c.avg}/5)</span>
            </div>
            <div class="rrhh-bar-track"><div class="rrhh-bar-fill" style="width:${c.pct}%;"></div></div>
          </div>
        `).join("");

        sec.innerHTML = `
          <div class="rrhh-card">
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.75rem; border-bottom:1px solid #e1eae7; padding-bottom:0.8rem; margin-bottom:0.9rem;">
              <div>
                <div style="font-size:0.68rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#2e7d6f;">RESULTADO COMPARTIDO POR EL ADMINISTRADOR</div>
                <h2 style="margin:0.15rem 0 0; font-size:1.3rem; font-weight:900; color:#13282c;">🧑‍💼 Tu Resultado · Evaluación RRHH</h2>
                <div style="font-size:0.74rem; color:#627a7d;">Evaluado el ${escapeHtml(ev.submitted_at || "")}</div>
              </div>
              <button type="button" id="rrhh-back-home" style="padding:0.46rem 1rem; border-radius:0.65rem; border:1px solid #cddad6; background:#f4f8f7; color:#1b3135; font-weight:800; font-size:0.8rem; cursor:pointer;">← Volver al inicio</button>
            </div>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:0.75rem; margin-bottom:0.95rem;">
              <div style="background:#f4f8f7; border:1px solid #d5dfdc; border-radius:0.9rem; padding:0.85rem;">
                <div style="font-size:0.68rem; font-weight:800; text-transform:uppercase; color:#5b7477;">Puntaje Global</div>
                <div style="font-size:1.85rem; font-weight:900; color:#13282c;">${ev.overall_pct}%</div>
                <div style="font-size:0.74rem; color:#4f676a; font-weight:700;">${ev.overall_score}/${ev.overall_max} pts · Prom. ${ev.overall_avg}/5</div>
              </div>
              <div style="background:${badgeBg}; border:1px solid rgba(0,0,0,0.08); border-radius:0.9rem; padding:0.85rem; display:flex; flex-direction:column; justify-content:center;">
                <div style="font-size:0.68rem; font-weight:800; text-transform:uppercase; color:${badgeColor};">Perfil Evaluado</div>
                <div style="font-size:1rem; font-weight:900; color:${badgeColor}; margin-top:0.2rem;">${escapeHtml(ev.profile)}</div>
              </div>
            </div>
            <div style="display:flex; flex-direction:column; gap:0.55rem;">${catsHtml}</div>
          </div>
        `;
      } else {
        sec.innerHTML = `
          <div class="rrhh-card" style="text-align:center; padding:2.5rem 1.5rem;">
            <div style="font-size:2.8rem; margin-bottom:0.5rem;">✅</div>
            <h2 style="margin:0 0 0.4rem; font-size:1.35rem; font-weight:900; color:#13282c;">Evaluación RRHH enviada con éxito</h2>
            <p style="margin:0 auto 1.25rem; max-width:520px; font-size:0.88rem; color:#4f676a; line-height:1.5;">
              Gracias por completar el cuestionario. Tus respuestas fueron registradas de forma confidencial y serán revisadas exclusivamente por el administrador / equipo de Recursos Humanos.
            </p>
            <button type="button" id="rrhh-back-home" style="padding:0.5rem 1.15rem; border-radius:0.65rem; border:1px solid #cddad6; background:#f4f8f7; color:#1b3135; font-weight:800; font-size:0.82rem; cursor:pointer;">← Volver al inicio</button>
          </div>
        `;
      }
      sec.querySelector("#rrhh-back-home").addEventListener("click", () => {
        restoreOtherSections();
        const navBtn = Array.from(document.querySelectorAll("aside button")).find(b => {
          const t = (b.textContent || "").toLowerCase();
          return t.includes("actividades") || t.includes("admin");
        });
        if (navBtn) navBtn.click();
      });
      return;
    }

    const totalQ = 24;
    const answeredCnt = Object.keys(answers).length;
    const progressPct = Math.round((answeredCnt / totalQ) * 100);

    const blocksHtml = SECTIONS.map(block => `
      <div class="rrhh-card">
        <h3 style="margin:0 0 0.75rem; font-size:1rem; font-weight:900; color:#13282c;">${block.icon} ${block.title}</h3>
        ${block.questions.map((qText, idx) => {
          const qKey = `${block.key}_${idx + 1}`;
          const curVal = Number(answers[qKey] || 0);
          return `
            <div class="rrhh-q-row">
              <div class="rrhh-q-text">${idx + 1}. ${escapeHtml(qText)}</div>
              <div class="rrhh-scale" data-qkey="${qKey}">
                ${[1, 2, 3, 4, 5].map(v => `
                  <button type="button" class="rrhh-opt ${curVal === v ? "selected" : ""}" data-qkey="${qKey}" data-val="${v}">${v}</button>
                `).join("")}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `).join("");

    sec.innerHTML = `
      <div class="rrhh-card" style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.75rem;">
        <div>
          <div style="font-size:0.68rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#1d6f8a;">EVALUACIÓN DE SELECCIÓN · RECURSOS HUMANOS</div>
          <h2 style="margin:0.15rem 0 0.25rem; font-size:1.4rem; font-weight:900; color:#13282c;">🧑‍💼 Cuestionario de Evaluación RRHH</h2>
          <div style="font-size:0.78rem; color:#5b7477;">Responde del <strong>1 (Nunca)</strong> al <strong>5 (Siempre)</strong>. Tus resultados son confidenciales y solo los verá el Administrador.</div>
        </div>
        <div style="text-align:right;">
          <div id="rrhh-prog-lbl" style="font-size:1.25rem; font-weight:900; color:#1d6f8a;">${answeredCnt}/${totalQ}</div>
          <div style="font-size:0.68rem; color:#627a7d; font-weight:700;">${progressPct}% completado</div>
        </div>
      </div>

      ${blocksHtml}

      <div class="rrhh-card">
        <h3 style="margin:0 0 0.65rem; font-size:1rem; font-weight:900; color:#13282c;">✍️ Preguntas Situacionales (Criterio Práctico)</h3>
        <div style="display:flex; flex-direction:column; gap:0.75rem;">
          <div>
            <label style="display:block; font-size:0.78rem; font-weight:800; color:#355054; margin-bottom:0.25rem;">1. Describe brevemente cómo manejaste un conflicto entre dos compañeros o áreas de trabajo.</label>
            <textarea id="rrhh-open-conflicto" rows="2" placeholder="Situación, qué acción tomaste y cuál fue el resultado..." style="width:100%; border:1px solid #cddad6; border-radius:0.65rem; padding:0.55rem 0.75rem; font-size:0.82rem; background:#f8fbfa;"></textarea>
          </div>
          <div>
            <label style="display:block; font-size:0.78rem; font-weight:800; color:#355054; margin-bottom:0.25rem;">2. Si tienes 3 entregas urgentes el mismo día y recursos limitados, ¿cómo decides qué atender primero?</label>
            <textarea id="rrhh-open-prioridad" rows="2" placeholder="Explica tu criterio de priorización y comunicación..." style="width:100%; border:1px solid #cddad6; border-radius:0.65rem; padding:0.55rem 0.75rem; font-size:0.82rem; background:#f8fbfa;"></textarea>
          </div>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.65rem; margin-top:1.1rem; padding-top:0.85rem; border-top:1px solid #e1eae7;">
          <span style="font-size:0.74rem; color:#627a7d;">Al enviar, no podrás modificar tus respuestas salvo que RRHH reinicie la prueba.</span>
          <button type="button" id="rrhh-submit-btn" style="padding:0.58rem 1.35rem; border-radius:0.7rem; border:none; background:#2e7d6f; color:#ffffff; font-size:0.85rem; font-weight:800; cursor:pointer;">📤 Enviar Evaluación</button>
        </div>
      </div>
    `;

    sec.querySelectorAll(".rrhh-opt").forEach(btn => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.qkey;
        const val = Number(btn.dataset.val);
        answers[key] = val;
        btn.parentElement.querySelectorAll(".rrhh-opt").forEach(b => b.classList.remove("selected"));
        btn.classList.add("selected");
        const cnt = Object.keys(answers).length;
        const lbl = document.getElementById("rrhh-prog-lbl");
        if (lbl) {
          lbl.textContent = `${cnt}/${totalQ}`;
          lbl.nextElementSibling.textContent = `${Math.round((cnt / totalQ) * 100)}% completado`;
        }
      });
    });

    sec.querySelector("#rrhh-submit-btn").addEventListener("click", async () => {
      const btn = sec.querySelector("#rrhh-submit-btn");
      if (Object.keys(answers).length < 24) {
        alert(`Por favor responde las 24 preguntas antes de enviar (llevas ${Object.keys(answers).length}/24).`);
        return;
      }
      if (!confirm("¿Confirmas enviar tu evaluación RRHH? Una vez enviada será revisada por el Administrador.")) return;
      btn.disabled = true;
      btn.textContent = "Enviando...";
      try {
        const res = await fetch("/api/student/rrhh-submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            answers: answers,
            open_answers: {
              conflicto: (sec.querySelector("#rrhh-open-conflicto").value || "").trim(),
              prioridad: (sec.querySelector("#rrhh-open-prioridad").value || "").trim()
            }
          })
        });
        const data = await res.json();
        if (!res.ok) {
          alert(data.error || "No se pudo enviar la evaluación.");
          btn.disabled = false;
          btn.textContent = "📤 Enviar Evaluación";
          return;
        }
        submittedFlag = true;
        renderQuestionnaire();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (e) {
        alert("Error de conexión al enviar la evaluación.");
        btn.disabled = false;
        btn.textContent = "📤 Enviar Evaluación";
      }
    });
  }

  function openRrhhSection() {
    const main = document.querySelector("main");
    if (!main) return;
    let sec = document.getElementById("section-rrhh");
    if (!sec) {
      sec = document.createElement("section");
      sec.id = "section-rrhh";
      main.appendChild(sec);
    }
    Array.from(main.children).forEach(child => {
      if (child.id !== "section-rrhh" && child.id !== "ev-sub-topbar" && child.id !== "student-banners-container") {
        if (!child.dataset.rrhhOrigDisplay) child.dataset.rrhhOrigDisplay = child.style.display || "";
        child.style.display = "none";
      }
    });
    sec.style.display = "flex";
    renderQuestionnaire();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function restoreOtherSections() {
    const main = document.querySelector("main");
    const sec = document.getElementById("section-rrhh");
    if (!main || !sec || sec.style.display === "none") return;
    sec.style.display = "none";
    Array.from(main.children).forEach(child => {
      if (child.dataset.rrhhOrigDisplay !== undefined) {
        child.style.display = child.dataset.rrhhOrigDisplay;
        delete child.dataset.rrhhOrigDisplay;
      }
    });
  }

  function injectSidebarButton() {
    if (document.getElementById("nav-rrhh-btn")) return;
    const sidebar = document.querySelector("aside");
    if (!sidebar) return;

    const refBtn = document.getElementById("nav-softskills-btn") ||
      Array.from(sidebar.querySelectorAll("button")).find(b =>
        (b.textContent || "").includes("Desarrollo Personal") ||
        (b.textContent || "").includes("Coaching Organizacional")
      );
    if (!refBtn || !refBtn.parentElement) return;

    const btn = document.createElement("button");
    btn.id = "nav-rrhh-btn";
    btn.type = "button";
    btn.style.cssText = "width:100%; display:flex; align-items:center; gap:0.5rem; padding:0.52rem 0.75rem; border-radius:0.65rem; font-size:0.78rem; font-weight:700; color:#e6f4f1; background:rgba(46,125,111,0.28); border:1px solid rgba(130,210,192,0.35); margin-top:0.35rem; cursor:pointer; text-align:left;";
    btn.innerHTML = `<span>🧑‍💼</span><span>Evaluación RRHH</span>`;
    btn.addEventListener("mouseenter", () => { btn.style.background = "rgba(46,125,111,0.5)"; });
    btn.addEventListener("mouseleave", () => { btn.style.background = "rgba(46,125,111,0.28)"; });
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openRrhhSection();
    });

    refBtn.parentElement.insertBefore(btn, refBtn.nextSibling);

    document.addEventListener("click", (e) => {
      const other = e.target.closest("aside button");
      if (other && other.id !== "nav-rrhh-btn") {
        restoreOtherSections();
      }
    });
  }

  // === PANEL ADMINISTRADOR: MODAL DE RESULTADO CONFIDENCIAL RRHH ===
  function openAdminResultModal(data) {
    let bg = document.getElementById("rrhh-modal-bg");
    if (!bg) {
      bg = document.createElement("div");
      bg.id = "rrhh-modal-bg";
      bg.className = "rrhh-modal-bg";
      bg.innerHTML = `<div class="rrhh-modal" id="rrhh-modal-box"></div>`;
      document.body.appendChild(bg);
      bg.addEventListener("click", (e) => { if (e.target === bg) bg.classList.remove("open"); });
    }
    const box = document.getElementById("rrhh-modal-box");
    const ev = data.evaluation;
    if (!ev) return;

    const badgeBg = ev.level === "high" ? "#e3f5ee" : ev.level === "mid" ? "#fef4dc" : "#fbecee";
    const badgeColor = ev.level === "high" ? "#1f6b5d" : ev.level === "mid" ? "#8c5f0b" : "#b63d48";

    const catsHtml = Object.values(ev.categories || {}).map(c => `
      <div style="background:#f8fbfa; border:1px solid #e1ebe7; border-radius:0.8rem; padding:0.65rem 0.85rem;">
        <div style="display:flex; justify-content:space-between; font-size:0.82rem; font-weight:800; color:#13282c;">
          <span>${escapeHtml(c.label)}</span>
          <span style="color:#1d6f8a;">${c.pct}% (${c.score}/${c.max} · prom ${c.avg}/5)</span>
        </div>
        <div class="rrhh-bar-track"><div class="rrhh-bar-fill" style="width:${c.pct}%;"></div></div>
      </div>
    `).join("");

    const openConf = (ev.open_answers && ev.open_answers.conflicto) || "Sin respuesta.";
    const openPrio = (ev.open_answers && ev.open_answers.prioridad) || "Sin respuesta.";

    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.75rem; border-bottom:1px solid #e1eae7; padding-bottom:0.8rem;">
        <div>
          <div style="font-size:0.68rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#2e7d6f;">INFORME CONFIDENCIAL · SOLO ADMINISTRADOR</div>
          <h3 style="margin:0.15rem 0 0; font-size:1.2rem; font-weight:900; color:#13282c;">🧑‍💼 Resultado RRHH · ${escapeHtml(data.student_name || data.student_email)}</h3>
          <div style="font-size:0.74rem; color:#627a7d;">Evaluado el ${escapeHtml(ev.submitted_at || "")}</div>
        </div>
        <button type="button" id="rrhh-m-close" style="background:#f1f5f4; border:1px solid #cddad6; border-radius:0.6rem; padding:0.35rem 0.7rem; font-weight:800; cursor:pointer;">✕ Cerrar</button>
      </div>

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:0.75rem; margin:0.95rem 0;">
        <div style="background:#f4f8f7; border:1px solid #d5dfdc; border-radius:0.9rem; padding:0.85rem;">
          <div style="font-size:0.68rem; font-weight:800; text-transform:uppercase; color:#5b7477;">Puntaje Global</div>
          <div style="font-size:1.85rem; font-weight:900; color:#13282c;">${ev.overall_pct}%</div>
          <div style="font-size:0.74rem; color:#4f676a; font-weight:700;">${ev.overall_score}/${ev.overall_max} pts · Prom. ${ev.overall_avg}/5</div>
        </div>
        <div style="background:${badgeBg}; border:1px solid rgba(0,0,0,0.08); border-radius:0.9rem; padding:0.85rem; display:flex; flex-direction:column; justify-content:center;">
          <div style="font-size:0.68rem; font-weight:800; text-transform:uppercase; color:${badgeColor};">Perfil Sugerido RRHH</div>
          <div style="font-size:1rem; font-weight:900; color:${badgeColor}; margin-top:0.2rem;">${escapeHtml(ev.profile)}</div>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:0.55rem; margin-bottom:1rem;">
        ${catsHtml}
      </div>

      <div style="background:#f8fbfa; border:1px solid #d5dfdc; border-radius:0.9rem; padding:0.85rem; font-size:0.8rem; color:#1b3135; display:flex; flex-direction:column; gap:0.55rem;">
        <strong style="font-size:0.82rem;">✍️ Respuestas Situacionales:</strong>
        <div><strong>Manejo de conflicto:</strong> ${escapeHtml(openConf)}</div>
        <div><strong>Priorización con recursos limitados:</strong> ${escapeHtml(openPrio)}</div>
      </div>

      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.6rem; margin-top:1rem; padding-top:0.8rem; border-top:1px solid #e1eae7;">
        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.5rem;">
          <button type="button" id="rrhh-m-reset" style="padding:0.42rem 0.85rem; border-radius:0.6rem; border:1px solid #eabec2; background:#fbecee; color:#c44550; font-size:0.76rem; font-weight:800; cursor:pointer;">↻ Permitir repetir evaluación</button>
          <button type="button" id="rrhh-m-share" style="padding:0.42rem 0.9rem; border-radius:0.6rem; font-size:0.76rem; font-weight:800; cursor:pointer; border:1px solid ${data.share_result ? "#9fd3c4" : "#c3d8e4"}; background:${data.share_result ? "#e3f5ee" : "#eef4f8"}; color:${data.share_result ? "#1f6b5d" : "#2b5c74"};">
            ${data.share_result ? "👁️ Calificación visible (Ocultar)" : "🙈 Permitir ver calificación"}
          </button>
        </div>
        <button type="button" id="rrhh-m-ok" style="padding:0.42rem 1rem; border-radius:0.6rem; border:none; background:#13282c; color:#ffffff; font-size:0.78rem; font-weight:800; cursor:pointer;">Listo</button>
      </div>
    `;

    box.querySelector("#rrhh-m-close").addEventListener("click", () => bg.classList.remove("open"));
    box.querySelector("#rrhh-m-ok").addEventListener("click", () => bg.classList.remove("open"));
    const shareBtn = box.querySelector("#rrhh-m-share");
    shareBtn.addEventListener("click", async () => {
      const nextVal = !data.share_result;
      shareBtn.disabled = true;
      try {
        const res = await fetch("/api/coach/rrhh-toggle-share", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ student_id: data.student_id, share_result: nextVal })
        });
        const resp = await res.json();
        if (!res.ok) {
          alert(resp.error || "No se pudo actualizar la visibilidad.");
          return;
        }
        data.share_result = !!resp.share_result;
        shareBtn.style.borderColor = data.share_result ? "#9fd3c4" : "#c3d8e4";
        shareBtn.style.background = data.share_result ? "#e3f5ee" : "#eef4f8";
        shareBtn.style.color = data.share_result ? "#1f6b5d" : "#2b5c74";
        shareBtn.textContent = data.share_result
          ? "👁️ Calificación visible (Ocultar)"
          : "🙈 Permitir ver calificación";
      } catch (e) {
        alert("Error de conexión al guardar la visibilidad.");
      } finally {
        shareBtn.disabled = false;
      }
    });
    box.querySelector("#rrhh-m-reset").addEventListener("click", async () => {
      if (!confirm("¿Eliminar el resultado actual para que el participante pueda responder la evaluación nuevamente?")) return;
      const res = await fetch("/api/coach/rrhh-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ student_id: data.student_id })
      });
      if (res.ok) {
        alert("✅ Evaluación reiniciada.");
        bg.classList.remove("open");
        window.location.reload();
      } else {
        alert("No se pudo reiniciar la evaluación.");
      }
    });

    bg.classList.add("open");
  }

  async function injectAdminRrhhControls() {
    if (!isCoachView()) return;
    const cards = document.querySelectorAll(".ap-card-wrapped");
    for (const card of cards) {
      if (card.dataset.rrhhPermLoaded === "1") continue;
      const email = (card.dataset.apEmail || "").trim();
      if (!email) continue;

      const body = card.querySelector(".ap-details-body") || card;
      const refLabel = Array.from(body.querySelectorAll("label")).find(l => {
        const t = (l.textContent || "").toLowerCase();
        return t.includes("hab. blandas") || t.includes("coaching jóvenes") || t.includes("coaching jovenes") || t.includes("constelaciones");
      });
      if (!refLabel || !refLabel.parentElement) continue;

      card.dataset.rrhhPermLoaded = "1";
      const grid = refLabel.parentElement;
      if (grid.querySelector(".rrhh-perm-label")) continue;

      let statusData = { student_id: null, enabled: false, submitted: false, evaluation: null };
      try {
        const res = await fetch("/api/coach/rrhh-status?email=" + encodeURIComponent(email));
        if (res.ok) statusData = await res.json();
      } catch (e) {}

      // 1. Casilla de permiso
      const label = document.createElement("label");
      label.className = refLabel.className + " rrhh-perm-label";
      label.style.cssText = refLabel.style.cssText;
      label.style.cursor = "pointer";
      label.innerHTML = `<input type="checkbox" class="rrhh-perm-chk" ${statusData.enabled ? "checked" : ""}> <span>🧑‍💼 Eval. RRHH</span>`;
      const chk = label.querySelector("input");
      const refInput = refLabel.querySelector("input[type='checkbox']");
      if (refInput && refInput.className) chk.className = refInput.className + " rrhh-perm-chk";

      chk.addEventListener("change", async () => {
        const want = chk.checked;
        chk.disabled = true;
        try {
          const res = await fetch("/api/coach/toggle-rrhh", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ student_id: statusData.student_id, email: email, enabled: want })
          });
          if (!res.ok) {
            alert("No se pudo guardar el permiso de Evaluación RRHH.");
            chk.checked = !want;
          }
        } catch (e) {
          alert("Error de conexión.");
          chk.checked = !want;
        } finally {
          chk.disabled = false;
        }
      });
      grid.appendChild(label);

      // 2. Botón para ver el resultado confidencial (solo si ya respondió)
      if (statusData.submitted && statusData.evaluation && !body.querySelector(".rrhh-view-res-btn")) {
        const resBox = document.createElement("div");
        resBox.style.cssText = "margin-top:0.55rem; padding:0.55rem 0.75rem; border-radius:0.7rem; background:#eef6f4; border:1px solid #b8dbd2; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.5rem; font-size:0.75rem;";
        resBox.innerHTML = `
          <div>
            <strong style="color:#13282c;">🧑‍💼 Evaluación RRHH completada:</strong>
            <span style="font-weight:900; color:#1d6f8a; margin-left:0.35rem;">${statusData.evaluation.overall_pct}%</span>
            <span style="color:#4f676a; margin-left:0.35rem;">· ${escapeHtml(statusData.evaluation.profile)}</span>
          </div>
          <button type="button" class="rrhh-view-res-btn" style="padding:0.28rem 0.7rem; border-radius:0.55rem; border:none; background:#1d6f8a; color:#ffffff; font-size:0.72rem; font-weight:800; cursor:pointer;">📄 Ver resultado RRHH</button>
        `;
        resBox.querySelector(".rrhh-view-res-btn").addEventListener("click", () => openAdminResultModal(statusData));
        grid.parentElement.appendChild(resBox);
      }
    }
  }

  async function initParticipantAccess() {
    if (isCoachView()) {
      injectSidebarButton();
      return;
    }
    try {
      const res = await fetch("/api/student/rrhh-access");
      if (!res.ok) return;
      const data = await res.json();
      submittedFlag = !!data.submitted;
      shareResultFlag = !!data.share_result;
      sharedEvaluation = data.evaluation || null;
      if (data.enabled) {
        injectSidebarButton();
      } else {
        const btn = document.getElementById("nav-rrhh-btn");
        if (btn) btn.remove();
        restoreOtherSections();
      }
    } catch (e) {}
  }

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => {
      initParticipantAccess();
      injectAdminRrhhControls();
    }, 600);
    const obs = new MutationObserver(() => setTimeout(injectAdminRrhhControls, 300));
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();
