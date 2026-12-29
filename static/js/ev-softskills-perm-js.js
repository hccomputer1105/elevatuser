(function () {
  function isCoachView() {
    const txt = document.body.innerText || "";
    return txt.includes("Admin · Alumnos y Libros") || txt.includes("ADMINISTRADOR · COACH");
  }

  async function injectSoftSkillsCheckboxes() {
    if (!isCoachView()) return;
    const cards = document.querySelectorAll(".ap-card-wrapped");
    for (const card of cards) {
      if (card.dataset.ssPermLoaded === "1") continue;
      const email = (card.dataset.apEmail || "").trim();
      if (!email) continue;

      const body = card.querySelector(".ap-details-body") || card;
      // Buscar el checkbox de "Coaching Jóvenes" o "Constelaciones Fam." para clonar su estilo exacto
      const refLabel = Array.from(body.querySelectorAll("label")).find(l => {
        const t = (l.textContent || "").toLowerCase();
        return t.includes("coaching jóvenes") || t.includes("coaching jovenes") || t.includes("constelaciones");
      });
      if (!refLabel || !refLabel.parentElement) continue;

      card.dataset.ssPermLoaded = "1";
      const grid = refLabel.parentElement;
      if (grid.querySelector(".ss-perm-label")) continue;

      let enabled = false;
      let studentId = null;
      try {
        const res = await fetch("/api/coach/softskills-status?email=" + encodeURIComponent(email));
        if (res.ok) {
          const data = await res.json();
          enabled = !!data.enabled;
          studentId = data.student_id;
        }
      } catch (e) {}

      const label = document.createElement("label");
      label.className = refLabel.className + " ss-perm-label";
      label.style.cssText = refLabel.style.cssText;
      label.style.cursor = "pointer";
      label.innerHTML = `<input type="checkbox" class="ss-perm-chk" ${enabled ? "checked" : ""}> <span>🧩 Hab. Blandas</span>`;

      const chk = label.querySelector("input");
      const refInput = refLabel.querySelector("input[type='checkbox']");
      if (refInput && refInput.className) {
        chk.className = refInput.className + " ss-perm-chk";
      }

      chk.addEventListener("change", async () => {
        const wantEnabled = chk.checked;
        chk.disabled = true;
        try {
          const res = await fetch("/api/coach/toggle-softskills", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ student_id: studentId, email: email, enabled: wantEnabled })
          });
          const data = await res.json();
          if (!res.ok) {
            alert(data.error || "No se pudo actualizar el permiso de Habilidades Blandas.");
            chk.checked = !wantEnabled;
          }
        } catch (e) {
          alert("Error de conexión al guardar el permiso.");
          chk.checked = !wantEnabled;
        } finally {
          chk.disabled = false;
        }
      });

      grid.appendChild(label);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(injectSoftSkillsCheckboxes, 550);
    const obs = new MutationObserver(() => setTimeout(injectSoftSkillsCheckboxes, 250));
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();
