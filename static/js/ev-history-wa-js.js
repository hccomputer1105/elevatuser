(function () {
  let histState = {
    habits_history: [],
    autocoaching_history: [],
    journal_history: [],
    admin_phone: ""
  };

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function nowLabel() {
    const d = new Date();
    const pad = n => String(n).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function isCoachView() {
    const txt = document.body.innerText || "";
    return txt.includes("ADMINISTRADOR · COACH");
  }

  function cleanPhone(p) {
    return String(p || "").replace(/[^0-9]/g, "");
  }

  async function fetchHistory() {
    try {
      const res = await fetch("/api/student/personal-history");
      if (!res.ok) return;
      const data = await res.json();
      histState.habits_history = Array.isArray(data.habits_history) ? data.habits_history : [];
      histState.autocoaching_history = Array.isArray(data.autocoaching_history) ? data.autocoaching_history : [];
      histState.journal_history = Array.isArray(data.journal_history) ? data.journal_history : [];
      histState.admin_phone = String(data.admin_phone || "").trim();
      renderAllHistories();
      injectAdminWhatsAppButton();
    } catch (e) {}
  }

  async function pushHistory(kind, entry) {
    try {
      const res = await fetch("/api/student/personal-history/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, entry })
      });
      if (!res.ok) return;
      const data = await res.json();
      histState[kind + "_history"] = Array.isArray(data.items) ? data.items : [];
      renderAllHistories();
    } catch (e) {}
  }

  async function deleteHistory(kind, id) {
    try {
      const res = await fetch("/api/student/personal-history/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, id })
      });
      if (!res.ok) return;
      const data = await res.json();
      histState[kind + "_history"] = Array.isArray(data.items) ? data.items : [];
      renderAllHistories();
    } catch (e) {}
  }

  // === 1. BOTÓN WHATSAPP CON EL ADMIN EN EL SIDEBAR DEL PARTICIPANTE ===
  function injectAdminWhatsAppButton() {
    if (isCoachView()) return;
    if (document.getElementById("ev-stu-wa-admin-btn")) {
      updateWaHref();
      return;
    }
    const sidebar = document.querySelector("aside");
    if (!sidebar) return;

    const waInput = Array.from(sidebar.querySelectorAll("input")).find(inp =>
      (inp.placeholder || "").toLowerCase().includes("whatsapp")
    );
    const anchorRow = waInput ? (waInput.closest("div.flex") || waInput.parentElement) : null;
    if (!anchorRow || !anchorRow.parentElement) return;

    const btn = document.createElement("a");
    btn.id = "ev-stu-wa-admin-btn";
    btn.target = "_blank";
    btn.rel = "noopener noreferrer";
    btn.style.cssText = "width:100%; display:flex; align-items:center; justify-content:center; gap:0.45rem; padding:0.48rem 0.7rem; border-radius:0.65rem; background:#1fa855; color:#ffffff; font-size:0.76rem; font-weight:800; text-decoration:none; margin:0.45rem 0 0.55rem 0; box-shadow:0 4px 12px rgba(31,168,85,0.28); cursor:pointer;";
    btn.innerHTML = `<span>💬</span><span>WhatsApp con el Admin</span>`;
    btn.addEventListener("click", (e) => {
      const digits = cleanPhone(histState.admin_phone);
      if (!digits) {
        e.preventDefault();
        alert("El administrador aún no ha registrado su número de WhatsApp en su perfil.");
      }
    });

    anchorRow.parentElement.insertBefore(btn, anchorRow.nextSibling);
    updateWaHref();
  }

  function updateWaHref() {
    const btn = document.getElementById("ev-stu-wa-admin-btn");
    if (!btn) return;
    const digits = cleanPhone(histState.admin_phone);
    if (digits) {
      const msg = encodeURIComponent("Hola Coach/Admin, te escribo desde la plataforma ElevaTuVida.");
      btn.href = `https://wa.me/${digits}?text=${msg}`;
    } else {
      btn.href = "#";
    }
  }

  // === 2. HISTORIAL DE HÁBITOS ===
  function renderHabitsHistory() {
    const hHead = Array.from(document.querySelectorAll("main h1, main h2, main h3, main div")).find(el =>
      (el.textContent || "").includes("Auditoría y Mejora de Hábitos") && el.children.length <= 4
    );
    if (!hHead) return;
    const container = hHead.closest("section") || hHead.parentElement.parentElement;
    if (!container) return;

    let box = document.getElementById("ev-habits-history-box");
    if (!box) {
      box = document.createElement("div");
      box.id = "ev-habits-history-box";
      box.style.cssText = "background:#ffffff; border:1px solid #d5e2de; border-radius:1rem; padding:1rem 1.2rem; margin-top:1rem; box-shadow:0 4px 14px rgba(19,40,44,0.04);";
      container.appendChild(box);
    }

    const items = histState.habits_history;
    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.65rem;">
        <strong style="font-size:0.9rem; color:#13282c;">📅 Historial de Hábitos Registrados</strong>
        <span style="font-size:0.72rem; font-weight:800; color:#2e7d6f;">${items.length} registro(s)</span>
      </div>
      ${items.length ? `
        <div style="display:flex; flex-direction:column; gap:0.45rem;">
          ${items.map(it => `
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.5rem; background:#f8fbfa; border:1px solid #e1ebe7; border-radius:0.7rem; padding:0.55rem 0.75rem; font-size:0.79rem; color:#1b3135;">
              <div style="flex:1; min-width:220px;">
                <strong>${esc(it.habit || "Hábito")}</strong>
                ${it.action ? ` · <span style="color:#2e7d6f;">${esc(it.action)}</span>` : ""}
                <div style="font-size:0.71rem; color:#5b7477;">
                  ${it.status ? `${esc(it.status)} · ` : ""}${it.trigger ? `Señal: ${esc(it.trigger)} · ` : ""}Fecha: <strong>${esc(it.created_at || "")}</strong>
                </div>
              </div>
              <button type="button" data-del-kind="habits" data-del-id="${esc(it.id)}" style="border:none; background:transparent; color:#c44550; font-size:0.75rem; font-weight:800; cursor:pointer;">🗑</button>
            </div>
          `).join("")}
        </div>
      ` : `<div style="font-size:0.78rem; color:#627a7d;">Aún no hay registros en tu historial de hábitos. Cada hábito que agregues quedará guardado aquí con su fecha.</div>`}
    `;
    bindDeleteButtons(box);
  }

  // === 3. HISTORIAL DE AUTO-COACHING ===
  function renderAutocoachingHistory() {
    const titleEl = Array.from(document.querySelectorAll("main h2, main h3, main h4, main div, main strong")).find(el =>
      (el.textContent || "").includes("Mis Sesiones de Auto-Coaching Recientes") && el.children.length <= 2
    );
    if (!titleEl) return;
    const card = titleEl.closest("div.rounded-2xl, div.rounded-xl, div.bg-white, div[class*='border']") || titleEl.parentElement;
    if (!card) return;

    let box = document.getElementById("ev-ac-history-list");
    if (!box) {
      box = document.createElement("div");
      box.id = "ev-ac-history-list";
      box.style.cssText = "margin-top:0.6rem; display:flex; flex-direction:column; gap:0.5rem;";
      card.appendChild(box);
    }

    const items = histState.autocoaching_history;
    if (!items.length) {
      box.innerHTML = `<div style="font-size:0.76rem; color:#627a7d;">Cuando avances o finalices una sesión de auto-coaching, aparecerá aquí con su fecha.</div>`;
      return;
    }
    box.innerHTML = items.map(it => `
      <div style="background:#f8fbfa; border:1px solid #d9e5e2; border-radius:0.75rem; padding:0.65rem 0.85rem; font-size:0.78rem; color:#1b3135;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.25rem;">
          <strong style="color:#1d6f8a;">🧠 ${esc(it.topic || "Sesión de Auto-Coaching")}</strong>
          <div style="display:flex; align-items:center; gap:0.45rem;">
            <span style="font-size:0.7rem; font-weight:700; color:#5b7477;">📅 ${esc(it.created_at || "")}</span>
            <button type="button" data-del-kind="autocoaching" data-del-id="${esc(it.id)}" style="border:none; background:transparent; color:#c44550; font-size:0.74rem; font-weight:800; cursor:pointer;">🗑</button>
          </div>
        </div>
        ${(it.notes || []).map(n => `<div style="margin-top:0.18rem; color:#355054;">• ${esc(n)}</div>`).join("")}
      </div>
    `).join("");
    bindDeleteButtons(box);
  }

  // === 4. HISTORIAL DE BITÁCORAS ===
  function renderJournalHistory() {
    const titleEl = Array.from(document.querySelectorAll("main h2, main h3, main h4, main div, main strong")).find(el =>
      (el.textContent || "").includes("Historial de Bitácoras del Día") && el.children.length <= 2
    );
    if (!titleEl) return;
    const card = titleEl.closest("div.rounded-2xl, div.rounded-xl, div.bg-white, div[class*='border']") || titleEl.parentElement;
    if (!card) return;

    let box = document.getElementById("ev-journal-history-list");
    if (!box) {
      box = document.createElement("div");
      box.id = "ev-journal-history-list";
      box.style.cssText = "margin-top:0.6rem; display:flex; flex-direction:column; gap:0.5rem;";
      card.appendChild(box);
    }

    const items = histState.journal_history;
    if (!items.length) {
      box.innerHTML = "";
      return;
    }
    box.innerHTML = items.map(it => `
      <div style="background:#f8fbfa; border:1px solid #d9e5e2; border-radius:0.75rem; padding:0.65rem 0.85rem; font-size:0.78rem; color:#1b3135;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.25rem;">
          <strong>${esc(it.area || "Área")} <span style="color:#2e7d6f; margin-left:0.3rem;">(${esc(it.score || "-")}/10)</span></strong>
          <div style="display:flex; align-items:center; gap:0.45rem;">
            <span style="font-size:0.7rem; font-weight:700; color:#5b7477;">📅 ${esc(it.created_at || "")}</span>
            <button type="button" data-del-kind="journal" data-del-id="${esc(it.id)}" style="border:none; background:transparent; color:#c44550; font-size:0.74rem; font-weight:800; cursor:pointer;">🗑</button>
          </div>
        </div>
        ${it.good ? `<div><strong>✅ Logro:</strong> ${esc(it.good)}</div>` : ""}
        ${it.improve ? `<div><strong>🎯 Por mejorar:</strong> ${esc(it.improve)}</div>` : ""}
      </div>
    `).join("");
    bindDeleteButtons(box);
  }

  function bindDeleteButtons(scope) {
    scope.querySelectorAll("[data-del-kind]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (!confirm("¿Eliminar este registro del historial?")) return;
        deleteHistory(btn.dataset.delKind, btn.dataset.delId);
      });
    });
  }

  function renderAllHistories() {
    renderHabitsHistory();
    renderAutocoachingHistory();
    renderJournalHistory();
  }

  // === 5. CAPTURAR CLICS EN HÁBITOS, AUTO-COACHING Y BITÁCORAS ===
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const txt = (btn.textContent || "").trim();

    // Hábitos: "+ Agregar a mi Sistema de Hábitos"
    if (txt.includes("Agregar a mi Sistema de Hábitos")) {
      const formCard = btn.closest("div.rounded-2xl, div.rounded-xl, div.bg-white, form") || document.querySelector("main");
      if (!formCard) return;
      const inputs = Array.from(formCard.querySelectorAll("input[type='text'], input:not([type])"));
      const sel = formCard.querySelector("select");
      const habit = inputs[0] ? inputs[0].value.trim() : "";
      const trigger = inputs[1] ? inputs[1].value.trim() : "";
      const action = inputs[2] ? inputs[2].value.trim() : "";
      const status = sel ? sel.value || sel.options[sel.selectedIndex]?.text || "" : "";
      if (habit || action) {
        pushHistory("habits", { habit: habit || "Nuevo hábito", status, trigger, action, created_at: nowLabel() });
      }
    }

    // Auto-Coaching: "Continuar al Ejercicio Interactivo" o "Guardar Sesión"
    if (txt.includes("Continuar al Ejercicio") || txt.includes("Guardar Sesión") || txt.includes("Finalizar Sesión")) {
      const panel = btn.closest("div.rounded-2xl, div.rounded-xl, div.bg-white, section") || document.querySelector("main");
      if (!panel) return;
      const tas = Array.from(panel.querySelectorAll("textarea"));
      const notes = tas.map(t => t.value.trim()).filter(Boolean);
      const badge = Array.from(panel.querySelectorAll("span, div")).find(el =>
        (el.textContent || "").includes("Reenfoque") && el.textContent.length < 60 && el.children.length === 0
      );
      if (notes.length > 0) {
        pushHistory("autocoaching", {
          topic: badge ? badge.textContent.trim() : "Sesión de Auto-Coaching",
          notes,
          created_at: nowLabel()
        });
      }
    }

    // Bitácora: "Guardar Bitácora y Actualizar Análisis"
    if (txt.includes("Guardar Bitácora")) {
      const panel = btn.closest("div.rounded-2xl, div.rounded-xl, div.bg-white, section") || document.querySelector("main");
      if (!panel) return;
      const sel = panel.querySelector("select");
      const range = panel.querySelector("input[type='range']");
      const tas = Array.from(panel.querySelectorAll("textarea"));
      const area = sel ? (sel.options[sel.selectedIndex]?.text || sel.value) : "General";
      const score = range ? range.value : "";
      const good = tas[0] ? tas[0].value.trim() : "";
      const improve = tas[1] ? tas[1].value.trim() : "";
      if (good || improve) {
        pushHistory("journal", { area, score, good, improve, created_at: nowLabel() });
      }
    }

    setTimeout(renderAllHistories, 260);
  }, true);

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => {
      injectAdminWhatsAppButton();
      fetchHistory();
    }, 550);
    setTimeout(renderAllHistories, 1300);
  });
})();
