(function () {
  const STORE_KEY = "ev_softskills_v1";
  const SKILLS = [
    { key: "comunicacion", label: "Comunicación Asertiva" },
    { key: "emocional", label: "Inteligencia Emocional" },
    { key: "liderazgo", label: "Liderazgo e Influencia" },
    { key: "equipo", label: "Trabajo en Equipo" },
    { key: "critico", label: "Pensamiento Crítico" },
    { key: "tiempo", label: "Gestión del Tiempo" },
    { key: "negociacion", label: "Negociación y Conflictos" },
    { key: "adaptabilidad", label: "Adaptabilidad y Resiliencia" }
  ];

  const HABITS = [
    { id: "h1", text: "Semana 1: Practicar escucha activa 5 min sin interrumpir ni aconsejar." },
    { id: "h2", text: "Semana 1: Redactar 1 mensaje usando Comunicación No Violenta (CNV)." },
    { id: "h3", text: "Semana 2: Dar 1 feedback constructivo o reconocimiento con formato SBI." },
    { id: "h4", text: "Semana 2: Planificar el día con la Matriz de Eisenhower antes de las 9:00 a.m." },
    { id: "h5", text: "Semana 3: Hacer 1 pausa RULER diaria para etiquetar y regular una emoción." },
    { id: "h6", text: "Semana 4: Documentar 1 logro o aprendizaje clave usando el método STAR." }
  ];

  const DEFAULT_STATE = {
    scores: {
      comunicacion: 5, emocional: 5, liderazgo: 5, equipo: 6,
      critico: 5, tiempo: 5, negociacion: 4, adaptabilidad: 6
    },
    cnv: { obs: "", sent: "", nec: "", pet: "" },
    sbi: { sit: "", comp: "", imp: "" },
    eisenhower: [],
    ruler: { r: "", u: "", l: "", e: "", reg: "" },
    harvard: { tema: "", pos: "", inter: "", batna: "" },
    star: { s: "", t: "", a: "", r: "" },
    habitsDone: []
  };

  let state = loadState();
  let radarChart = null;
  let activeTab = "diag";

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULT_STATE));
      const parsed = JSON.parse(raw);
      return {
        ...JSON.parse(JSON.stringify(DEFAULT_STATE)),
        ...parsed,
        scores: { ...DEFAULT_STATE.scores, ...(parsed.scores || {}) },
        cnv: { ...DEFAULT_STATE.cnv, ...(parsed.cnv || {}) },
        sbi: { ...DEFAULT_STATE.sbi, ...(parsed.sbi || {}) },
        ruler: { ...DEFAULT_STATE.ruler, ...(parsed.ruler || {}) },
        harvard: { ...DEFAULT_STATE.harvard, ...(parsed.harvard || {}) },
        star: { ...DEFAULT_STATE.star, ...(parsed.star || {}) },
        eisenhower: Array.isArray(parsed.eisenhower) ? parsed.eisenhower : [],
        habitsDone: Array.isArray(parsed.habitsDone) ? parsed.habitsDone : []
      };
    } catch (e) {
      return JSON.parse(JSON.stringify(DEFAULT_STATE));
    }
  }

  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
    updateHeaderPct();
  }

  function calcProgressPct() {
    const scoreAvg = SKILLS.reduce((acc, s) => acc + (Number(state.scores[s.key]) || 0), 0) / (SKILLS.length * 10);
    const filledTools = [
      state.cnv.obs && state.cnv.pet,
      state.sbi.sit && state.sbi.imp,
      state.eisenhower.length > 0,
      state.ruler.l && state.ruler.reg,
      state.harvard.inter && state.harvard.batna,
      state.star.s && state.star.r
    ].filter(Boolean).length / 6;
    const habitsRatio = state.habitsDone.length / HABITS.length;
    return Math.round(((scoreAvg * 0.4) + (filledTools * 0.3) + (habitsRatio * 0.3)) * 100);
  }

  function updateHeaderPct() {
    const el = document.getElementById("ss-total-pct");
    if (el) el.textContent = calcProgressPct() + "%";
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function buildCnvPreview() {
    const { obs, sent, nec, pet } = state.cnv;
    if (!obs && !sent && !nec && !pet) return "Completa los 4 campos para generar tu mensaje asertivo listo para enviar.";
    return `“Cuando <strong>${escapeHtml(obs || "...")}</strong>, me siento <strong>${escapeHtml(sent || "...")}</strong> porque necesito <strong>${escapeHtml(nec || "...")}</strong>. ¿Te parecería posible que <strong>${escapeHtml(pet || "...")}</strong>?”`;
  }

  function buildSbiPreview() {
    const { sit, comp, imp } = state.sbi;
    if (!sit && !comp && !imp) return "Completa Situación, Comportamiento e Impacto para redactar tu feedback efectivo.";
    return `“En <strong>${escapeHtml(sit || "...")}</strong>, observé que <strong>${escapeHtml(comp || "...")}</strong>, y eso generó <strong>${escapeHtml(imp || "...")}</strong>.”`;
  }

  function renderRadar() {
    const canvas = document.getElementById("ss-radar-canvas");
    if (!canvas || typeof Chart === "undefined") return;
    if (radarChart) radarChart.destroy();
    radarChart = new Chart(canvas, {
      type: "radar",
      data: {
        labels: SKILLS.map(s => s.label),
        datasets: [{
          label: "Nivel actual (1-10)",
          data: SKILLS.map(s => Number(state.scores[s.key]) || 0),
          backgroundColor: "rgba(29, 111, 138, 0.2)",
          borderColor: "#1d6f8a",
          borderWidth: 2,
          pointBackgroundColor: "#2e7d6f",
          pointRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: {
            beginAtZero: true,
            min: 0,
            max: 10,
            ticks: { stepSize: 2 }
          }
        },
        plugins: { legend: { display: false } }
      }
    });
  }

  function renderSectionContent() {
    const sec = document.getElementById("section-softskills");
    if (!sec) return;

    const tabsHtml = [
      { id: "diag", label: "1. Diagnóstico y Radar" },
      { id: "comm", label: "2. Comunicación (CNV + SBI)" },
      { id: "time", label: "3. Enfoque (Eisenhower)" },
      { id: "emo",  label: "4. Emociones y Acuerdos (RULER + Harvard)" },
      { id: "plan", label: "5. Plan 30 Días (STAR)" }
    ].map(t => `<button type="button" class="ss-tab ${activeTab === t.id ? "active" : ""}" data-ss-tab="${t.id}">${t.label}</button>`).join("");

    let bodyHtml = "";

    if (activeTab === "diag") {
      const sliders = SKILLS.map(s => {
        const val = Number(state.scores[s.key]) || 0;
        return `<div class="ss-slider-row">
          <div style="display:flex; justify-content:space-between; font-size:0.8rem; font-weight:700; margin-bottom:0.25rem;">
            <span>${s.label}</span>
            <span id="ss-val-${s.key}" style="color:#1d6f8a;">${val}/10</span>
          </div>
          <input type="range" min="1" max="10" value="${val}" data-ss-skill="${s.key}" style="width:100%; accent-color:#1d6f8a;">
        </div>`;
      }).join("");

      const lowest = [...SKILLS].sort((a, b) => (state.scores[a.key] || 0) - (state.scores[b.key] || 0))[0];
      bodyHtml = `
        <div class="ss-card">
          <div class="ss-grid-2" style="align-items:center;">
            <div>
              <h3 style="margin:0 0 0.25rem; font-size:1rem; font-weight:900; color:#13282c;">Autoevaluación de Competencias Blandas</h3>
              <p style="margin:0 0 0.85rem; font-size:0.78rem; color:#5b7477;">Ajusta cada barra del 1 al 10 según tu realidad actual. Tu área prioritaria de mejora aparece destacada.</p>
              ${sliders}
            </div>
            <div style="display:flex; flex-direction:column; gap:0.75rem;">
              <div style="position:relative; height:320px; width:100%; background:#f8fbfa; border:1px solid #e0ebe7; border-radius:0.9rem; padding:0.75rem;">
                <canvas id="ss-radar-canvas"></canvas>
              </div>
              <div style="background:#eef6f4; border:1px solid #b8dbd2; border-radius:0.8rem; padding:0.7rem 0.9rem; font-size:0.8rem; color:#163d37;">
                🎯 <strong>Prioridad recomendada:</strong> <span id="ss-priority-lbl">${lowest.label} (${state.scores[lowest.key]}/10)</span>.
                Dedica tus próximas prácticas a fortalecer esta competencia.
              </div>
            </div>
          </div>
        </div>
      `;
    } else if (activeTab === "comm") {
      bodyHtml = `
        <div class="ss-grid-2">
          <div class="ss-card">
            <h3 style="margin:0 0 0.2rem; font-size:0.98rem; font-weight:900;">🗣️ Constructor CNV (Comunicación No Violenta)</h3>
            <p style="margin:0 0 0.75rem; font-size:0.76rem; color:#5b7477;">Expresa límites y peticiones con claridad y sin generar defensividad.</p>
            <div style="display:flex; flex-direction:column; gap:0.55rem;">
              <div><label class="ss-lbl">1. Observación (hecho sin juicio)</label><input class="ss-input" data-ss-cnv="obs" value="${escapeHtml(state.cnv.obs)}" placeholder="Ej. en la reunión de ayer se pospuso la entrega sin aviso"></div>
              <div><label class="ss-lbl">2. Sentimiento</label><input class="ss-input" data-ss-cnv="sent" value="${escapeHtml(state.cnv.sent)}" placeholder="Ej. frustrado / preocupado"></div>
              <div><label class="ss-lbl">3. Necesidad</label><input class="ss-input" data-ss-cnv="nec" value="${escapeHtml(state.cnv.nec)}" placeholder="Ej. previsibilidad y coordinación"></div>
              <div><label class="ss-lbl">4. Petición concreta</label><input class="ss-input" data-ss-cnv="pet" value="${escapeHtml(state.cnv.pet)}" placeholder="Ej. me avises al menos 2 horas antes si habrá cambios"></div>
            </div>
            <div class="ss-preview-box" id="ss-cnv-preview">${buildCnvPreview()}</div>
            <div style="margin-top:0.6rem; display:flex; justify-content:flex-end;">
              <button type="button" class="ss-btn-sec" id="ss-copy-cnv">📋 Copiar mensaje</button>
            </div>
          </div>

          <div class="ss-card">
            <h3 style="margin:0 0 0.2rem; font-size:0.98rem; font-weight:900;">🎯 Feedback Efectivo (Modelo SBI)</h3>
            <p style="margin:0 0 0.75rem; font-size:0.76rem; color:#5b7477;">Ideal para dar reconocimiento o retroalimentación profesional objetiva.</p>
            <div style="display:flex; flex-direction:column; gap:0.55rem;">
              <div><label class="ss-lbl">S · Situación (cuándo y dónde)</label><input class="ss-input" data-ss-sbi="sit" value="${escapeHtml(state.sbi.sit)}" placeholder="Ej. la presentación al cliente del martes"></div>
              <div><label class="ss-lbl">B · Comportamiento (acción observable)</label><textarea class="ss-textarea" data-ss-sbi="comp" placeholder="Ej. resumiste los beneficios en tres puntos concretos">${escapeHtml(state.sbi.comp)}</textarea></div>
              <div><label class="ss-lbl">I · Impacto (efecto generado)</label><textarea class="ss-textarea" data-ss-sbi="imp" placeholder="Ej. el cliente comprendió la propuesta y aprobó avanzar">${escapeHtml(state.sbi.imp)}</textarea></div>
            </div>
            <div class="ss-preview-box" id="ss-sbi-preview">${buildSbiPreview()}</div>
            <div style="margin-top:0.6rem; display:flex; justify-content:flex-end;">
              <button type="button" class="ss-btn-sec" id="ss-copy-sbi">📋 Copiar feedback</button>
            </div>
          </div>
        </div>
      `;
    } else if (activeTab === "time") {
      const renderQuad = (qId, title, cls, hint) => {
        const tasks = state.eisenhower.filter(t => t.quad === qId);
        const list = tasks.length
          ? tasks.map(t => `
              <div class="ss-task-item ${t.done ? "done" : ""}">
                <label style="display:flex; align-items:center; gap:0.4rem; cursor:pointer; flex:1;">
                  <input type="checkbox" data-ss-toggle-task="${t.id}" ${t.done ? "checked" : ""}>
                  <span>${escapeHtml(t.text)}</span>
                </label>
                <button type="button" data-ss-del-task="${t.id}" style="border:none; background:transparent; color:#b63d48; cursor:pointer; font-weight:800;">✕</button>
              </div>`).join("")
          : `<div style="font-size:0.73rem; color:#627a7d;">${hint}</div>`;
        return `<div class="ss-quad ${cls}"><strong style="font-size:0.8rem;">${title}</strong>${list}</div>`;
      };

      bodyHtml = `
        <div class="ss-card">
          <h3 style="margin:0 0 0.25rem; font-size:1rem; font-weight:900;">⏱ Matriz de Eisenhower (Priorización Estratégica)</h3>
          <p style="margin:0 0 0.75rem; font-size:0.78rem; color:#5b7477;">Clasifica tus pendientes según urgencia e importancia para proteger tu energía mental.</p>
          <div style="display:flex; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.85rem;">
            <input id="ss-task-input" class="ss-input" placeholder="Escribe una tarea o compromiso..." style="flex:1; min-width:220px;">
            <select id="ss-task-quad" class="ss-select" style="width:auto; min-width:210px;">
              <option value="q1">Q1 · Urgente + Importante (Hacer ya)</option>
              <option value="q2" selected>Q2 · Importante / No urgente (Planificar)</option>
              <option value="q3">Q3 · Urgente / No importante (Delegar)</option>
              <option value="q4">Q4 · Ni urgente ni importante (Eliminar)</option>
            </select>
            <button type="button" id="ss-add-task" class="ss-btn">+ Agregar</button>
          </div>
          <div class="ss-eisen-grid">
            ${renderQuad("q1", "🔥 Q1 · Hacer ya", "ss-q1", "Crisis o entregas inmediatas.")}
            ${renderQuad("q2", "🌱 Q2 · Planificar (Clave)", "ss-q2", "Crecimiento, estrategia y prevención.")}
            ${renderQuad("q3", "🤝 Q3 · Delegar", "ss-q3", "Interrupciones que otros pueden resolver.")}
            ${renderQuad("q4", "🧹 Q4 · Eliminar / Posponer", "ss-q4", "Distracciones de bajo impacto.")}
          </div>
        </div>
      `;
    } else if (activeTab === "emo") {
      bodyHtml = `
        <div class="ss-grid-2">
          <div class="ss-card">
            <h3 style="margin:0 0 0.2rem; font-size:0.98rem; font-weight:900;">🧠 Regulación Emocional (Método RULER)</h3>
            <p style="margin:0 0 0.75rem; font-size:0.76rem; color:#5b7477;">Herramienta de inteligencia emocional para responder con calma en lugar de reaccionar.</p>
            <div style="display:flex; flex-direction:column; gap:0.55rem;">
              <div><label class="ss-lbl">R · Reconocer (¿qué noté en mi cuerpo/mente?)</label><input class="ss-input" data-ss-ruler="r" value="${escapeHtml(state.ruler.r)}" placeholder="Ej. tensión en hombros y prisa"></div>
              <div><label class="ss-lbl">U · Entender (¿qué lo detonó?)</label><input class="ss-input" data-ss-ruler="u" value="${escapeHtml(state.ruler.u)}" placeholder="Ej. miedo a quedar mal con la entrega"></div>
              <div><label class="ss-lbl">L · Etiquetar (emoción exacta)</label><input class="ss-input" data-ss-ruler="l" value="${escapeHtml(state.ruler.l)}" placeholder="Ej. ansiedad / impotencia / entusiasmo"></div>
              <div><label class="ss-lbl">E · Expresar (cómo comunicarlo sano)</label><input class="ss-input" data-ss-ruler="e" value="${escapeHtml(state.ruler.e)}" placeholder="Ej. pedir una pausa de 10 min para ordenar ideas"></div>
              <div><label class="ss-lbl">R · Regular (acción inmediata)</label><input class="ss-input" data-ss-ruler="reg" value="${escapeHtml(state.ruler.reg)}" placeholder="Ej. respiración 4-4-6 + priorizar 1 sola tarea"></div>
            </div>
          </div>

          <div class="ss-card">
            <h3 style="margin:0 0 0.2rem; font-size:0.98rem; font-weight:900;">🤝 Negociación Ganar-Ganar (Método Harvard)</h3>
            <p style="margin:0 0 0.75rem; font-size:0.76rem; color:#5b7477;">Separa a las personas del problema y negocia por intereses, no por posturas rígidas.</p>
            <div style="display:flex; flex-direction:column; gap:0.55rem;">
              <div><label class="ss-lbl">Situación o conflicto a negociar</label><input class="ss-input" data-ss-harv="tema" value="${escapeHtml(state.harvard.tema)}" placeholder="Ej. redistribución de carga o acuerdo salarial"></div>
              <div><label class="ss-lbl">Posición aparente (lo que ambos exigen)</label><textarea class="ss-textarea" data-ss-harv="pos" placeholder="¿Qué pide cada parte inicialmente?">${escapeHtml(state.harvard.pos)}</textarea></div>
              <div><label class="ss-lbl">Intereses reales (el para qué detrás)</label><textarea class="ss-textarea" data-ss-harv="inter" placeholder="¿Qué valor o necesidad busca proteger cada uno?">${escapeHtml(state.harvard.inter)}</textarea></div>
              <div><label class="ss-lbl">MAAN / Plan B (si no hay acuerdo)</label><input class="ss-input" data-ss-harv="batna" value="${escapeHtml(state.harvard.batna)}" placeholder="Tu mejor alternativa realista fuera de esta mesa"></div>
            </div>
          </div>
        </div>
      `;
    } else if (activeTab === "plan") {
      const habitsHtml = HABITS.map(h => {
        const checked = state.habitsDone.includes(h.id);
        return `<label class="ss-habit-row">
          <input type="checkbox" data-ss-habit="${h.id}" ${checked ? "checked" : ""} style="margin-top:2px;">
          <span style="${checked ? "text-decoration:line-through; color:#5b7477;" : ""}">${h.text}</span>
        </label>`;
      }).join("");

      bodyHtml = `
        <div class="ss-grid-2">
          <div class="ss-card">
            <h3 style="margin:0 0 0.25rem; font-size:0.98rem; font-weight:900;">✅ Checklist de Micro-Hábitos (30 Días)</h3>
            <p style="margin:0 0 0.75rem; font-size:0.76rem; color:#5b7477;">Marca cada práctica conforme la apliques en tu vida real o laboral.</p>
            <div style="display:flex; flex-direction:column; gap:0.5rem;">${habitsHtml}</div>
          </div>

          <div class="ss-card">
            <h3 style="margin:0 0 0.25rem; font-size:0.98rem; font-weight:900;">⭐ Registro de Logro (Método STAR)</h3>
            <p style="margin:0 0 0.75rem; font-size:0.76rem; color:#5b7477;">Documenta un caso real donde aplicaste una habilidad blanda con éxito.</p>
            <div style="display:flex; flex-direction:column; gap:0.55rem;">
              <div><label class="ss-lbl">S · Situación</label><input class="ss-input" data-ss-star="s" value="${escapeHtml(state.star.s)}" placeholder="Contexto breve del desafío"></div>
              <div><label class="ss-lbl">T · Tarea</label><input class="ss-input" data-ss-star="t" value="${escapeHtml(state.star.t)}" placeholder="¿Qué responsabilidad tenías?"></div>
              <div><label class="ss-lbl">A · Acción</label><textarea class="ss-textarea" data-ss-star="a" placeholder="¿Qué habilidad blanda y pasos concretos aplicaste?">${escapeHtml(state.star.a)}</textarea></div>
              <div><label class="ss-lbl">R · Resultado</label><input class="ss-input" data-ss-star="r" value="${escapeHtml(state.star.r)}" placeholder="Impacto medible o aprendizaje obtenido"></div>
            </div>
          </div>
        </div>
      `;
    }

    sec.innerHTML = `
      <div class="ss-header">
        <div>
          <div style="font-size:0.68rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#1d6f8a;">PROGRAMA INTEGRAL · HERRAMIENTAS ACTUALES</div>
          <h2 style="margin:0.15rem 0 0; font-size:1.45rem; font-weight:900; color:#13282c;">🧩 Desarrollo de Habilidades Blandas</h2>
        </div>
        <div style="display:flex; align-items:center; gap:0.75rem;">
          <div style="text-align:right;">
            <div id="ss-total-pct" style="font-size:1.5rem; font-weight:900; color:#1d6f8a; line-height:1;">${calcProgressPct()}%</div>
            <div style="font-size:0.66rem; color:#627a7d; font-weight:700;">Progreso</div>
          </div>
          <button type="button" id="ss-back-btn" class="ss-btn-sec">← Volver</button>
        </div>
      </div>
      <div class="ss-tabs">${tabsHtml}</div>
      ${bodyHtml}
    `;

    bindEvents(sec);
    if (activeTab === "diag") setTimeout(renderRadar, 30);
  }

  function bindEvents(sec) {
    sec.querySelectorAll("[data-ss-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.ssTab;
        renderSectionContent();
      });
    });

    const backBtn = sec.querySelector("#ss-back-btn");
    if (backBtn) {
      backBtn.addEventListener("click", () => {
        restoreOtherSections();
        const navBtn = Array.from(document.querySelectorAll("aside button")).find(b => {
          const t = (b.textContent || "").toLowerCase();
          return t.includes("actividades") || t.includes("admin");
        });
        if (navBtn) navBtn.click();
      });
    }

    // Sliders
    sec.querySelectorAll("[data-ss-skill]").forEach(inp => {
      inp.addEventListener("input", () => {
        const key = inp.dataset.ssSkill;
        const val = Number(inp.value);
        state.scores[key] = val;
        const lbl = document.getElementById("ss-val-" + key);
        if (lbl) lbl.textContent = val + "/10";
        const lowest = [...SKILLS].sort((a, b) => (state.scores[a.key] || 0) - (state.scores[b.key] || 0))[0];
        const prio = document.getElementById("ss-priority-lbl");
        if (prio) prio.textContent = `${lowest.label} (${state.scores[lowest.key]}/10)`;
        saveState();
        if (radarChart) {
          radarChart.data.datasets[0].data = SKILLS.map(s => Number(state.scores[s.key]) || 0);
          radarChart.update();
        }
      });
    });

    // CNV / SBI
    sec.querySelectorAll("[data-ss-cnv]").forEach(el => {
      el.addEventListener("input", () => {
        state.cnv[el.dataset.ssCnv] = el.value;
        saveState();
        const prev = document.getElementById("ss-cnv-preview");
        if (prev) prev.innerHTML = buildCnvPreview();
      });
    });
    sec.querySelectorAll("[data-ss-sbi]").forEach(el => {
      el.addEventListener("input", () => {
        state.sbi[el.dataset.ssSbi] = el.value;
        saveState();
        const prev = document.getElementById("ss-sbi-preview");
        if (prev) prev.innerHTML = buildSbiPreview();
      });
    });
    const copyCnv = sec.querySelector("#ss-copy-cnv");
    if (copyCnv) copyCnv.addEventListener("click", () => {
      const txt = `Cuando ${state.cnv.obs}, me siento ${state.cnv.sent} porque necesito ${state.cnv.nec}. ¿Te parecería posible que ${state.cnv.pet}?`;
      navigator.clipboard && navigator.clipboard.writeText(txt);
      copyCnv.textContent = "✅ Copiado";
      setTimeout(() => { copyCnv.textContent = "📋 Copiar mensaje"; }, 1500);
    });
    const copySbi = sec.querySelector("#ss-copy-sbi");
    if (copySbi) copySbi.addEventListener("click", () => {
      const txt = `En ${state.sbi.sit}, observé que ${state.sbi.comp}, y eso generó ${state.sbi.imp}.`;
      navigator.clipboard && navigator.clipboard.writeText(txt);
      copySbi.textContent = "✅ Copiado";
      setTimeout(() => { copySbi.textContent = "📋 Copiar feedback"; }, 1500);
    });

    // Eisenhower
    const addTaskBtn = sec.querySelector("#ss-add-task");
    if (addTaskBtn) {
      addTaskBtn.addEventListener("click", () => {
        const inp = sec.querySelector("#ss-task-input");
        const q = sec.querySelector("#ss-task-quad").value;
        const txt = (inp.value || "").trim();
        if (!txt) return;
        state.eisenhower.push({ id: String(Date.now()), text: txt, quad: q, done: false });
        saveState();
        renderSectionContent();
      });
    }
    sec.querySelectorAll("[data-ss-toggle-task]").forEach(chk => {
      chk.addEventListener("change", () => {
        const t = state.eisenhower.find(x => x.id === chk.dataset.ssToggleTask);
        if (t) t.done = chk.checked;
        saveState();
        renderSectionContent();
      });
    });
    sec.querySelectorAll("[data-ss-del-task]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.eisenhower = state.eisenhower.filter(x => x.id !== btn.dataset.ssDelTask);
        saveState();
        renderSectionContent();
      });
    });

    // RULER / Harvard / STAR
    sec.querySelectorAll("[data-ss-ruler]").forEach(el => {
      el.addEventListener("input", () => { state.ruler[el.dataset.ssRuler] = el.value; saveState(); });
    });
    sec.querySelectorAll("[data-ss-harv]").forEach(el => {
      el.addEventListener("input", () => { state.harvard[el.dataset.ssHarv] = el.value; saveState(); });
    });
    sec.querySelectorAll("[data-ss-star]").forEach(el => {
      el.addEventListener("input", () => { state.star[el.dataset.ssStar] = el.value; saveState(); });
    });

    // Habits
    sec.querySelectorAll("[data-ss-habit]").forEach(chk => {
      chk.addEventListener("change", () => {
        const id = chk.dataset.ssHabit;
        if (chk.checked && !state.habitsDone.includes(id)) state.habitsDone.push(id);
        if (!chk.checked) state.habitsDone = state.habitsDone.filter(x => x !== id);
        saveState();
        renderSectionContent();
      });
    });
  }

  function openSoftSkillsSection() {
    const main = document.querySelector("main");
    if (!main) return;
    let sec = document.getElementById("section-softskills");
    if (!sec) {
      sec = document.createElement("section");
      sec.id = "section-softskills";
      main.appendChild(sec);
    }
    Array.from(main.children).forEach(child => {
      if (child.id !== "section-softskills" && child.id !== "ev-sub-topbar" && child.id !== "student-banners-container") {
        if (!child.dataset.ssOrigDisplay) child.dataset.ssOrigDisplay = child.style.display || "";
        child.style.display = "none";
      }
    });
    sec.style.display = "flex";
    renderSectionContent();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function restoreOtherSections() {
    const main = document.querySelector("main");
    const sec = document.getElementById("section-softskills");
    if (!main || !sec || sec.style.display === "none") return;
    sec.style.display = "none";
    Array.from(main.children).forEach(child => {
      if (child.dataset.ssOrigDisplay !== undefined) {
        child.style.display = child.dataset.ssOrigDisplay;
        delete child.dataset.ssOrigDisplay;
      }
    });
  }

  function injectSidebarButton() {
    if (document.getElementById("nav-softskills-btn")) return;
    const sidebar = document.querySelector("aside");
    if (!sidebar) return;

    const refBtn = Array.from(sidebar.querySelectorAll("button")).find(b =>
      (b.textContent || "").includes("Desarrollo Personal") ||
      (b.textContent || "").includes("Coaching Organizacional")
    );
    if (!refBtn || !refBtn.parentElement) return;

    const btn = document.createElement("button");
    btn.id = "nav-softskills-btn";
    btn.type = "button";
    btn.style.cssText = "width:100%; display:flex; align-items:center; gap:0.5rem; padding:0.52rem 0.75rem; border-radius:0.65rem; font-size:0.78rem; font-weight:700; color:#e6f4f1; background:rgba(29,111,138,0.28); border:1px solid rgba(114,195,218,0.35); margin-top:0.35rem; cursor:pointer; text-align:left;";
    btn.innerHTML = `<span>🧩</span><span>Habilidades Blandas</span>`;
    btn.addEventListener("mouseenter", () => { btn.style.background = "rgba(29,111,138,0.48)"; });
    btn.addEventListener("mouseleave", () => { btn.style.background = "rgba(29,111,138,0.28)"; });
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openSoftSkillsSection();
    });

    refBtn.parentElement.insertBefore(btn, refBtn.nextSibling);

    document.addEventListener("click", (e) => {
      const other = e.target.closest("aside button");
      if (other && other.id !== "nav-softskills-btn") {
        restoreOtherSections();
      }
    });
  }

  async function checkAndInjectSidebarButton() {
    const isCoach = (document.body.innerText || "").includes("ADMINISTRADOR · COACH");
    if (isCoach) {
      injectSidebarButton();
      return;
    }
    try {
      const res = await fetch("/api/student/softskills-access");
      if (!res.ok) return;
      const data = await res.json();
      if (data.enabled) {
        injectSidebarButton();
      } else {
        const btn = document.getElementById("nav-softskills-btn");
        if (btn) btn.remove();
        restoreOtherSections();
      }
    } catch (e) {}
  }

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(checkAndInjectSidebarButton, 400);
  });
})();
