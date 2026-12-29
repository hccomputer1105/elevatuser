(function () {
  // Guías claras para cada opción del menú (fáciles de editar si agregas módulos nuevos)
  const GUIDES = [
    {
      key: "habilidades_blandas",
      match: ["habilidades blandas", "eisenhower", "cnv", "ruler", "star"],
      title: "Desarrollo de Habilidades Blandas",
      intro: "Entrena tus competencias clave con herramientas actuales de comunicación, productividad e inteligencia emocional.",
      steps: [
        "Empieza en la pestaña 1 evaluando tus 8 habilidades del 1 al 10 para ver tu gráfica radar.",
        "Usa CNV y SBI para redactar conversaciones claras y feedback constructivo.",
        "Prioriza tus pendientes en la Matriz de Eisenhower y registra tu avance en RULER, Harvard y STAR."
      ]
    },
        {
      key: "actividades",
      match: ["actividades y cita", "solicitar sesión", "acompañamiento diario"],
      title: "Actividades y Cita 1 a 1",
      intro: "Aquí gestionas tus sesiones con el Coach y tus actividades diarias de seguimiento.",
      steps: [
        "Para agendar una cita, primero elige un horario libre en Google Calendar y luego regresa a colocar esa misma fecha, hora y motivo.",
        "Puedes ver el estado de tus solicitudes (Pendiente, Agendada o Ya atendida) y consultar por WhatsApp si tienes dudas.",
        "Marca tus actividades diarias y registra tu check-in de ánimo, gratitud y victorias."
      ]
    },
    {
      key: "habitos",
      match: ["auditoría de hábitos", "auditoria de habitos"],
      title: "Auditoría de Hábitos",
      intro: "Identifica qué hábitos te están impulsando y cuáles te frenan en tu día a día.",
      steps: [
        "Revisa cada hábito y márcalo según tu nivel real de constancia.",
        "Enfócate en mejorar 1 o 2 hábitos clave por semana en lugar de todos a la vez.",
        "Guarda tus cambios para que queden reflejados en tu progreso."
      ]
    },
    {
      key: "autocoaching",
      match: ["auto-coaching", "autocoaching"],
      title: "Auto-Coaching",
      intro: "Tu espacio de reflexión guiada para ganar claridad antes o después de cada sesión.",
      steps: [
        "Responde las preguntas con total honestidad, sin juzgarte.",
        "Escribe una acción concreta que puedas cumplir en los próximos días.",
        "Guarda tus respuestas para revisarlas en tu próxima sesión con el Coach."
      ]
    },
    {
      key: "bitacora",
      match: ["bitácora y análisis", "bitacora y analisis", "bitácora"],
      title: "Bitácora y Análisis",
      intro: "Aquí queda tu historial emocional y tus aprendizajes diarios para detectar patrones.",
      steps: [
        "Registra cómo te sientes, tu nivel de energía y un agradecimiento del día.",
        "Revisa entradas anteriores para notar qué días te sentiste con mayor impulso.",
        "Úsalo como insumo antes de conversar con tu Coach."
      ]
    },
    {
      key: "evolucion",
      match: ["mi evolución", "mi evolucion"],
      title: "Mi Evolución",
      intro: "Visualiza cómo han cambiado tus resultados desde que comenzaste el programa.",
      steps: [
        "Compara tu avance inicial con tu puntuación actual.",
        "Celebra las áreas que ya subieron y elige una prioridad para el siguiente ciclo."
      ]
    },
    {
      key: "libros",
      match: ["libros y material", "biblioteca"],
      title: "Libros y Material",
      intro: "Aquí encuentras las guías, lecturas y audios habilitados para tu proceso.",
      steps: [
        "Haz clic en cada recurso disponible para abrirlo o descargarlo.",
        "Toma nota de 1 idea práctica por lectura para aplicarla esta misma semana."
      ]
    },
    {
      key: "rueda",
      match: ["rueda de la vida"],
      title: "Rueda de la Vida",
      intro: "Evalúa qué tan satisfecho te sientes hoy en las distintas áreas de tu vida.",
      steps: [
        "Ajusta el puntaje de cada área del 1 al 10 según tu realidad actual.",
        "Guarda tu evaluación para que quede registrada en tu gráfico.",
        "Observa qué área tiene el puntaje más bajo: será tu mejor punto de mejora."
      ]
    },
    {
      key: "mapa",
      match: ["mapa de vida"],
      title: "Mapa de Vida",
      intro: "Define tu visión y tus metas principales para los próximos meses.",
      steps: [
        "Completa cada sección con metas claras y medibles.",
        "Evita frases generales; escribe qué lograrás y para cuándo.",
        "Guarda tu mapa para revisarlo periódicamente."
      ]
    },
    {
      key: "ikigai",
      match: ["brújula ikigai", "brujula ikigai", "ikigai"],
      title: "Brújula Ikigai",
      intro: "Conecta lo que amas, en lo que eres bueno, lo que el mundo necesita y lo que genera valor.",
      steps: [
        "Llena los 4 cuadrantes con ideas cortas y específicas.",
        "Busca los puntos en común entre ellos para descubrir tu propósito."
      ]
    },
    {
      key: "abcd",
      match: ["plan abcd"],
      title: "Plan ABCD",
      intro: "Transforma una creencia o pensamiento limitante en una acción productiva.",
      steps: [
        "Anota la situación (A), lo que pensaste (B) y la consecuencia emocional (C).",
        "En el paso D, cuestiona ese pensamiento y escribe una interpretación más realista."
      ]
    },
    {
      key: "circulo",
      match: ["círculo de la excelencia", "circulo de la excelencia"],
      title: "Círculo de la Excelencia",
      intro: "Ejercicio guiado de PNL para anclar un estado emocional de confianza y seguridad.",
      steps: [
        "Sigue los pasos en orden y recuerda un momento real de máxima seguridad.",
        "Imagina entrar al círculo y repite la práctica antes de situaciones importantes."
      ]
    },
    {
      key: "niveles",
      match: ["niveles lógicos", "niveles logicos"],
      title: "Niveles Lógicos",
      intro: "Alinea tu entorno, conductas, capacidades, creencias e identidad con tu objetivo.",
      steps: [
        "Avanza nivel por nivel respondiendo de forma breve y clara.",
        "Detecta en qué nivel se encuentra el bloqueo principal y guárdalo."
      ]
    },
    {
      key: "focalizacion",
      match: ["focalización", "focalizacion"],
      title: "Focalización (7 Días)",
      intro: "Reto de 7 días para entrenar tu atención en una sola meta prioritaria.",
      steps: [
        "Define tu foco principal para los próximos 7 días.",
        "Marca cada día completado y anota tu aprendizaje breve."
      ]
    },
    {
      key: "espejo",
      match: ["ejercicio del espejo", "espejo"],
      title: "Ejercicio del Espejo",
      intro: "Práctica de autoconocimiento y autoaceptación frente al espejo.",
      steps: [
        "Lee las afirmaciones y realízalas en un momento tranquilo sin interrupciones.",
        "Anota al finalizar cómo te sentiste y qué emoción apareció."
      ]
    },
    {
      key: "programas",
      match: ["desarrollo personal", "coaching organizacional", "coaching de pareja", "constelaciones", "coaching para jóvenes", "pnl"],
      title: "Programas y Ejercicios con Luna",
      intro: "En cada programa verás tu avance, tus retos y el acompañamiento interactivo de Luna.",
      steps: [
        "Pulsa 'Ir a ejercicios' en la tarjeta de Luna para completar los retos del programa.",
        "Usa 'Consejo de Luna' si necesitas inspiración rápida.",
        "Al terminar cada ejercicio, tu porcentaje de avance se actualiza automáticamente."
      ]
    }
  ];

  const DEFAULT_GUIDE = {
    key: "general",
    title: "Guía rápida de ElevaTuVida",
    intro: "¡Hola! Soy tu avatar guía. Estoy aquí para ayudarte en cada sección sin que tengas que esperar respuesta del admin.",
    steps: [
      "Usa el menú de la izquierda para navegar entre tus herramientas, diagnósticos y programas.",
      "Cada vez que entres por primera vez a una sección te explicaré brevemente qué hacer.",
      "Cuando no recuerdes cómo funciona algo, toca este bombillo 💡 en cualquier momento."
    ]
  };

  let currentGuideKey = "general";

  function detectGuide(rawText) {
    const txt = (rawText || "").toLowerCase();
    for (const g of GUIDES) {
      if (g.match.some(m => txt.includes(m))) return g;
    }
    return DEFAULT_GUIDE;
  }

  function detectActiveGuide() {
    // 1. Intentar detectar por el botón activo en el menú lateral
    const activeAside = document.querySelector("aside button[class*='amber'], aside button[class*='orange'], aside button[class*='bg-[#e'], aside button[class*='bg-amber']");
    if (activeAside) {
      const g = detectGuide(activeAside.textContent);
      if (g.key !== "general") return g;
    }
    // 2. Respaldo: detectar por el encabezado visible en <main>
    const mainHead = document.querySelector("main h1, main h2, main h3");
    if (mainHead) {
      const g = detectGuide(mainHead.textContent);
      if (g.key !== "general") return g;
    }
    return GUIDES.find(g => g.key === currentGuideKey) || DEFAULT_GUIDE;
  }

  function ensureModal() {
    if (document.getElementById("ev-guide-bg")) return;
    const bg = document.createElement("div");
    bg.id = "ev-guide-bg";
    bg.className = "ev-guide-bg";
    bg.innerHTML = `<div class="ev-guide-card" id="ev-guide-card"></div>`;
    document.body.appendChild(bg);

    bg.addEventListener("click", (e) => {
      if (e.target === bg) bg.classList.remove("open");
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") bg.classList.remove("open");
    });
  }

  function markSeen(key) {
    try { localStorage.setItem("ev_guide_seen_" + key, "1"); } catch (e) {}
  }
  function wasSeen(key) {
    try { return localStorage.getItem("ev_guide_seen_" + key) === "1"; } catch (e) { return false; }
  }

  function openGuide(guide, isAuto) {
    ensureModal();
    const bg = document.getElementById("ev-guide-bg");
    const card = document.getElementById("ev-guide-card");
    const stepsHtml = guide.steps
      .map((s, i) => `
        <li style="display:flex; gap:0.55rem; align-items:flex-start; font-size:0.84rem; color:#2b4447; line-height:1.45;">
          <span style="flex-shrink:0; width:20px; height:20px; border-radius:999px; background:#e4f3ef; color:#1f6b5d; font-weight:800; font-size:0.72rem; display:inline-flex; align-items:center; justify-content:center; margin-top:1px;">${i + 1}</span>
          <span>${s}</span>
        </li>`)
      .join("");

    card.innerHTML = `
      <div style="display:flex; align-items:center; gap:0.85rem; margin-bottom:0.85rem;">
        <div class="ev-guide-avatar" aria-hidden="true">🤖</div>
        <div style="flex:1;">
          <div style="font-size:0.66rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#2e7d6f;">
            ${isAuto ? "Primera vez aquí · Guía rápida" : "Ayuda rápida · 💡 Bombillo"}
          </div>
          <h3 style="margin:0.1rem 0 0; font-size:1.12rem; font-weight:900; color:#13282c;">${guide.title}</h3>
        </div>
        <button type="button" id="ev-guide-x" style="background:#f1f5f4; border:1px solid #d5dfdc; border-radius:0.55rem; padding:0.28rem 0.6rem; font-weight:800; cursor:pointer; color:#1b3135;">✕</button>
      </div>
      <p style="margin:0 0 0.8rem; font-size:0.87rem; color:#3c575a; line-height:1.48;">${guide.intro}</p>
      <ul style="list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:0.55rem;">
        ${stepsHtml}
      </ul>
      <div style="display:flex; align-items:center; justify-content:space-between; gap:0.6rem; margin-top:1.1rem; padding-top:0.8rem; border-top:1px solid #e4ece9;">
        <span style="font-size:0.71rem; color:#627a7d;">Puedes volver a ver esto tocando el <strong>💡</strong> abajo a la derecha.</span>
        <button type="button" id="ev-guide-ok" style="flex-shrink:0; background:#2e7d6f; color:#ffffff; border:none; border-radius:0.65rem; padding:0.46rem 1rem; font-size:0.8rem; font-weight:800; cursor:pointer;">¡Entendido!</button>
      </div>
    `;

    const close = () => {
      markSeen(guide.key);
      bg.classList.remove("open");
    };
    card.querySelector("#ev-guide-x").addEventListener("click", close);
    card.querySelector("#ev-guide-ok").addEventListener("click", close);
    bg.classList.add("open");
  }

  function injectBulbButton() {
    if (document.getElementById("ev-bulb-btn")) return;
    const btn = document.createElement("button");
    btn.id = "ev-bulb-btn";
    btn.type = "button";
    btn.setAttribute("aria-label", "Abrir ayuda de esta sección");
    btn.textContent = "💡";

    const tip = document.createElement("div");
    tip.id = "ev-bulb-tip";
    tip.textContent = "¿Qué debo hacer aquí? Haz clic";

    btn.addEventListener("click", () => {
      const g = detectActiveGuide();
      currentGuideKey = g.key;
      openGuide(g, false);
    });

    document.body.appendChild(btn);
    document.body.appendChild(tip);
  }

  function handleSectionEntry(text) {
    const g = detectGuide(text);
    currentGuideKey = g.key;
    if (g.key !== "general" && !wasSeen(g.key)) {
      setTimeout(() => openGuide(g, true), 380);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    injectBulbButton();

    // Revisar la primera sección al cargar la página
    setTimeout(() => {
      const initial = detectActiveGuide();
      currentGuideKey = initial.key;
      if (initial.key !== "general" && !wasSeen(initial.key)) {
        openGuide(initial, true);
      }
    }, 900);

    // Detectar cambios al hacer clic en cualquier opción del menú lateral
    document.addEventListener("click", (e) => {
      const asideBtn = e.target.closest("aside button");
      if (!asideBtn) return;
      const label = (asideBtn.textContent || "").trim();
      if (!label) return;
      handleSectionEntry(label);
    });
  });
})();
