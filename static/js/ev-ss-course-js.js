(function () {
  const STORE_KEY = "ev_ss_course_v1";
  const DEFAULT_LESSONS = [
    {
      id: "ss1",
      short: "1. Comunicación & Radical Candor",
      title: "Lección 1 · Comunicación Estratégica y Radical Candor",
      intro: "Comunicar bien hoy no es hablar más, sino combinar empatía genuina con claridad directa para evitar malentendidos y suposiciones.",
      points: [
        "Radical Candor: preocuparte personalmente por el otro mientras te atreves a desafiarlo de forma directa y respetuosa.",
        "Evita la 'empatía ruinosa' (callar para no incomodar) y la 'agresión ofensiva' (ser duro sin respeto).",
        "Estructura mensajes accionables: Contexto + Hecho + Impacto + Próximo paso con fecha."
      ],
      prompt: "Auto-aplicación: ¿Qué conversación difícil vienes postergando y cómo la plantearías con empatía y claridad?",
      placeholder: "Redacta tu idea inicial de conversación...",
      youtube_url: "",
      materials: []
    },
    {
      id: "ss2",
      short: "2. Agilidad Emocional",
      title: "Lección 2 · Inteligencia y Agilidad Emocional (RULER)",
      intro: "La agilidad emocional es la capacidad de notar tus emociones con precisión sin quedar atrapado en ellas, eligiendo cómo actuar según tus valores.",
      points: [
        "Amplía tu vocabulario emocional: no solo estás 'estresado' o 'mal'; identifica si es saturación, incertidumbre o frustración.",
        "Aplica la regla de los 90 segundos: pausa física y respiración 4-4-6 antes de responder un correo o mensaje tenso.",
        "Trata las emociones como datos útiles, no como órdenes absolutas."
      ],
      prompt: "Auto-aplicación: Recuerda un momento tenso reciente. ¿Qué emoción sentiste realmente y qué respuesta más inteligente elegirías hoy?",
      placeholder: "Emoción exacta y nueva respuesta...",
      youtube_url: "",
      materials: []
    },
    {
      id: "ss3",
      short: "3. Seguridad Psicológica",
      title: "Lección 3 · Seguridad Psicológica y Colaboración Ágil",
      intro: "Los equipos de alto rendimiento no son los que no cometen errores, sino aquellos donde cualquiera puede preguntar, proponer o alertar riesgos sin miedo.",
      points: [
        "Cambia '¿quién tuvo la culpa?' por '¿qué falló en el proceso y cómo lo prevenimos?'.",
        "Valida las ideas diferentes con preguntas curiosas: '¿qué ves tú que yo no estoy viendo?'.",
        "En trabajo híbrido o remoto, haz visibles los acuerdos, prioridades y reconocimientos por escrito."
      ],
      prompt: "Auto-aplicación: ¿Qué pequeño gesto harás esta semana para que las personas a tu alrededor se sientan más seguras opinando?",
      placeholder: "Ej: escuchar sin interrumpir y agradecer cuando alguien señale un riesgo...",
      youtube_url: "",
      materials: []
    },
    {
      id: "ss4",
      short: "4. Pensamiento Crítico",
      title: "Lección 4 · Pensamiento Crítico y Toma de Decisiones",
      intro: "En entornos rápidos y llenos de información, pensar con criterio propio te protege de sesgos cognitivos y decisiones impulsivas.",
      points: [
        "Primeros principios: desarma un problema complejo en sus verdades básicas en lugar de copiar 'como siempre se ha hecho'.",
        "Cuidado con el sesgo de confirmación: busca deliberadamente 1 argumento en contra de tu idea preferida.",
        "Decisiones tipo 1 vs. tipo 2: si es reversible, decide rápido y ajusta; si es irreversible, analiza con calma."
      ],
      prompt: "Auto-aplicación: Escribe una decisión pendiente y un dato que necesites verificar antes de elegir.",
      placeholder: "Decisión y argumento contrario a considerar...",
      youtube_url: "",
      materials: []
    },
    {
      id: "ss5",
      short: "5. Energía y Deep Work",
      title: "Lección 5 · Gestión de la Energía y Enfoque Profundo (Deep Work)",
      intro: "El recurso más escaso hoy no es el tiempo, sino la atención enfocada. Trabajar sin interrupciones rinde el triple que el multitasking.",
      points: [
        "Identifica tus 90 minutos de máxima energía mental y resérvalos para tareas estratégicas (Q2).",
        "Agrupa mensajes, correos y notificaciones en ventanas fijas del día en lugar de responder al instante.",
        "Micro-pausas reales (caminar, agua, vista lejos de pantallas) para sostener rendimiento sin agotamiento."
      ],
      prompt: "Auto-aplicación: ¿Qué interrupción diaria eliminarás mañana para proteger un bloque de 45 min de trabajo profundo?",
      placeholder: "Ej: silenciar grupos de chat de 9:00 a 9:45 a.m...",
      youtube_url: "",
      materials: []
    },
    {
      id: "ss6",
      short: "6. Negociación Moderna",
      title: "Lección 6 · Negociación Ganar-Ganar e Influencia (Harvard)",
      intro: "Influir sin imponer es clave para liderar proyectos, clientes y acuerdos personales sostenibles en el tiempo.",
      points: [
        "Separa a las personas del problema: firme con el objetivo, suave con el trato humano.",
        "Negocia por intereses reales (el 'para qué'), no por posiciones rígidas (lo que cada uno exige al inicio).",
        "Llega siempre con tu MAAN (Mejor Alternativa a un Acuerdo Negociado) para negociar con tranquilidad."
      ],
      prompt: "Auto-aplicación: ¿Qué acuerdo importante tienes próximo y cuál es tu interés real más allá de tu postura inicial?",
      placeholder: "Interés real + Plan B...",
      youtube_url: "",
      materials: []
    }
  ];

  let LESSONS = JSON.parse(JSON.stringify(DEFAULT_LESSONS));
  let lessonsLoaded = false;

  function isCoachView() {
    const txt = document.body.innerText || "";
    return txt.includes("Admin · Alumnos y Libros") || txt.includes("ADMINISTRADOR · COACH");
  }

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function getYouTubeEmbedUrl(url) {
    if (!url) return "";
    const u = String(url).trim();
    let id = "";
    const m1 = u.match(/[?&]v=([a-zA-Z0-9_-]{6,})/);
    const m2 = u.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/);
    const m3 = u.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{6,})/);
    const m4 = u.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{6,})/);
    if (m1) id = m1[1];
    else if (m2) id = m2[1];
    else if (m3) id = m3[1];
    else if (m4) id = m4[1];
    return id ? "https://www.youtube.com/embed/" + id : "";
  }

  function loadCourseState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return { active: 0, viewed: [], completed: [], notes: {}, open: true };
      const parsed = JSON.parse(raw);
      return {
        active: typeof parsed.active === "number" ? parsed.active : 0,
        viewed: Array.isArray(parsed.viewed) ? parsed.viewed : [],
        completed: Array.isArray(parsed.completed) ? parsed.completed : [],
        notes: parsed.notes && typeof parsed.notes === "object" ? parsed.notes : {},
        open: parsed.open !== false
      };
    } catch (e) {
      return { active: 0, viewed: [], completed: [], notes: {}, open: true };
    }
  }

  function saveCourseState(st) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(st)); } catch (e) {}
  }

  async function fetchLessonsFromServer() {
    if (lessonsLoaded) return;
    lessonsLoaded = true;
    try {
      const res = await fetch("/api/course/softskills");
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.lessons) && data.lessons.length > 0) {
        LESSONS = data.lessons;
        const box = document.getElementById("ss-self-course-box");
        if (box) renderCourseBox(box);
      }
    } catch (e) {}
  }

  function renderCourseBox(box) {
    const st = loadCourseState();
    if (st.active >= LESSONS.length) st.active = 0;
    const cur = LESSONS[st.active] || LESSONS[0];
    if (!cur) return;

    if (st.open && !st.viewed.includes(cur.id)) {
      st.viewed.push(cur.id);
      saveCourseState(st);
    }

    const doneSet = new Set([...st.viewed, ...st.completed]);
    const validDoneCount = LESSONS.filter(l => doneSet.has(l.id)).length;
    const pct = LESSONS.length ? Math.round((validDoneCount / LESSONS.length) * 100) : 0;
    const isCompleted = st.completed.includes(cur.id);

    const embedUrl = getYouTubeEmbedUrl(cur.youtube_url);
    const mats = Array.isArray(cur.materials) ? cur.materials : [];
    const matsHtml = mats.length ? `
      <div class="ssc-mats">
        ${mats.map(m => {
          const href = m.data_url || m.url || "#";
          const dl = m.data_url ? `download="${esc(m.file_name || m.name || "material")}"` : `target="_blank" rel="noopener"`;
          return `<a class="ssc-mat-link" href="${esc(href)}" ${dl}>📎 ${esc(m.name || "Descargar guía / material")}</a>`;
        }).join("")}
      </div>` : "";

    box.innerHTML = `
      <div class="ssc-top">
        <div>
          <div class="ssc-badge">CURSO INTERACTIVO MODERNO · SOFT SKILLS 2026</div>
          <h3 class="ssc-title">🧩 Domina las Habilidades Blandas del Futuro</h3>
        </div>
        <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
          ${isCoachView() ? `<button type="button" class="ssc-btn-sec" id="ssc-open-editor" style="border-color:#1d6f8a; color:#1d6f8a;">✏️ Editar curso</button>` : ""}
          <span style="font-size:0.75rem; font-weight:800; color:#2e7d6f;">${validDoneCount}/${LESSONS.length} vistas (${pct}%)</span>
          <button type="button" class="ssc-btn-sec" id="ssc-toggle-open">${st.open ? "Ocultar curso ▲" : "Abrir curso ▼"}</button>
        </div>
      </div>
      <div class="ssc-prog-track"><div class="ssc-prog-fill" style="width:${pct}%;"></div></div>
      <div id="ssc-body" style="display:${st.open ? "block" : "none"};">
        <div class="ssc-tabs">
          ${LESSONS.map((l, i) => {
            const seen = doneSet.has(l.id);
            return `<button type="button" class="ssc-tab ${i === st.active ? "active" : ""} ${seen ? "viewed" : ""}" data-ssc-idx="${i}">
              ${seen ? `<span class="ssc-chk" title="Ya visto">✓</span>` : ""}<span>${esc(l.short)}</span>
            </button>`;
          }).join("")}
        </div>
        <div class="ssc-lesson">
          <h4>${esc(cur.title)}</h4>
          ${cur.intro ? `<p style="margin:0;">${esc(cur.intro)}</p>` : ""}
          ${Array.isArray(cur.points) && cur.points.length ? `<ul class="ssc-points">${cur.points.map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
          ${embedUrl ? `<div class="ssc-video-wrap"><iframe src="${esc(embedUrl)}" allowfullscreen loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe></div>` : ""}
          ${matsHtml}
          ${cur.prompt ? `
            <div class="ssc-reflect">
              <label for="ssc-note">${esc(cur.prompt)}</label>
              <textarea id="ssc-note" placeholder="${esc(cur.placeholder || "")}">${esc(st.notes[cur.id] || "")}</textarea>
            </div>` : ""}
          <div class="ssc-actions">
            <button type="button" class="ssc-btn-sec" id="ssc-prev" ${st.active === 0 ? "disabled" : ""}>← Anterior</button>
            <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
              <button type="button" class="ssc-btn-primary" id="ssc-mark-done">
                ${isCompleted ? "✅ Lección completada" : "Marcar lección completada"}
              </button>
              <button type="button" class="ssc-btn-sec" id="ssc-next" ${st.active >= LESSONS.length - 1 ? "disabled" : ""}>Siguiente →</button>
            </div>
          </div>
        </div>
      </div>
    `;

    const edBtn = box.querySelector("#ssc-open-editor");
    if (edBtn) edBtn.addEventListener("click", openAdminCourseModal);

    box.querySelector("#ssc-toggle-open").addEventListener("click", () => {
      const s = loadCourseState();
      s.open = !s.open;
      saveCourseState(s);
      renderCourseBox(box);
    });

    box.querySelectorAll("[data-ssc-idx]").forEach(btn => {
      btn.addEventListener("click", () => {
        const s = loadCourseState();
        const nextIdx = Number(btn.dataset.sscIdx);
        s.active = nextIdx;
        const lessonObj = LESSONS[nextIdx];
        if (lessonObj && !s.viewed.includes(lessonObj.id)) s.viewed.push(lessonObj.id);
        saveCourseState(s);
        renderCourseBox(box);
      });
    });

    const noteEl = box.querySelector("#ssc-note");
    if (noteEl) {
      noteEl.addEventListener("input", () => {
        const s = loadCourseState();
        s.notes[cur.id] = noteEl.value;
        saveCourseState(s);
      });
    }

    box.querySelector("#ssc-mark-done").addEventListener("click", () => {
      const s = loadCourseState();
      if (!s.viewed.includes(cur.id)) s.viewed.push(cur.id);
      if (!s.completed.includes(cur.id)) {
        s.completed.push(cur.id);
        if (s.active < LESSONS.length - 1) s.active += 1;
      } else {
        s.completed = s.completed.filter(x => x !== cur.id);
      }
      saveCourseState(s);
      renderCourseBox(box);
    });

    const prevBtn = box.querySelector("#ssc-prev");
    if (prevBtn) prevBtn.addEventListener("click", () => {
      const s = loadCourseState();
      if (s.active > 0) s.active -= 1;
      saveCourseState(s);
      renderCourseBox(box);
    });

    const nextBtn = box.querySelector("#ssc-next");
    if (nextBtn) nextBtn.addEventListener("click", () => {
      const s = loadCourseState();
      if (s.active < LESSONS.length - 1) s.active += 1;
      saveCourseState(s);
      renderCourseBox(box);
    });
  }

  function injectSsCourse() {
    const sec = document.getElementById("section-softskills");
    if (!sec || sec.style.display === "none") return;
    const header = sec.querySelector(".ss-header");
    if (!header) return;

    let box = document.getElementById("ss-self-course-box");
    if (!box) {
      box = document.createElement("div");
      box.id = "ss-self-course-box";
      header.insertAdjacentElement("afterend", box);
      renderCourseBox(box);
      fetchLessonsFromServer();
    } else if (header.nextElementSibling !== box) {
      header.insertAdjacentElement("afterend", box);
    }
  }

  // === PANEL ADMINISTRADOR: EDITOR CURSO HABILIDADES BLANDAS ===
  let draftLessons = [];
  const NL = String.fromCharCode(10);

  async function openAdminCourseModal() {
    let bg = document.getElementById("ss-course-admin-bg");
    if (!bg) {
      bg = document.createElement("div");
      bg.id = "ss-course-admin-bg";
      bg.innerHTML = `<div class="ssca-modal" id="ssca-box"></div>`;
      document.body.appendChild(bg);
      bg.addEventListener("click", (e) => { if (e.target === bg) bg.classList.remove("open"); });
    }
    bg.classList.add("open");
    await fetchLessonsFromServer();
    draftLessons = JSON.parse(JSON.stringify(LESSONS));
    renderAdminCourseModal();
  }

  function renderAdminCourseModal() {
    const bg = document.getElementById("ss-course-admin-bg");
    const box = document.getElementById("ssca-box");
    if (!box) return;

    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e1eae7; padding-bottom:0.75rem; margin-bottom:0.85rem;">
        <div>
          <h3 style="margin:0; font-size:1.15rem; font-weight:900;">🧩 Editor del Curso · Habilidades Blandas</h3>
          <div style="font-size:0.74rem; color:#5b7477;">Agrega o edita pestañas, videos de YouTube, guías/PDF y preguntas de auto-aplicación.</div>
        </div>
        <button type="button" id="ssca-close" class="ssc-btn-sec">✕ Cerrar</button>
      </div>

      <div id="ssca-list">
        ${draftLessons.map((l, i) => `
          <div class="ssca-item" data-idx="${i}">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
              <strong style="font-size:0.84rem; color:#1d6f8a;">Pestaña #${i + 1}: ${esc(l.short)}</strong>
              <div style="display:flex; gap:0.35rem;">
                <button type="button" class="ssc-btn-sec ssca-up" data-i="${i}" ${i === 0 ? "disabled" : ""}>↑</button>
                <button type="button" class="ssc-btn-sec ssca-down" data-i="${i}" ${i === draftLessons.length - 1 ? "disabled" : ""}>↓</button>
                <button type="button" class="ssc-btn-sec ssca-del" data-i="${i}" style="color:#c44550; border-color:#eabec2;">🗑 Eliminar</button>
              </div>
            </div>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:0.5rem;">
              <div><label class="ssca-lbl">Nombre corto de la pestaña</label><input class="ssca-inp" data-f="short" data-i="${i}" value="${esc(l.short)}"></div>
              <div><label class="ssca-lbl">Título de la lección</label><input class="ssca-inp" data-f="title" data-i="${i}" value="${esc(l.title)}"></div>
            </div>
            <div><label class="ssca-lbl">Introducción / explicación</label><textarea class="ssca-ta" rows="2" data-f="intro" data-i="${i}">${esc(l.intro)}</textarea></div>
            <div><label class="ssca-lbl">Puntos clave (uno por línea)</label><textarea class="ssca-ta" rows="3" data-f="points" data-i="${i}">${esc((l.points || []).join(NL))}</textarea></div>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:0.5rem;">
              <div><label class="ssca-lbl">Video de YouTube (opcional)</label><input class="ssca-inp" data-f="youtube_url" data-i="${i}" value="${esc(l.youtube_url || "")}" placeholder="https://www.youtube.com/watch?v=..."></div>
              <div><label class="ssca-lbl">Pregunta de auto-aplicación</label><input class="ssca-inp" data-f="prompt" data-i="${i}" value="${esc(l.prompt || "")}"></div>
            </div>
            <div style="background:#ffffff; border:1px dashed #b8d8e2; border-radius:0.7rem; padding:0.6rem 0.75rem;">
              <label class="ssca-lbl">Guías y materiales de apoyo</label>
              <div style="display:flex; flex-direction:column; gap:0.35rem; margin-bottom:0.45rem;">
                ${(l.materials || []).map((m, mi) => `
                  <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.76rem; background:#f2f8fa; padding:0.3rem 0.55rem; border-radius:0.5rem;">
                    <span>📎 <strong>${esc(m.name)}</strong> ${m.data_url ? "(archivo subido)" : `(${esc(m.url)})`}</span>
                    <button type="button" class="ssca-del-mat" data-i="${i}" data-mi="${mi}" style="border:none; background:transparent; color:#c44550; font-weight:800; cursor:pointer;">✕</button>
                  </div>`).join("") || `<span style="font-size:0.72rem; color:#627a7d;">Sin materiales aún.</span>`}
              </div>
              <div style="display:flex; flex-wrap:wrap; gap:0.4rem; align-items:center;">
                <input class="ssca-inp" id="ssca-mname-${i}" placeholder="Nombre (ej. Guía PDF)" style="flex:1; min-width:140px;">
                <input class="ssca-inp" id="ssca-murl-${i}" placeholder="Enlace URL (Drive, PDF...)" style="flex:1.5; min-width:180px;">
                <button type="button" class="ssc-btn-sec ssca-add-link" data-i="${i}">+ Agregar enlace</button>
                <label class="ssc-btn-sec" style="cursor:pointer;">
                  📤 Subir archivo
                  <input type="file" class="ssca-upload-file" data-i="${i}" accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg" style="display:none;">
                </label>
              </div>
            </div>
          </div>
        `).join("")}
      </div>

      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.6rem; padding-top:0.75rem; border-top:1px solid #e1eae7;">
        <button type="button" id="ssca-add-lesson" class="ssc-btn-sec">+ Agregar nueva pestaña / lección</button>
        <button type="button" id="ssca-save" class="ssc-btn-primary">💾 Guardar cambios del curso</button>
      </div>
    `;

    box.querySelector("#ssca-close").addEventListener("click", () => bg.classList.remove("open"));

    box.querySelectorAll("[data-f]").forEach(el => {
      el.addEventListener("input", () => {
        const i = Number(el.dataset.i);
        const f = el.dataset.f;
        if (f === "points") {
          draftLessons[i].points = el.value.split(NL).map(x => x.trim()).filter(Boolean);
        } else {
          draftLessons[i][f] = el.value;
        }
      });
    });

    box.querySelectorAll(".ssca-up").forEach(btn => btn.addEventListener("click", () => {
      const i = Number(btn.dataset.i);
      if (i > 0) { [draftLessons[i - 1], draftLessons[i]] = [draftLessons[i], draftLessons[i - 1]]; renderAdminCourseModal(); }
    }));
    box.querySelectorAll(".ssca-down").forEach(btn => btn.addEventListener("click", () => {
      const i = Number(btn.dataset.i);
      if (i < draftLessons.length - 1) { [draftLessons[i], draftLessons[i + 1]] = [draftLessons[i + 1], draftLessons[i]]; renderAdminCourseModal(); }
    }));
    box.querySelectorAll(".ssca-del").forEach(btn => btn.addEventListener("click", () => {
      const i = Number(btn.dataset.i);
      if (draftLessons.length <= 1) return alert("El curso debe tener al menos 1 lección.");
      if (!confirm("¿Eliminar esta lección?")) return;
      draftLessons.splice(i, 1);
      renderAdminCourseModal();
    }));

    box.querySelectorAll(".ssca-add-link").forEach(btn => btn.addEventListener("click", () => {
      const i = Number(btn.dataset.i);
      const name = (box.querySelector("#ssca-mname-" + i).value || "").trim() || "Material de apoyo";
      const url = (box.querySelector("#ssca-murl-" + i).value || "").trim();
      if (!url) return alert("Pega el enlace URL del material.");
      if (!Array.isArray(draftLessons[i].materials)) draftLessons[i].materials = [];
      draftLessons[i].materials.push({ name, url, data_url: "", file_name: "" });
      renderAdminCourseModal();
    }));

    box.querySelectorAll(".ssca-upload-file").forEach(inp => inp.addEventListener("change", () => {
      const i = Number(inp.dataset.i);
      const file = inp.files && inp.files[0];
      if (!file) return;
      if (file.size > 3 * 1024 * 1024) {
        alert("El archivo supera 3 MB. Para archivos más pesados, súbelo a Google Drive y usa 'Agregar enlace'.");
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        const customName = (box.querySelector("#ssca-mname-" + i).value || "").trim() || file.name;
        if (!Array.isArray(draftLessons[i].materials)) draftLessons[i].materials = [];
        draftLessons[i].materials.push({ name: customName, url: "", data_url: ev.target.result, file_name: file.name });
        renderAdminCourseModal();
      };
      reader.readAsDataURL(file);
    }));

    box.querySelectorAll(".ssca-del-mat").forEach(btn => btn.addEventListener("click", () => {
      const i = Number(btn.dataset.i);
      const mi = Number(btn.dataset.mi);
      draftLessons[i].materials.splice(mi, 1);
      renderAdminCourseModal();
    }));

    box.querySelector("#ssca-add-lesson").addEventListener("click", () => {
      const n = draftLessons.length + 1;
      draftLessons.push({
        id: "ss_" + Date.now(),
        short: `${n}. Nueva lección`,
        title: `Lección ${n} · Título de la lección`,
        intro: "",
        points: [],
        prompt: "Auto-aplicación: ¿Cómo aplicarás esta habilidad hoy?",
        placeholder: "Escribe tu reflexión...",
        youtube_url: "",
        materials: []
      });
      renderAdminCourseModal();
    });

    box.querySelector("#ssca-save").addEventListener("click", async () => {
      const saveBtn = box.querySelector("#ssca-save");
      saveBtn.disabled = true;
      saveBtn.textContent = "Guardando...";
      try {
        const res = await fetch("/api/coach/course/softskills/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lessons: draftLessons })
        });
        const data = await res.json();
        if (!res.ok) {
          alert(data.error || "No se pudo guardar el curso.");
          return;
        }
        LESSONS = data.lessons;
        const courseBox = document.getElementById("ss-self-course-box");
        if (courseBox) renderCourseBox(courseBox);
        alert("✅ Curso de Habilidades Blandas actualizado correctamente.");
      } catch (e) {
        alert("Error de conexión al guardar.");
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = "💾 Guardar cambios del curso";
      }
    });
  }

  function injectAdminSidebarButton() {
    if (!isCoachView() || document.getElementById("nav-admin-ss-course")) return;
    const sidebar = document.querySelector("aside");
    if (!sidebar) return;

    const btn = document.createElement("button");
    btn.id = "nav-admin-ss-course";
    btn.type = "button";
    btn.style.cssText = "width:100%; display:flex; align-items:center; gap:0.5rem; padding:0.5rem 0.75rem; border-radius:0.65rem; font-size:0.78rem; font-weight:700; color:#e6f4f1; background:rgba(29,111,138,0.28); border:1px solid rgba(114,195,218,0.35); margin-top:0.35rem; cursor:pointer; text-align:left;";
    btn.innerHTML = `<span>🧩</span><span>Curso Habilidades Blandas</span>`;
    btn.addEventListener("mouseenter", () => { btn.style.background = "rgba(29,111,138,0.5)"; });
    btn.addEventListener("mouseleave", () => { btn.style.background = "rgba(29,111,138,0.28)"; });
    btn.addEventListener("click", openAdminCourseModal);

    // Insertar dentro del apartado existente "DESARROLLO DE CURSOS"
    const section = document.getElementById("nav-section-desarrollo-cursos");
    if (section) {
      section.appendChild(btn);
      return;
    }

    const dpBtn = document.getElementById("nav-admin-dp-course");
    if (dpBtn && dpBtn.parentElement) {
      dpBtn.parentElement.insertBefore(btn, dpBtn.nextSibling);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => {
      injectAdminSidebarButton();
      injectSsCourse();
    }, 650);
    setTimeout(injectAdminSidebarButton, 1500);
    document.addEventListener("click", () => setTimeout(injectSsCourse, 180));
    const obs = new MutationObserver(() => {
      const sec = document.getElementById("section-softskills");
      if (sec && sec.style.display !== "none" && !document.getElementById("ss-self-course-box")) {
        injectSsCourse();
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();
