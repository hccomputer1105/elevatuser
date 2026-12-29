(function () {
  const PROG_GUIDES = {
    dp: {
      what: "Un proceso de autoconocimiento para identificar creencias limitantes, fortalecer tu gestión emocional y alinear tus hábitos con tus metas.",
      how: "1) Ajusta tus barras de evaluación inicial. 2) Completa los 5 retos prácticos abajo. 3) Cuando los termines, Luna te asignará nuevos ejercicios diarios.",
      daily: [
        "Escribe 3 creencias que te frenaron ayer y reemplázalas por una acción concreta.",
        "Dedica 15 minutos sin celular a caminar, respirar y definir tu prioridad #1 del día.",
        "Envía hoy un mensaje sincero de gratitud o reconocimiento a alguien importante."
      ]
    },
    org: {
      what: "Entrenamiento práctico de liderazgo, comunicación clara, delegación y enfoque en resultados para equipos y empresas.",
      how: "1) Revisa tus indicadores del área. 2) Ejecuta los 5 retos clave. 3) Avanza con los retos diarios que Luna desbloquea al completar el ciclo.",
      daily: [
        "Cierra una conversación laboral confirmando por escrito: quién hace qué y para cuándo.",
        "Delega una tarea operativa explicando solo el resultado esperado.",
        "Reconoce públicamente un comportamiento específico positivo de alguien de tu equipo."
      ]
    },
    pareja: {
      what: "Espacio guiado para mejorar la comunicación afectiva, construir acuerdos ganar-ganar y fortalecer la confianza.",
      how: "1) Evalúa cómo se sienten hoy. 2) Practiquen los 5 ejercicios propuestos. 3) Al finalizar, Luna añadirá micro-prácticas diarias de conexión.",
      daily: [
        "Compartan 2 cosas que agradecen el uno del otro sin interrumpirse.",
        "Agenden 20 minutos sin pantallas para conversar de cómo se sienten esta semana.",
        "Transformen una queja recurrente en una petición amable y específica."
      ]
    },
    constelaciones: {
      what: "Trabajo reflexivo para reconocer tu lugar en el sistema familiar, soltar cargas ajenas y equilibrar el dar y tomar.",
      how: "1) Lee cada consigna con calma. 2) Completa los 5 ejercicios. 3) Continúa con las reflexiones diarias de Luna.",
      daily: [
        "Anota una preocupación que no te corresponde resolver y devuelve mentalmente su responsabilidad.",
        "Respira profundo 5 veces agradeciendo un aprendizaje de tu historia familiar."
      ]
    },
    jovenes: {
      what: "Acompañamiento para jóvenes enfocado en autoestima, hábitos de estudio, toma de decisiones y proyecto de vida.",
      how: "1) Define tu meta de esta semana. 2) Cumple los 5 retos. 3) Mantén la racha con los retos diarios de Luna.",
      daily: [
        "Bloquea 25 minutos para tu tarea más importante sin redes sociales.",
        "Escribe 1 logro pequeño de hoy y 1 paso concreto para mañana."
      ]
    },
    pnl: {
      what: "Herramientas prácticas de Programación Neurolingüística para reprogramar hábitos, lenguaje interno y estados emocionales.",
      how: "1) Identifica el estado que deseas transformar. 2) Realiza los 5 ejercicios. 3) Practica el refuerzo diario de Luna.",
      daily: [
        "Cambia 3 frases de 'no puedo' o 'tengo que' por 'elijo' o 'voy a probar'.",
        "Ancla un estado de calma recordando un momento de seguridad durante 2 minutos."
      ]
    }
  };

  function getDayKey() {
    return new Date().toISOString().slice(0, 10);
  }
  function loadDailyDone(progId) {
    try {
      return JSON.parse(localStorage.getItem("luna_daily_" + progId + "_" + getDayKey()) || "[]");
    } catch (e) { return []; }
  }
  function saveDailyDone(progId, arr) {
    try {
      localStorage.setItem("luna_daily_" + progId + "_" + getDayKey(), JSON.stringify(arr));
    } catch (e) {}
  }

  function enhanceLunaPanels() {
    Object.keys(PROG_GUIDES).forEach(progId => {
      const hub = document.getElementById("luna-hub-" + progId);
      const exPanel = document.getElementById("luna-ex-" + progId);
      if (!hub) return;

      const info = PROG_GUIDES[progId];
      // 1. Insertar explicación educativa "Qué es y cómo se trabaja"
      const guideId = "luna-theory-" + progId;
      if (!document.getElementById(guideId)) {
        const box = document.createElement("div");
        box.id = guideId;
        box.style.cssText = "background:#f4faf8; border:1px solid #cce3dc; border-radius:0.95rem; padding:0.85rem 1rem; margin:0.75rem 0; font-size:0.8rem; color:#1c3b38; line-height:1.45;";
        box.innerHTML = `
          <div style="font-weight:900; color:#13282c; margin-bottom:0.25rem;">📘 ¿Qué es este programa y cómo se trabaja?</div>
          <div><strong>Qué es:</strong> ${info.what}</div>
          <div style="margin-top:0.2rem;"><strong>Cómo trabajarlo:</strong> ${info.how}</div>
        `;
        hub.insertAdjacentElement("afterend", box);
      }

      // 2. Si completó los retos base (5/5), mostrar nuevos ejercicios diarios de Luna
      if (!exPanel) return;
      const doneCards = exPanel.querySelectorAll(".luna-ex-card.luna-done").length;
      const totalCards = exPanel.querySelectorAll(".luna-ex-card").length;
      const dailyId = "luna-daily-" + progId;
      let dailyBox = document.getElementById(dailyId);

      if (totalCards > 0 && doneCards >= totalCards) {
        if (!dailyBox) {
          dailyBox = document.createElement("div");
          dailyBox.id = dailyId;
          dailyBox.style.cssText = "margin-top:0.9rem; background:#ffffff; border:1px solid #f0ca7d; border-radius:1rem; padding:0.95rem 1.05rem; box-shadow:0 4px 14px rgba(232,168,85,0.12);";
          exPanel.appendChild(dailyBox);
        }
        const dailyDone = loadDailyDone(progId);
        dailyBox.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.55rem;">
            <strong style="font-size:0.86rem; color:#13282c;">🌟 Nuevos Ejercicios Diarios asignados por Luna (${getDayKey()})</strong>
            <span style="font-size:0.72rem; font-weight:800; color:#8c5f0b;">${dailyDone.length}/${info.daily.length} hechos hoy</span>
          </div>
          <div style="display:flex; flex-direction:column; gap:0.45rem;">
            ${info.daily.map((txt, i) => {
              const isDone = dailyDone.includes(i);
              return `<div style="display:flex; justify-content:space-between; align-items:center; gap:0.6rem; background:${isDone ? "#e6f5ef" : "#fffaf0"}; border:1px solid ${isDone ? "#b0dccf" : "#f3dfb4"}; border-radius:0.65rem; padding:0.5rem 0.7rem; font-size:0.79rem; color:#1b3135;">
                <span>${txt}</span>
                <button type="button" data-daily-i="${i}" style="flex-shrink:0; padding:0.28rem 0.65rem; border-radius:0.5rem; border:none; background:${isDone ? "#2e7d6f" : "#13282c"}; color:#fff; font-size:0.7rem; font-weight:800; cursor:pointer;">${isDone ? "✅ Hecho" : "Marcar hecho"}</button>
              </div>`;
            }).join("")}
          </div>
        `;
        dailyBox.querySelectorAll("[data-daily-i]").forEach(btn => {
          btn.addEventListener("click", () => {
            const idx = Number(btn.dataset.dailyI);
            const cur = loadDailyDone(progId);
            const next = cur.includes(idx) ? cur.filter(x => x !== idx) : [...cur, idx];
            saveDailyDone(progId, next);
            enhanceLunaPanels();
          });
        });
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(enhanceLunaPanels, 700);
    setTimeout(enhanceLunaPanels, 1500);
    document.addEventListener("click", () => setTimeout(enhanceLunaPanels, 250));
  });
})();
