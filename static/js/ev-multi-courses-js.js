(function () {
  const NL = String.fromCharCode(10);

  const COURSES = {
    org: {
      icon: "🏢",
      badge: "CURSO INTERACTIVO · EMPRESAS Y LIDERAZGO",
      title: "Curso de Coaching Organizacional",
      menuLabel: "Curso Coaching Organizacional",
      matchHeads: ["organizacional"],
      defaults: [
        { id: "org1", short: "1. Cultura y Rol", title: "Lección 1 · Liderazgo Coach en la Organización", intro: "Pasar de ser un jefe que controla tareas a un líder coach que desarrolla autonomía y resultados.", points: ["Escucha activa antes de dar soluciones.", "Alinea propósito individual con objetivos del negocio.", "Pregunta más, ordena menos."], prompt: "Auto-aplicación: ¿Qué situación de tu equipo hoy podrías abordar con una pregunta en lugar de dar una orden?", placeholder: "Escribe la situación y la pregunta...", youtube_url: "", materials: [] },
        { id: "org2", short: "2. Metas OKR", title: "Lección 2 · Alineación de Metas y KPIs (OKR)", intro: "Define objetivos claros y resultados clave medibles para evitar esfuerzos dispersos.", points: ["Objetivo inspirador + 2 a 3 resultados medibles.", "Revisión semanal breve de obstáculos y avances.", "Menos prioridades, mayor ejecución."], prompt: "Auto-aplicación: Redacta 1 objetivo clave del mes y cómo medirás su éxito.", placeholder: "Objetivo + métrica...", youtube_url: "", materials: [] },
        { id: "org3", short: "3. Delegación", title: "Lección 3 · Delegación Efectiva y Acuerdos", intro: "Delegar bien multiplica tu tiempo y desarrolla talento sin perder control de la calidad.", points: ["Define claramente: resultado esperado, criterio de calidad y fecha.", "Acuerda puntos de revisión antes de la entrega final.", "Evita microgestionar el 'cómo' si el objetivo está claro."], prompt: "Auto-aplicación: ¿Qué tarea delegarás esta semana y a quién?", placeholder: "Tarea, persona y fecha de revisión...", youtube_url: "", materials: [] },
        { id: "org4", short: "4. Feedback", title: "Lección 4 · Feedback y Reuniones 1 a 1 Productivas", intro: "El feedback frecuente previene crisis y eleva el compromiso del equipo.", points: ["Usa hechos observables e impacto concreto.", "Reconoce en público, corrige en privado.", "Cierra cada reunión con un acuerdo por escrito."], prompt: "Auto-aplicación: Escribe un reconocimiento pendiente para alguien de tu equipo.", placeholder: "Qué hizo y qué impacto tuvo...", youtube_url: "", materials: [] },
        { id: "org5", short: "5. Cambio", title: "Lección 5 · Gestión del Cambio y Clima Laboral", intro: "Acompaña a los equipos ante cambios de procesos, metas o estructura sin perder productividad.", points: ["Comunica el 'por qué' del cambio con transparencia.", "Valida la incertidumbre antes de exigir velocidad.", "Celebra pequeñas victorias tempranas."], prompt: "Auto-aplicación: ¿Qué cambio actual necesita mejor comunicación en tu área?", placeholder: "Mensaje clave a reforzar...", youtube_url: "", materials: [] }
      ]
    },
    pareja: {
      icon: "❤️",
      badge: "CURSO INTERACTIVO · VÍNCULOS SANOS",
      title: "Curso de Coaching de Pareja",
      menuLabel: "Curso Coaching de Pareja",
      matchHeads: ["pareja"],
      defaults: [
        { id: "par1", short: "1. Comunicación", title: "Lección 1 · Comunicación Afectiva sin Reproches", intro: "Aprende a expresar lo que sientes y necesitas sin activar la defensividad en tu pareja.", points: ["Habla desde el 'yo siento' en lugar de 'tú siempre'.", "Elige el momento adecuado para conversaciones importantes.", "Escucha para comprender, no para ganar la discusión."], prompt: "Auto-aplicación: Transforma un reclamo frecuente en una petición clara y amable.", placeholder: "De: '...'  →  A: '...'", youtube_url: "", materials: [] },
        { id: "par2", short: "2. Lenguajes", title: "Lección 2 · Lenguajes del Amor y Conexión", intro: "Cada persona da y recibe afecto de manera distinta; conocerlo evita malentendidos.", points: ["Palabras de afirmación, tiempo de calidad, actos de servicio, detalles o contacto físico.", "Pregunta cómo se siente más valorada tu pareja.", "Crea micro-gestos diarios intencionales."], prompt: "Auto-aplicación: ¿Cuál es tu lenguaje del amor principal y cuál el de tu pareja?", placeholder: "Escribe tu reflexión...", youtube_url: "", materials: [] },
        { id: "par3", short: "3. Conflictos", title: "Lección 3 · Manejo Constructivo de Conflictos", intro: "Las parejas sólidas no evitan los desacuerdos: aprenden a repararlos con respeto.", points: ["Pausa de 20 min si la conversación sube de tono.", "Enfócate en resolver el problema actual, no el historial pasado.", "Acuerden cómo cerrar y reparar después de discutir."], prompt: "Auto-aplicación: ¿Qué regla de respeto les ayudaría en la próxima discusión?", placeholder: "Ej: no interrumpir ni usar palabras hirientes...", youtube_url: "", materials: [] },
        { id: "par4", short: "4. Acuerdos", title: "Lección 4 · Acuerdos Claros y Proyecto Común", intro: "Las expectativas no habladas son la fuente más común de frustración en pareja.", points: ["Hablen abiertamente de finanzas, tiempo, familia y metas.", "Revisen sus acuerdos cada 3 meses.", "Respeten espacios individuales dentro del proyecto común."], prompt: "Auto-aplicación: ¿Qué expectativa necesitan conversar y convertir en acuerdo?", placeholder: "Tema y propuesta de acuerdo...", youtube_url: "", materials: [] },
        { id: "par5", short: "5. Gratitud", title: "Lección 5 · Intimidad, Confianza y Gratitud", intro: "La confianza se construye en lo pequeño: coherencia, cuidado y reconocimiento diario.", points: ["Agradece al menos 1 cosa concreta cada día.", "Protejan tiempo semanal sin pantallas ni pendientes.", "Cumple las pequeñas promesas."], prompt: "Auto-aplicación: Escribe 2 cosas que hoy agradeces de tu pareja o de ti en la relación.", placeholder: "Gratitud de hoy...", youtube_url: "", materials: [] }
      ]
    },
    constelaciones: {
      icon: "🌳",
      badge: "CURSO INTERACTIVO · ENFOQUE SISTÉMICO",
      title: "Curso de Constelaciones Familiares",
      menuLabel: "Curso Constelaciones Familiares",
      matchHeads: ["constelaciones"],
      defaults: [
        { id: "con1", short: "1. Sistemas", title: "Lección 1 · ¿Qué es una Mirada Sistémica?", intro: "Todos pertenecemos a sistemas familiares que influyen en nuestras creencias, lealtades y formas de vincularnos.", points: ["Observar sin juzgar ni culpar al pasado.", "Distinguir tu historia propia de las cargas ajenas.", "Asentir a la realidad tal como fue para poder avanzar."], prompt: "Auto-aplicación: ¿Qué patrón notas repetirse en tu familia o en tu propia vida?", placeholder: "Escribe tu observación...", youtube_url: "", materials: [] },
        { id: "con2", short: "2. Pertenencia", title: "Lección 2 · Ley de Pertenencia (Todos tienen lugar)", intro: "Cuando alguien es excluido u olvidado en el sistema, el vínculo suele buscar expresarse de otra forma.", points: ["Dar un lugar de respeto en el corazón a quienes vinieron antes.", "Honrar la historia sin repetir el sufrimiento.", "Incluir no significa justificar conductas dañinas."], prompt: "Auto-aplicación: ¿A qué persona o etapa de tu historia necesitas mirar con mayor paz?", placeholder: "Reflexión personal...", youtube_url: "", materials: [] },
        { id: "con3", short: "3. Orden", title: "Lección 3 · Ley de Jerarquía y Orden", intro: "Quienes llegaron antes tienen precedencia en el sistema; respetar tu lugar te libera de cargas que no te corresponden.", points: ["Los padres son los grandes; los hijos son los pequeños.", "No intentes 'salvar' o maternar a tus padres.", "Ocupar tu lugar de hijo te da fuerza para tu propia vida."], prompt: "Auto-aplicación: ¿En qué situación sientes que estás cargando una responsabilidad que no te toca?", placeholder: "Escribe qué deseas soltar...", youtube_url: "", materials: [] },
        { id: "con4", short: "4. Equilibrio", title: "Lección 4 · Equilibrio entre el Dar y el Tomar", intro: "Las relaciones entre iguales florecen cuando hay reciprocidad entre lo que se ofrece y lo que se recibe.", points: ["Con los padres se toma la vida; el equilibrio se pasa hacia adelante (hijos, proyectos, servicio).", "En pareja y amistades, dar de más genera deuda y resentimiento.", "Aprende a recibir con gratitud."], prompt: "Auto-aplicación: ¿En qué relación estás dando demasiado o te cuesta recibir?", placeholder: "Reflexión sobre el equilibrio...", youtube_url: "", materials: [] },
        { id: "con5", short: "5. Integración", title: "Lección 5 · Integración y Nuevos Pasos", intro: "Mirar tu sistema con gratitud te permite tomar tu propia fuerza y construir decisiones más libres.", points: ["Frase sanadora: 'Honro tu historia, y con tu permiso, elijo hacer mi propio camino'.", "Convierte la comprensión en límites saludables.", "Avanza paso a paso hacia tu presente."], prompt: "Auto-aplicación: ¿Qué acción concreta simboliza hoy tu nuevo paso personal?", placeholder: "Tu compromiso...", youtube_url: "", materials: [] }
      ]
    },
    jovenes: {
      icon: "🎓",
      badge: "CURSO INTERACTIVO · PROYECTO DE VIDA",
      title: "Curso de Coaching para Jóvenes",
      menuLabel: "Curso Coaching para Jóvenes",
      matchHeads: ["jóvenes", "jovenes"],
      defaults: [
        { id: "jov1", short: "1. Autoestima", title: "Lección 1 · Autoconocimiento y Autoestima Real", intro: "Conocer tus fortalezas, valores y áreas de mejora te da seguridad para no depender de la aprobación externa.", points: ["Tu valor no se mide por likes ni por compararte con otros.", "Reconoce 3 cosas que haces bien hoy.", "Equivocarte es parte de aprender, no un fracaso definitivo."], prompt: "Auto-aplicación: Escribe 3 fortalezas tuyas que te ayuden a lograr tus metas.", placeholder: "Mis 3 fortalezas...", youtube_url: "", materials: [] },
        { id: "jov2", short: "2. Hábitos", title: "Lección 2 · Hábitos de Enfoque y Estudio Inteligente", intro: "Pequeños hábitos diarios superan a la motivación de un solo día.", points: ["Usa bloques de 25 min sin celular (técnica Pomodoro).", "Empieza por una versión mínima de 5 min si te da pereza.", "Cuida tu sueño: dormir bien multiplica tu memoria."], prompt: "Auto-aplicación: ¿Cuál es la distracción #1 que vas a alejar al estudiar o trabajar?", placeholder: "Ej: dejar el celular en otra habitación...", youtube_url: "", materials: [] },
        { id: "jov3", short: "3. Emociones", title: "Lección 3 · Manejo de Ansiedad y Presión", intro: "Es normal sentir miedo o dudas cuando estás creciendo; aprender a calmarte te da ventaja.", points: ["Respira 4 seg, sostén 4 seg, exhala 6 seg cuando te sientas abrumado.", "Divide metas grandes en pasos pequeños para hoy.", "Habla con alguien de confianza en lugar de guardarte todo."], prompt: "Auto-aplicación: ¿Qué técnica probarás la próxima vez que sientas presión o estrés?", placeholder: "Mi estrategia de calma...", youtube_url: "", materials: [] },
        { id: "jov4", short: "4. Decisiones", title: "Lección 4 · Vocación y Toma de Decisiones", intro: "No necesitas tener toda tu vida resuelta hoy; necesitas elegir el siguiente paso con curiosidad.", points: ["Cruza: lo que te gusta + lo que sabes hacer + lo que el mundo necesita.", "Prueba proyectos cortos o mentorías antes de descartar caminos.", "Decidir también es aprender."], prompt: "Auto-aplicación: Escribe 2 carreras, oficios o proyectos que te gustaría explorar.", placeholder: "Opciones a investigar...", youtube_url: "", materials: [] },
        { id: "jov5", short: "5. Plan", title: "Lección 5 · Tu Plan de Acción en 30 Días", intro: "Una meta sin fecha es solo un deseo. Dale estructura simple a tu próximo mes.", points: ["Elige 1 meta principal para estos 30 días.", "Define 1 acción diaria de 20 minutos.", "Revisa tu avance cada domingo."], prompt: "Auto-aplicación: ¿Cuál será tu meta de los próximos 30 días?", placeholder: "Meta + acción diaria...", youtube_url: "", materials: [] }
      ]
    },
    pnl: {
      icon: "🧠",
      badge: "CURSO INTERACTIVO · REPROGRAMACIÓN MENTAL",
      title: "Curso de PNL · Programación Neurolingüística",
      menuLabel: "Curso PNL · Programación NL",
      matchHeads: ["pnl", "programación"],
      defaults: [
        { id: "pnl1", short: "1. Bases PNL", title: "Lección 1 · El Mapa No Es el Territorio", intro: "La PNL estudia cómo tu mente filtra la realidad a través de tus sentidos, tu lenguaje y tus creencias.", points: ["Dos personas pueden vivir el mismo hecho y sentir cosas opuestas.", "Tus filtros mentales se pueden actualizar.", "Si cambias la representación interna, cambia tu respuesta."], prompt: "Auto-aplicación: Piensa en una situación difícil. ¿Qué otra interpretación posible existe?", placeholder: "Nueva interpretación...", youtube_url: "", materials: [] },
        { id: "pnl2", short: "2. Representación", title: "Lección 2 · Sistemas Representacionales (VAK)", intro: "Procesamos el mundo principalmente de forma Visual, Auditiva o Kinestésica.", points: ["Visual: 'veo claro el plan', 'imagino'.", "Auditivo: 'me suena bien', 'me digo a mí mismo'.", "Kinestésico: 'siento confianza', 'me pesa'.", "Adaptarte al canal del otro mejora la conexión (rapport)."], prompt: "Auto-aplicación: ¿Cuál crees que es tu canal predominante (V, A o K) y cómo lo notas?", placeholder: "Mi canal principal...", youtube_url: "", materials: [] },
        { id: "pnl3", short: "3. Metamodelo", title: "Lección 3 · Metamodelo del Lenguaje y Reencuadre", intro: "Cuestiona generalizaciones ('siempre', 'nunca') y juicios para recuperar opciones reales.", points: ["Cuando pienses 'nunca me sale', pregunta: '¿de verdad nunca o solo algunas veces?'.", "Reencuadre de significado: busca el aprendizaje detrás del error.", "Cambia 'tengo que' por 'elijo'."], prompt: "Auto-aplicación: Escribe una frase con 'siempre/nunca/no puedo' y reescríbela con precisión.", placeholder: "Frase original → Frase nueva...", youtube_url: "", materials: [] },
        { id: "pnl4", short: "4. Anclajes", title: "Lección 4 · Anclajes de Estados de Recursos", intro: "Un anclaje es asociar un estímulo físico o mental a un estado de calma, seguridad o enfoque.", points: ["Recuerda un momento real donde sentiste total seguridad.", "Revívelo con detalles (imágenes, sonidos, postura).", "Asócialo a un gesto discreto en el punto máximo de intensidad."], prompt: "Auto-aplicación: ¿Qué estado emocional te gustaría anclar para tus momentos clave?", placeholder: "Ej: calma antes de presentar...", youtube_url: "", materials: [] },
        { id: "pnl5", short: "5. Línea Tiempo", title: "Lección 5 · Submodalidades y Meta Visualizada", intro: "Tu cerebro responde a la forma en que imaginas tus metas (tamaño, brillo, distancia, voz).", points: ["Haz más grande, nítida y cercana tu meta deseada.", "Haz más pequeña y distante una preocupación repetitiva.", "Visualiza tu próximo paso con fecha y sensación de logro."], prompt: "Auto-aplicación: Describe en 2 líneas la imagen mental de tu meta cumplida.", placeholder: "Mi meta visualizada...", youtube_url: "", materials: [] }
      ]
    }
  };

  const courseLessons = {};
  const loadedFromServer = {};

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

  function getLessons(key) {
    if (!courseLessons[key]) {
      courseLessons[key] = JSON.parse(JSON.stringify(COURSES[key].defaults));
    }
    return courseLessons[key];
  }

  function loadState(key) {
    try {
      const raw = localStorage.getItem("ev_mc_" + key + "_v1");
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

  function saveState(key, st) {
    try { localStorage.setItem("ev_mc_" + key + "_v1", JSON.stringify(st)); } catch (e) {}
  }

  async function fetchCourse(key) {
    if (loadedFromServer[key]) return;
    loadedFromServer[key] = true;
    try {
      const res = await fetch("/api/course/multi/" + key);
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.lessons) && data.lessons.length > 0) {
        courseLessons[key] = data.lessons;
        const box = document.getElementById("mc-box-" + key);
        if (box) renderCourseBox(key, box);
      }
    } catch (e) {}
  }

  function renderCourseBox(key, box) {
    const meta = COURSES[key];
    const lessons = getLessons(key);
    const st = loadState(key);
    if (st.active >= lessons.length) st.active = 0;
    const cur = lessons[st.active] || lessons[0];
    if (!cur) return;

    if (st.open && !st.viewed.includes(cur.id)) {
      st.viewed.push(cur.id);
      saveState(key, st);
    }

    const doneSet = new Set([...st.viewed, ...st.completed]);
    const validDoneCount = lessons.filter(l => doneSet.has(l.id)).length;
    const pct = lessons.length ? Math.round((validDoneCount / lessons.length) * 100) : 0;
    const isCompleted = st.completed.includes(cur.id);
    const embedUrl = getYouTubeEmbedUrl(cur.youtube_url);
    const mats = Array.isArray(cur.materials) ? cur.materials : [];
    const matsHtml = mats.length ? `
      <div class="mc-mats">
        ${mats.map(m => {
          const href = m.data_url || m.url || "#";
          const dl = m.data_url ? `download="${esc(m.file_name || m.name || "material")}"` : `target="_blank" rel="noopener"`;
          return `<a class="mc-mat-link" href="${esc(href)}" ${dl}>📎 ${esc(m.name || "Descargar material")}</a>`;
        }).join("")}
      </div>` : "";

    box.innerHTML = `
      <div class="mc-top">
        <div>
          <div class="mc-badge">${esc(meta.badge)}</div>
          <h3 class="mc-title">${meta.icon} ${esc(meta.title)}</h3>
        </div>
        <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
          ${isCoachView() ? `<button type="button" class="mc-btn-sec mc-edit-trigger" style="border-color:#1d6f8a; color:#1d6f8a;">✏️ Editar curso</button>` : ""}
          <span style="font-size:0.75rem; font-weight:800; color:#2e7d6f;">${validDoneCount}/${lessons.length} vistas (${pct}%)</span>
          <button type="button" class="mc-btn-sec mc-toggle-open">${st.open ? "Ocultar curso ▲" : "Abrir curso ▼"}</button>
        </div>
      </div>
      <div class="mc-prog-track"><div class="mc-prog-fill" style="width:${pct}%;"></div></div>
      <div style="display:${st.open ? "block" : "none"};">
        <div class="mc-tabs">
          ${lessons.map((l, i) => {
            const seen = doneSet.has(l.id);
            return `<button type="button" class="mc-tab ${i === st.active ? "active" : ""} ${seen ? "viewed" : ""}" data-mc-idx="${i}">
              ${seen ? `<span class="mc-chk" title="Ya visto">✓</span>` : ""}<span>${esc(l.short)}</span>
            </button>`;
          }).join("")}
        </div>
        <div class="mc-lesson">
          <h4>${esc(cur.title)}</h4>
          ${cur.intro ? `<p style="margin:0;">${esc(cur.intro)}</p>` : ""}
          ${Array.isArray(cur.points) && cur.points.length ? `<ul class="mc-points">${cur.points.map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
          ${embedUrl ? `<div class="mc-video-wrap"><iframe src="${esc(embedUrl)}" allowfullscreen loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe></div>` : ""}
          ${matsHtml}
          ${cur.prompt ? `
            <div class="mc-reflect">
              <label>${esc(cur.prompt)}</label>
              <textarea class="mc-note" placeholder="${esc(cur.placeholder || "")}">${esc(st.notes[cur.id] || "")}</textarea>
            </div>` : ""}
          <div class="mc-actions">
            <button type="button" class="mc-btn-sec mc-prev" ${st.active === 0 ? "disabled" : ""}>← Anterior</button>
            <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
              <button type="button" class="mc-btn-primary mc-mark-done">
                ${isCompleted ? "✅ Lección completada" : "Marcar lección completada"}
              </button>
              <button type="button" class="mc-btn-sec mc-next" ${st.active >= lessons.length - 1 ? "disabled" : ""}>Siguiente →</button>
            </div>
          </div>
        </div>
      </div>
    `;

    const edBtn = box.querySelector(".mc-edit-trigger");
    if (edBtn) edBtn.addEventListener("click", () => openAdminModal(key));

    box.querySelector(".mc-toggle-open").addEventListener("click", () => {
      const s = loadState(key);
      s.open = !s.open;
      saveState(key, s);
      renderCourseBox(key, box);
    });

    box.querySelectorAll("[data-mc-idx]").forEach(btn => {
      btn.addEventListener("click", () => {
        const s = loadState(key);
        const nextIdx = Number(btn.dataset.mcIdx);
        s.active = nextIdx;
        const lessonObj = lessons[nextIdx];
        if (lessonObj && !s.viewed.includes(lessonObj.id)) s.viewed.push(lessonObj.id);
        saveState(key, s);
        renderCourseBox(key, box);
      });
    });

    const noteEl = box.querySelector(".mc-note");
    if (noteEl) {
      noteEl.addEventListener("input", () => {
        const s = loadState(key);
        s.notes[cur.id] = noteEl.value;
        saveState(key, s);
      });
    }

    box.querySelector(".mc-mark-done").addEventListener("click", () => {
      const s = loadState(key);
      if (!s.viewed.includes(cur.id)) s.viewed.push(cur.id);
      if (!s.completed.includes(cur.id)) {
        s.completed.push(cur.id);
        if (s.active < lessons.length - 1) s.active += 1;
      } else {
        s.completed = s.completed.filter(x => x !== cur.id);
      }
      saveState(key, s);
      renderCourseBox(key, box);
    });

    box.querySelector(".mc-prev").addEventListener("click", () => {
      const s = loadState(key);
      if (s.active > 0) s.active -= 1;
      saveState(key, s);
      renderCourseBox(key, box);
    });

    box.querySelector(".mc-next").addEventListener("click", () => {
      const s = loadState(key);
      if (s.active < lessons.length - 1) s.active += 1;
      saveState(key, s);
      renderCourseBox(key, box);
    });
  }

  function findProgramHeaderCard(key) {
    const termsMap = {
      org: ["coaching organizacional y liderazgo", "consultoría ejecutiva y sistémica"],
      pareja: ["coaching de pareja y vínculos conscientes", "programa relacional y sistémico"],
      constelaciones: ["constelaciones familiares y mapa somático", "enfoque sistémico y biodescodificación"],
      jovenes: ["coaching para jóvenes", "coaching juvenil"],
      pnl: ["programación neurolingüística", "practitioner guiado"]
    };
    const terms = termsMap[key] || [];
    const nodes = Array.from(document.querySelectorAll("main section h1, main section h2, main section h3, main section div, main section span"));
    for (const el of nodes) {
      if (el.closest(".mc-course-box") || el.closest("#dp-self-course-box") || el.closest("#ss-self-course-box")) continue;
      if (el.children.length > 5) continue;
      const txt = (el.textContent || "").trim().toLowerCase();
      if (!txt || txt.length > 140) continue;
      if (terms.some(t => txt.includes(t))) {
        const card = el.closest("div.rounded-2xl, div.rounded-xl, div.rounded-3xl, div[class*='border']");
        if (card && card.parentElement && card.closest("section")) {
          return card;
        }
      }
    }
    return null;
  }

  function injectAllCourses() {
    Object.keys(COURSES).forEach(key => {
      const theoryBox = document.getElementById("luna-theory-" + key);
      const headerCard = findProgramHeaderCard(key);
      if (!theoryBox && !headerCard) return;

      let box = document.getElementById("mc-box-" + key);
      if (!box) {
        box = document.createElement("div");
        box.id = "mc-box-" + key;
        box.className = "mc-course-box";
        renderCourseBox(key, box);
        fetchCourse(key);
      }

      if (theoryBox && theoryBox.parentElement) {
        if (theoryBox.nextElementSibling !== box) {
          theoryBox.insertAdjacentElement("afterend", box);
        }
      } else if (headerCard && headerCard.parentElement) {
        if (box.nextElementSibling !== headerCard) {
          headerCard.parentElement.insertBefore(box, headerCard);
        }
      }
    });
  }

  // === EDITOR ADMIN UNIFICADO ===
  let activeEditKey = null;
  let draftLessons = [];

  async function openAdminModal(key) {
    activeEditKey = key;
    let bg = document.getElementById("mc-admin-bg");
    if (!bg) {
      bg = document.createElement("div");
      bg.id = "mc-admin-bg";
      bg.innerHTML = `<div class="mca-modal" id="mca-box"></div>`;
      document.body.appendChild(bg);
      bg.addEventListener("click", (e) => { if (e.target === bg) bg.classList.remove("open"); });
    }
    bg.classList.add("open");
    await fetchCourse(key);
    draftLessons = JSON.parse(JSON.stringify(getLessons(key)));
    renderAdminModal();
  }

  function renderAdminModal() {
    const key = activeEditKey;
    const meta = COURSES[key];
    const bg = document.getElementById("mc-admin-bg");
    const box = document.getElementById("mca-box");
    if (!box || !meta) return;

    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e1eae7; padding-bottom:0.75rem; margin-bottom:0.85rem;">
        <div>
          <h3 style="margin:0; font-size:1.15rem; font-weight:900;">${meta.icon} Editor · ${esc(meta.title)}</h3>
          <div style="font-size:0.74rem; color:#5b7477;">Agrega o edita pestañas, videos de YouTube, guías/PDF y preguntas de auto-aplicación.</div>
        </div>
        <button type="button" id="mca-close" class="mc-btn-sec">✕ Cerrar</button>
      </div>
      <div>
        ${draftLessons.map((l, i) => `
          <div class="mca-item">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
              <strong style="font-size:0.84rem; color:#1d6f8a;">Pestaña #${i + 1}: ${esc(l.short)}</strong>
              <div style="display:flex; gap:0.35rem;">
                <button type="button" class="mc-btn-sec mca-up" data-i="${i}" ${i === 0 ? "disabled" : ""}>↑</button>
                <button type="button" class="mc-btn-sec mca-down" data-i="${i}" ${i === draftLessons.length - 1 ? "disabled" : ""}>↓</button>
                <button type="button" class="mc-btn-sec mca-del" data-i="${i}" style="color:#c44550; border-color:#eabec2;">🗑 Eliminar</button>
              </div>
            </div>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:0.5rem;">
              <div><label class="mca-lbl">Nombre corto de la pestaña</label><input class="mca-inp" data-f="short" data-i="${i}" value="${esc(l.short)}"></div>
              <div><label class="mca-lbl">Título de la lección</label><input class="mca-inp" data-f="title" data-i="${i}" value="${esc(l.title)}"></div>
            </div>
            <div><label class="mca-lbl">Introducción / explicación</label><textarea class="mca-ta" rows="2" data-f="intro" data-i="${i}">${esc(l.intro)}</textarea></div>
            <div><label class="mca-lbl">Puntos clave (uno por línea)</label><textarea class="mca-ta" rows="3" data-f="points" data-i="${i}">${esc((l.points || []).join(NL))}</textarea></div>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:0.5rem;">
              <div><label class="mca-lbl">Video de YouTube (opcional)</label><input class="mca-inp" data-f="youtube_url" data-i="${i}" value="${esc(l.youtube_url || "")}" placeholder="https://www.youtube.com/watch?v=..."></div>
              <div><label class="mca-lbl">Pregunta de auto-aplicación</label><input class="mca-inp" data-f="prompt" data-i="${i}" value="${esc(l.prompt || "")}"></div>
            </div>
            <div style="background:#ffffff; border:1px dashed #b8dbd2; border-radius:0.7rem; padding:0.6rem 0.75rem;">
              <label class="mca-lbl">Guías y materiales de apoyo</label>
              <div style="display:flex; flex-direction:column; gap:0.35rem; margin-bottom:0.45rem;">
                ${(l.materials || []).map((m, mi) => `
                  <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.76rem; background:#f2f8f6; padding:0.3rem 0.55rem; border-radius:0.5rem;">
                    <span>📎 <strong>${esc(m.name)}</strong> ${m.data_url ? "(archivo subido)" : `(${esc(m.url)})`}</span>
                    <button type="button" class="mca-del-mat" data-i="${i}" data-mi="${mi}" style="border:none; background:transparent; color:#c44550; font-weight:800; cursor:pointer;">✕</button>
                  </div>`).join("") || `<span style="font-size:0.72rem; color:#627a7d;">Sin materiales aún.</span>`}
              </div>
              <div style="display:flex; flex-wrap:wrap; gap:0.4rem; align-items:center;">
                <input class="mca-inp" id="mca-mname-${i}" placeholder="Nombre (ej. Guía PDF)" style="flex:1; min-width:140px;">
                <input class="mca-inp" id="mca-murl-${i}" placeholder="Enlace URL (Drive, PDF...)" style="flex:1.5; min-width:180px;">
                <button type="button" class="mc-btn-sec mca-add-link" data-i="${i}">+ Agregar enlace</button>
                <label class="mc-btn-sec" style="cursor:pointer;">
                  📤 Subir archivo
                  <input type="file" class="mca-upload-file" data-i="${i}" accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg" style="display:none;">
                </label>
              </div>
            </div>
          </div>
        `).join("")}
      </div>
      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.6rem; padding-top:0.75rem; border-top:1px solid #e1eae7;">
        <button type="button" id="mca-add-lesson" class="mc-btn-sec">+ Agregar nueva pestaña / lección</button>
        <button type="button" id="mca-save" class="mc-btn-primary">💾 Guardar cambios del curso</button>
      </div>
    `;

    box.querySelector("#mca-close").addEventListener("click", () => bg.classList.remove("open"));
    box.querySelectorAll("[data-f]").forEach(el => {
      el.addEventListener("input", () => {
        const i = Number(el.dataset.i);
        const f = el.dataset.f;
        if (f === "points") draftLessons[i].points = el.value.split(NL).map(x => x.trim()).filter(Boolean);
        else draftLessons[i][f] = el.value;
      });
    });
    box.querySelectorAll(".mca-up").forEach(btn => btn.addEventListener("click", () => {
      const i = Number(btn.dataset.i);
      if (i > 0) { [draftLessons[i - 1], draftLessons[i]] = [draftLessons[i], draftLessons[i - 1]]; renderAdminModal(); }
    }));
    box.querySelectorAll(".mca-down").forEach(btn => btn.addEventListener("click", () => {
      const i = Number(btn.dataset.i);
      if (i < draftLessons.length - 1) { [draftLessons[i], draftLessons[i + 1]] = [draftLessons[i + 1], draftLessons[i]]; renderAdminModal(); }
    }));
    box.querySelectorAll(".mca-del").forEach(btn => btn.addEventListener("click", () => {
      const i = Number(btn.dataset.i);
      if (draftLessons.length <= 1) return alert("El curso debe tener al menos 1 lección.");
      if (!confirm("¿Eliminar esta lección?")) return;
      draftLessons.splice(i, 1);
      renderAdminModal();
    }));
    box.querySelectorAll(".mca-add-link").forEach(btn => btn.addEventListener("click", () => {
      const i = Number(btn.dataset.i);
      const name = (box.querySelector("#mca-mname-" + i).value || "").trim() || "Material de apoyo";
      const url = (box.querySelector("#mca-murl-" + i).value || "").trim();
      if (!url) return alert("Pega el enlace URL del material.");
      if (!Array.isArray(draftLessons[i].materials)) draftLessons[i].materials = [];
      draftLessons[i].materials.push({ name, url, data_url: "", file_name: "" });
      renderAdminModal();
    }));
    box.querySelectorAll(".mca-upload-file").forEach(inp => inp.addEventListener("change", () => {
      const i = Number(inp.dataset.i);
      const file = inp.files && inp.files[0];
      if (!file) return;
      if (file.size > 3 * 1024 * 1024) {
        alert("El archivo supera 3 MB. Para archivos más pesados, súbelo a Google Drive y usa 'Agregar enlace'.");
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        const customName = (box.querySelector("#mca-mname-" + i).value || "").trim() || file.name;
        if (!Array.isArray(draftLessons[i].materials)) draftLessons[i].materials = [];
        draftLessons[i].materials.push({ name: customName, url: "", data_url: ev.target.result, file_name: file.name });
        renderAdminModal();
      };
      reader.readAsDataURL(file);
    }));
    box.querySelectorAll(".mca-del-mat").forEach(btn => btn.addEventListener("click", () => {
      draftLessons[Number(btn.dataset.i)].materials.splice(Number(btn.dataset.mi), 1);
      renderAdminModal();
    }));
    box.querySelector("#mca-add-lesson").addEventListener("click", () => {
      const n = draftLessons.length + 1;
      draftLessons.push({
        id: key + "_" + Date.now(),
        short: `${n}. Nueva lección`,
        title: `Lección ${n} · Título de la lección`,
        intro: "",
        points: [],
        prompt: "Auto-aplicación: ¿Qué aprendizaje te llevas hoy?",
        placeholder: "Escribe tu reflexión...",
        youtube_url: "",
        materials: []
      });
      renderAdminModal();
    });
    box.querySelector("#mca-save").addEventListener("click", async () => {
      const saveBtn = box.querySelector("#mca-save");
      saveBtn.disabled = true;
      saveBtn.textContent = "Guardando...";
      try {
        const res = await fetch("/api/coach/course/multi/" + key + "/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lessons: draftLessons })
        });
        const data = await res.json();
        if (!res.ok) {
          alert(data.error || "No se pudo guardar el curso.");
          return;
        }
        courseLessons[key] = data.lessons;
        const cbox = document.getElementById("mc-box-" + key);
        if (cbox) renderCourseBox(key, cbox);
        alert("✅ " + meta.title + " actualizado correctamente.");
      } catch (e) {
        alert("Error de conexión al guardar.");
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = "💾 Guardar cambios del curso";
      }
    });
  }

  function injectAdminSidebarButtons() {
    if (!isCoachView()) return;
    const section = document.getElementById("nav-section-desarrollo-cursos");
    if (!section) return;

    Object.keys(COURSES).forEach(key => {
      const btnId = "nav-admin-mc-" + key;
      if (document.getElementById(btnId)) return;
      const meta = COURSES[key];
      const btn = document.createElement("button");
      btn.id = btnId;
      btn.type = "button";
      btn.style.cssText = "width:100%; display:flex; align-items:center; gap:0.5rem; padding:0.48rem 0.75rem; border-radius:0.65rem; font-size:0.76rem; font-weight:700; color:#e6f4f1; background:rgba(29,111,138,0.22); border:1px solid rgba(114,195,218,0.3); margin-top:0.32rem; cursor:pointer; text-align:left;";
      btn.innerHTML = `<span>${meta.icon}</span><span>${esc(meta.menuLabel)}</span>`;
      btn.addEventListener("mouseenter", () => { btn.style.background = "rgba(29,111,138,0.48)"; });
      btn.addEventListener("mouseleave", () => { btn.style.background = "rgba(29,111,138,0.22)"; });
      btn.addEventListener("click", () => openAdminModal(key));
      section.appendChild(btn);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => {
      injectAdminSidebarButtons();
      injectAllCourses();
    }, 750);
    setTimeout(() => {
      injectAdminSidebarButtons();
      injectAllCourses();
    }, 1600);
    document.addEventListener("click", () => setTimeout(injectAllCourses, 240));
  });
})();
