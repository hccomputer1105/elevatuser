(function () {
  const STORE_KEY = "ev_dp_course_v2";
  const DEFAULT_LESSONS = [
    {
      id: "m1",
      short: "1. Qué es Coaching",
      title: "Lección 1 · ¿Qué es el Coaching para el Desarrollo Personal?",
      intro: "El coaching personal es un proceso de autoconocimiento y acción diseñado para acortar la distancia entre donde estás hoy y donde quieres estar.",
      points: [
        "No busca diagnosticar ni decirte qué hacer: te entrena a hacerte mejores preguntas.",
        "Se apoya en la responsabilidad personal: dejar de explicar por qué no puedes y elegir qué acción sí depende de ti.",
        "En este curso te conviertes en tu propio observador para aplicar las herramientas en tu día a día."
      ],
      prompt: "Auto-aplicación: ¿En qué área de tu vida estás esperando un cambio externo en lugar de tomar una primera acción propia?",
      placeholder: "Escribe una situación concreta y qué sí está bajo tu control...",
      youtube_url: "",
      materials: []
    },
    {
      id: "m2",
      short: "2. Observador y OSAR",
      title: "Lección 2 · Transformación del Observador (Modelo OSAR)",
      intro: "No actuamos según cómo son las cosas, sino según cómo las interpretamos. Ese conjunto de interpretaciones es tu 'Observador'.",
      points: [
        "O (Observador) → S (Sistema / Contexto) → A (Acciones) → R (Resultados).",
        "Aprendizaje de 1er orden: cambiar tus acciones sin cambiar tu forma de pensar (resultados limitados).",
        "Aprendizaje de 2do orden: cambiar el observador que eres para ver nuevas opciones y lograr resultados distintos."
      ],
      prompt: "Auto-aplicación: Piensa en un resultado que no te gusta hoy. ¿Qué creencia tuya está sosteniendo tus acciones actuales?",
      placeholder: "Ej: 'Creo que si delego saldrá mal, por eso termino saturado...'",
      youtube_url: "",
      materials: []
    },
    {
      id: "m3",
      short: "3. Lenguaje y PNL",
      title: "Lección 3 · Lenguaje, Juicios y Creencias Limitantes (PNL)",
      intro: "El lenguaje no solo describe la realidad: también la crea. La forma en que te hablas programa tu foco, tu ánimo y tus decisiones.",
      points: [
        "Distingue entre hechos comprobables ('llegué 10 min tarde') y juicios ('soy un desastre').",
        "Identifica palabras que te frenan ('siempre', 'nunca', 'no puedo') y cámbialas por 'todavía no' o 'elijo probar'.",
        "Reencuadre PNL: pregunta '¿qué me está enseñando este obstáculo?' en lugar de '¿por qué me pasa esto?'."
      ],
      prompt: "Auto-aplicación: Escribe una frase limitante que te repitas y transfórmala en una frase que te impulse a actuar.",
      placeholder: "De: '...'  →  A: '...'",
      youtube_url: "",
      materials: []
    },
    {
      id: "m4",
      short: "4. Emociones",
      title: "Lección 4 · Gestión Emocional y Estados de Ánimo",
      intro: "Las emociones no son buenas ni malas: son señales que predisponen tu cuerpo y tu mente hacia ciertas acciones.",
      points: [
        "Resignación ('esto no va a cambiar') cierra posibilidades; Ambición sana abre caminos y energía.",
        "Resentimiento te ata al pasado; Aceptación y paz te permiten poner límites y avanzar.",
        "Cuando cambias tu postura, respiración (4-4-6) y foco mental, puedes regular tu estado emocional en minutos."
      ],
      prompt: "Auto-aplicación: ¿Qué emoción ha predominado en ti esta semana y qué mensaje o necesidad está intentando mostrarte?",
      placeholder: "Ej: 'Sentí ansiedad porque necesitaba claridad en mis prioridades...'",
      youtube_url: "",
      materials: []
    },
    {
      id: "m5",
      short: "5. Plan GROW",
      title: "Lección 5 · Tu Sesión de Auto-Coaching (Método GROW)",
      intro: "Con el modelo GROW puedes hacerte una sesión de coaching personal en 10 minutos cada semana.",
      points: [
        "G · Goal (Meta): ¿Qué resultado específico quiero lograr en los próximos 30 días?",
        "R · Reality (Realidad): ¿Dónde estoy hoy del 1 al 10 y qué me ha frenado?",
        "O · Options (Opciones): ¿Qué 3 caminos distintos podría intentar?",
        "W · Will (Voluntad): ¿Qué paso concreto haré en las próximas 48 horas y cómo sabré que lo cumplí?"
      ],
      prompt: "Auto-aplicación: Escribe tu mini-plan GROW de esta semana (Meta + Primer paso en 48 h).",
      placeholder: "Meta: ... | Paso en 48 h: ...",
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
    return id ? `https://www.youtube.com/embed/${id}` : "";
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
      const res = await fetch("/api/course/dp");
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.lessons) && data.lessons.length > 0) {
        LESSONS = data.lessons;
        const box = document.getElementById("dp-self-course-box");
        if (box) renderCourseBox(box);
      }
    } catch (e) {}
  }

  function renderCourseBox(box) {
    const st = loadCourseState();
    if (st.active >= LESSONS.length) st.active = 0;
    const cur = LESSONS[st.active] || LESSONS[0];
    if (!cur) return;

    // Marcar automáticamente la pestaña actual como VISTA (check verde)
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
      <div class="dpc-mats">
        ${mats.map(m => {
          const href = m.data_url || m.url || "#";
          const dl = m.data_url ? `download="${esc(m.file_name || m.name || "material")}"` : `target="_blank" rel="noopener"`;
          return `<a class="dpc-mat-link" href="${esc(href)}" ${dl}>📎 ${esc(m.name || "Descargar guía / material")}</a>`;
        }).join("")}
      </div>` : "";

    box.innerHTML = `
      <div class="dpc-top">
        <div>
          <div class="dpc-badge">CURSO INTERACTIVO · AUTO-COACHING</div>
          <h3 class="dpc-title">🎓 Aprende Coaching para tu Desarrollo Personal</h3>
        </div>
        <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
          ${isCoachView() ? `<button type="button" class="dpc-btn-sec" id="dpc-open-editor" style="border-color:#1d6f8a; color:#1d6f8a;">✏️ Editar curso</button>` : ""}
          <span style="font-size:0.75rem; font-weight:800; color:#2e7d6f;">${validDoneCount}/${LESSONS.length} vistas (${pct}%)</span>
          <button type="button" class="dpc-btn-sec" id="dpc-toggle-open">${st.open ? "Ocultar curso ▲" : "Abrir curso ▼"}</button>
        </div>
      </div>
      <div class="dpc-prog-track"><div class="dpc-prog-fill" style="width:${pct}%;"></div></div>
      <div id="dpc-body" style="display:${st.open ? "block" : "none"};">
        <div class="dpc-tabs">
          ${LESSONS.map((l, i) => {
            const seen = doneSet.has(l.id);
            return `<button type="button" class="dpc-tab ${i === st.active ? "active" : ""} ${seen ? "viewed" : ""}" data-dpc-idx="${i}">
              ${seen ? `<span class="dpc-chk" title="Ya visto">✓</span>` : ""}<span>${esc(l.short)}</span>
            </button>`;
          }).join("")}
        </div>
        <div class="dpc-lesson">
          <h4>${esc(cur.title)}</h4>
          ${cur.intro ? `<p style="margin:0;">${esc(cur.intro)}</p>` : ""}
          ${Array.isArray(cur.points) && cur.points.length ? `<ul class="dpc-points">${cur.points.map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
          ${embedUrl ? `<div class="dpc-video-wrap"><iframe src="${esc(embedUrl)}" allowfullscreen loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe></div>` : ""}
          ${matsHtml}
          ${cur.prompt ? `
            <div class="dpc-reflect">
              <label for="dpc-note">${esc(cur.prompt)}</label>
              <textarea id="dpc-note" placeholder="${esc(cur.placeholder || "")}">${esc(st.notes[cur.id] || "")}</textarea>
            </div>` : ""}
          <div class="dpc-actions">
            <button type="button" class="dpc-btn-sec" id="dpc-prev" ${st.active === 0 ? "disabled" : ""}>← Anterior</button>
            <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
              <button type="button" class="dpc-btn-primary" id="dpc-mark-done">
                ${isCompleted ? "✅ Lección completada" : "Marcar lección completada"}
              </button>
              <button type="button" class="dpc-btn-sec" id="dpc-next" ${st.active >= LESSONS.length - 1 ? "disabled" : ""}>Siguiente →</button>
            </div>
          </div>
        </div>
      </div>
    `;

    const edBtn = box.querySelector("#dpc-open-editor");
    if (edBtn) edBtn.addEventListener("click", openAdminCourseModal);

    box.querySelector("#dpc-toggle-open").addEventListener("click", () => {
      const s = loadCourseState();
      s.open = !s.open;
      saveCourseState(s);
      renderCourseBox(box);
    });

    box.querySelectorAll("[data-dpc-idx]").forEach(btn => {
      btn.addEventListener("click", () => {
        const s = loadCourseState();
        const nextIdx = Number(btn.dataset.dpcIdx);
        s.active = nextIdx;
        const lessonObj = LESSONS[nextIdx];
        if (lessonObj && !s.viewed.includes(lessonObj.id)) s.viewed.push(lessonObj.id);
        saveCourseState(s);
        renderCourseBox(box);
      });
    });

    const noteEl = box.querySelector("#dpc-note");
    if (noteEl) {
      noteEl.addEventListener("input", () => {
        const s = loadCourseState();
        s.notes[cur.id] = noteEl.value;
        saveCourseState(s);
      });
    }

    box.querySelector("#dpc-mark-done").addEventListener("click", () => {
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

    const prevBtn = box.querySelector("#dpc-prev");
    if (prevBtn) prevBtn.addEventListener("click", () => {
      const s = loadCourseState();
      if (s.active > 0) s.active -= 1;
      saveCourseState(s);
      renderCourseBox(box);
    });

    const nextBtn = box.querySelector("#dpc-next");
    if (nextBtn) nextBtn.addEventListener("click", () => {
      const s = loadCourseState();
      if (s.active < LESSONS.length - 1) s.active += 1;
      saveCourseState(s);
      renderCourseBox(box);
    });
  }

  function findTargetHeaderCard() {
    const heads = Array.from(document.querySelectorAll("main h1, main h2, main h3, main span, main p, main div"));
    for (const el of heads) {
      const txt = (el.textContent || "").trim().toLowerCase();
      if ((txt.includes("transformación del observador") || txt.includes("transformacion del observador") || txt.includes("desarrollo personal ontológico")) && el.children.length <= 4) {
        const card = el.closest("div.rounded-2xl, div.rounded-xl, div.bg-white, div[class*='border']");
        if (card && card.parentElement) return card;
      }
    }
    return null;
  }

  function injectDpCourse() {
    const theoryBox = document.getElementById("luna-theory-dp");
    const targetCard = findTargetHeaderCard();
    let box = document.getElementById("dp-self-course-box");
    if (!theoryBox && !targetCard) return;

    if (!box) {
      box = document.createElement("div");
      box.id = "dp-self-course-box";
      renderCourseBox(box);
      fetchLessonsFromServer();
    }

    if (theoryBox && theoryBox.parentElement) {
      if (theoryBox.nextElementSibling !== box) theoryBox.insertAdjacentElement("afterend", box);
    } else if (targetCard && targetCard.parentElement) {
      if (box.nextElementSibling !== targetCard) targetCard.parentElement.insertBefore(box, targetCard);
    }
  }

  // === PANEL ADMINISTRADOR: ALIMENTAR CURSO (LECCIONES, GUÍAS, MATERIALES Y YOUTUBE) ===
  let draftLessons = [];

  async function openAdminCourseModal() {
    let bg = document.getElementById("dp-course-admin-bg");
    if (!bg) {
      bg = document.createElement("div");
      bg.id = "dp-course-admin-bg";
      bg.innerHTML = `<div class="dpca-modal" id="dpca-box"></div>`;
      document.body.appendChild(bg);
      bg.addEventListener("click", (e) => { if (e.target === bg) bg.classList.remove("open"); });
    }
    bg.classList.add("open");
    await fetchLessonsFromServer();
    draftLessons = JSON.parse(JSON.stringify(LESSONS));
    renderAdminCourseModal();
  }

  function renderAdminCourseModal() {
    const bg = document.getElementById("dp-course-admin-bg");
    const box = document.getElementById("dpca-box");
    if (!box) return;

    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e1eae7; padding-bottom:0.75rem; margin-bottom:0.85rem;">
        <div>
          <h3 style="margin:0; font-size:1.15rem; font-weight:900;">🎓 Editor del Curso · Desarrollo Personal</h3>
          <div style="font-size:0.74rem; color:#5b7477;">Agrega o edita pestañas, videos de YouTube, guías/PDF y preguntas de auto-aplicación.</div>
        </div>
        <button type="button" id="dpca-close" class="dpc-btn-sec">✕ Cerrar</button>
      </div>

      <div id="dpca-list">
        ${draftLessons.map((l, i) => `
          <div class="dpca-item" data-idx="${i}">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
              <strong style="font-size:0.84rem; color:#1d6f8a;">Pestaña #${i + 1}: ${esc(l.short)}</strong>
              <div style="display:flex; gap:0.35rem;">
                <button type="button" class="dpc-btn-sec dpca-up" data-i="${i}" ${i === 0 ? "disabled" : ""}>↑</button>
                <button type="button" class="dpc-btn-sec dpca-down" data-i="${i}" ${i === draftLessons.length - 1 ? "disabled" : ""}>↓</button>
                <button type="button" class="dpc-btn-sec dpca-del" data-i="${i}" style="color:#c44550; border-color:#eabec2;">🗑 Eliminar</button>
              </div>
            </div>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:0.5rem;">
              <div><label class="dpca-lbl">Nombre corto de la pestaña</label><input class="dpca-inp" data-f="short" data-i="${i}" value="${esc(l.short)}"></div>
              <div><label class="dpca-lbl">Título de la lección</label><input class="dpca-inp" data-f="title" data-i="${i}" value="${esc(l.title)}"></div>
            </div>
            <div><label class="dpca-lbl">Introducción / explicación</label><textarea class="dpca-ta" rows="2" data-f="intro" data-i="${i}">${esc(l.intro)}</textarea></div>
            <div><label class="dpca-lbl">Puntos clave (uno por línea)</label><textarea class="dpca-ta" rows="3" data-f="points" data-i="${i}">${esc((l.points || []).join("\n"))}</textarea></div>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:0.5rem;">
              <div><label class="dpca-lbl">Video de YouTube (opcional)</label><input class="dpca-inp" data-f="youtube_url" data-i="${i}" value="${esc(l.youtube_url || "")}" placeholder="https://www.youtube.com/watch?v=..."></div>
              <div><label class="dpca-lbl">Pregunta de auto-aplicación</label><input class="dpca-inp" data-f="prompt" data-i="${i}" value="${esc(l.prompt || "")}"></div>
            </div>
            <div style="background:#ffffff; border:1px dashed #b8dbd2; border-radius:0.7rem; padding:0.6rem 0.75rem;">
              <label class="dpca-lbl">Guías y materiales de apoyo</label>
              <div style="display:flex; flex-direction:column; gap:0.35rem; margin-bottom:0.45rem;">
                ${(l.materials || []).map((m, mi) => `
                  <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.76rem; background:#f2f8f6; padding:0.3rem 0.55rem; border-radius:0.5rem;">
                    <span>📎 <strong>${esc(m.name)}</strong> ${m.data_url ? "(archivo subido)" : `(${esc(m.url)})`}</span>
                    <button type="button" class="dpca-del-mat" data-i="${i}" data-mi="${mi}" style="border:none; background:transparent; color:#c44550; font-weight:800; cursor:pointer;">✕</button>
                  </div>`).join("") || `<span style="font-size:0.72rem; color:#627a7d;">Sin materiales aún.</span>`}
              </div>
              <div style="display:flex; flex-wrap:wrap; gap:0.4rem; align-items:center;">
                <input class="dpca-inp" id="dpca-mname-${i}" placeholder="Nombre (ej. Guía PDF)" style="flex:1; min-width:140px;">
                <input class="dpca-inp" id="dpca-murl-${i}" placeholder="Enlace URL (Drive, PDF...)" style="flex:1.5; min-width:180px;">
                <button type="button" class="dpc-btn-sec dpca-add-link" data-i="${i}">+ Agregar enlace</button>
                <label class="dpc-btn-sec" style="cursor:pointer;">
                  📤 Subir archivo
                  <input type="file" class="dpca-upload-file" data-i="${i}" accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg" style="display:none;">
                </label>
              </div>
            </div>
          </div>
        `).join("")}
      </div>

      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.6rem; padding-top:0.75rem; border-top:1px solid #e1eae7;">
        <button type="button" id="dpca-add-lesson" class="dpc-btn-sec">+ Agregar nueva pestaña / lección</button>
        <button type="button" id="dpca-save" class="dpc-btn-primary">💾 Guardar cambios del curso</button>
      </div>
    `;

    box.querySelector("#dpca-close").addEventListener("click", () => bg.classList.remove("open"));

    box.querySelectorAll("[data-f]").forEach(el => {
      el.addEventListener("input", () => {
        const i = Number(el.dataset.i);
        const f = el.dataset.f;
        if (f === "points") {
          draftLessons[i].points = el.value.split("\n").map(x => x.trim()).filter(Boolean);
        } else {
          draftLessons[i][f] = el.value;
        }
      });
    });

    box.querySelectorAll(".dpca-up").forEach(btn => btn.addEventListener("click", () => {
      const i = Number(btn.dataset.i);
      if (i > 0) { [draftLessons[i - 1], draftLessons[i]] = [draftLessons[i], draftLessons[i - 1]]; renderAdminCourseModal(); }
    }));
    box.querySelectorAll(".dpca-down").forEach(btn => btn.addEventListener("click", () => {
      const i = Number(btn.dataset.i);
      if (i < draftLessons.length - 1) { [draftLessons[i], draftLessons[i + 1]] = [draftLessons[i + 1], draftLessons[i]]; renderAdminCourseModal(); }
    }));
    box.querySelectorAll(".dpca-del").forEach(btn => btn.addEventListener("click", () => {
      const i = Number(btn.dataset.i);
      if (draftLessons.length <= 1) return alert("El curso debe tener al menos 1 lección.");
      if (!confirm("¿Eliminar esta lección?")) return;
      draftLessons.splice(i, 1);
      renderAdminCourseModal();
    }));

    box.querySelectorAll(".dpca-add-link").forEach(btn => btn.addEventListener("click", () => {
      const i = Number(btn.dataset.i);
      const name = (box.querySelector("#dpca-mname-" + i).value || "").trim() || "Material de apoyo";
      const url = (box.querySelector("#dpca-murl-" + i).value || "").trim();
      if (!url) return alert("Pega el enlace URL del material.");
      if (!Array.isArray(draftLessons[i].materials)) draftLessons[i].materials = [];
      draftLessons[i].materials.push({ name, url, data_url: "", file_name: "" });
      renderAdminCourseModal();
    }));

    box.querySelectorAll(".dpca-upload-file").forEach(inp => inp.addEventListener("change", () => {
      const i = Number(inp.dataset.i);
      const file = inp.files && inp.files[0];
      if (!file) return;
      if (file.size > 3 * 1024 * 1024) {
        alert("El archivo supera 3 MB. Para archivos más pesados, súbelo a Google Drive y usa 'Agregar enlace'.");
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        const customName = (box.querySelector("#dpca-mname-" + i).value || "").trim() || file.name;
        if (!Array.isArray(draftLessons[i].materials)) draftLessons[i].materials = [];
        draftLessons[i].materials.push({ name: customName, url: "", data_url: ev.target.result, file_name: file.name });
        renderAdminCourseModal();
      };
      reader.readAsDataURL(file);
    }));

    box.querySelectorAll(".dpca-del-mat").forEach(btn => btn.addEventListener("click", () => {
      const i = Number(btn.dataset.i);
      const mi = Number(btn.dataset.mi);
      draftLessons[i].materials.splice(mi, 1);
      renderAdminCourseModal();
    }));

    box.querySelector("#dpca-add-lesson").addEventListener("click", () => {
      const n = draftLessons.length + 1;
      draftLessons.push({
        id: "m_" + Date.now(),
        short: `${n}. Nueva lección`,
        title: `Lección ${n} · Título de la lección`,
        intro: "",
        points: [],
        prompt: "Auto-aplicación: ¿Qué te llevas de esta lección y cómo lo aplicarás hoy?",
        placeholder: "Escribe tu reflexión...",
        youtube_url: "",
        materials: []
      });
      renderAdminCourseModal();
    });

    box.querySelector("#dpca-save").addEventListener("click", async () => {
      const saveBtn = box.querySelector("#dpca-save");
      saveBtn.disabled = true;
      saveBtn.textContent = "Guardando...";
      try {
        const res = await fetch("/api/coach/course/dp/save", {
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
        const courseBox = document.getElementById("dp-self-course-box");
        if (courseBox) renderCourseBox(courseBox);
        alert("✅ Curso actualizado correctamente. Los participantes ya verán el nuevo contenido.");
      } catch (e) {
        alert("Error de conexión al guardar.");
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = "💾 Guardar cambios del curso";
      }
    });
  }

  function injectAdminSidebarButton() {
    if (!isCoachView() || document.getElementById("nav-section-desarrollo-cursos")) return;
    const sidebar = document.querySelector("aside");
    if (!sidebar) return;

    // Buscar el encabezado "PROGRAMAS DE COACHING" para insertar el nuevo apartado justo antes
    const programasHeader = Array.from(sidebar.querySelectorAll("div, p, span, h3, h4")).find(el =>
      (el.textContent || "").trim().toUpperCase() === "PROGRAMAS DE COACHING" && el.children.length === 0
    );

    const section = document.createElement("div");
    section.id = "nav-section-desarrollo-cursos";
    section.style.cssText = "margin:0.85rem 0 0.65rem 0; padding:0.65rem 0 0.35rem 0; border-top:1px solid rgba(255,255,255,0.12); border-bottom:1px solid rgba(255,255,255,0.12);";

    const title = document.createElement("div");
    title.style.cssText = "font-size:0.62rem; font-weight:800; letter-spacing:0.08em; text-transform:uppercase; color:#9ec5be; padding:0 0.5rem 0.35rem 0.5rem;";
    title.textContent = "Desarrollo de Cursos";

    const btn = document.createElement("button");
    btn.id = "nav-admin-dp-course";
    btn.type = "button";
    btn.style.cssText = "width:100%; display:flex; align-items:center; gap:0.5rem; padding:0.5rem 0.75rem; border-radius:0.65rem; font-size:0.78rem; font-weight:700; color:#e6f4f1; background:rgba(29,111,138,0.28); border:1px solid rgba(114,195,218,0.35); margin-top:0.15rem; cursor:pointer; text-align:left;";
    btn.innerHTML = `<span>🎓</span><span>Curso Desarrollo Personal</span>`;
    btn.addEventListener("mouseenter", () => { btn.style.background = "rgba(29,111,138,0.5)"; });
    btn.addEventListener("mouseleave", () => { btn.style.background = "rgba(29,111,138,0.28)"; });
    btn.addEventListener("click", openAdminCourseModal);

    section.appendChild(title);
    section.appendChild(btn);

    if (programasHeader && programasHeader.parentElement) {
      programasHeader.parentElement.insertBefore(section, programasHeader);
    } else {
      const refBtn = document.getElementById("nav-admin-billing") ||
        document.getElementById("nav-admin-analytics") ||
        Array.from(sidebar.querySelectorAll("button")).find(b => (b.textContent || "").includes("Admin · Alumnos y Libros"));
      if (!refBtn || !refBtn.parentElement) return;
      refBtn.parentElement.insertBefore(section, refBtn.nextSibling);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => {
      injectAdminSidebarButton();
      injectDpCourse();
    }, 550);
    setTimeout(injectDpCourse, 1400);
    document.addEventListener("click", () => setTimeout(injectDpCourse, 220));
  });
})();
