(function () {
  function b64uToBuf(b64u) {
    const pad = "=".repeat((4 - (b64u.length % 4)) % 4);
    const b64 = (b64u + pad).replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr.buffer;
  }

  function bufToB64u(buf) {
    const arr = new Uint8Array(buf);
    let bin = "";
    arr.forEach(b => (bin += String.fromCharCode(b)));
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  // Ocultar el campo suelto "WhatsApp (opcional)" del sidebar para mantenerlo organizado
  function hideSidebarWhatsAppInput() {
    const sidebar = document.querySelector("aside");
    if (!sidebar) return;
    const waInp = Array.from(sidebar.querySelectorAll("input")).find(i =>
      (i.placeholder || "").toLowerCase().includes("whatsapp")
    );
    if (!waInp) return;
    const row = waInp.closest("div, form");
    if (row && row !== sidebar) {
      row.style.display = "none";
    } else {
      waInp.style.display = "none";
    }
  }

  function updateSidebarGreeting(newName) {
    if (!newName) return;
    const sidebar = document.querySelector("aside");
    if (!sidebar) return;
    const el = Array.from(sidebar.querySelectorAll("div, p, span")).find(n =>
      (n.textContent || "").trim().startsWith("Hola,") && n.children.length <= 2
    );
    if (!el) return;
    const strong = el.querySelector("strong, b");
    if (strong) {
      strong.textContent = newName;
    } else {
      el.textContent = "Hola, " + newName;
    }
  }

  async function loadProfile() {
    const msg = document.getElementById("ev-opt-prof-msg");
    try {
      const res = await fetch("/api/user/profile");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo cargar tu perfil.");
      const p = data.profile || {};
      const nameInp = document.getElementById("ev-opt-name");
      const phoneInp = document.getElementById("ev-opt-phone");
      const emailInp = document.getElementById("ev-opt-email");
      if (nameInp) nameInp.value = p.full_name || "";
      if (phoneInp) phoneInp.value = p.phone || "";
      if (emailInp) emailInp.value = p.email || "";
      if (msg) msg.textContent = "";
    } catch (e) {
      if (msg) {
        msg.textContent = e.message || "Error al cargar el perfil.";
        msg.style.color = "#b91c1c";
      }
    }
  }

  async function saveProfile() {
    const msg = document.getElementById("ev-opt-prof-msg");
    const nameInp = document.getElementById("ev-opt-name");
    const phoneInp = document.getElementById("ev-opt-phone");
    const full_name = nameInp ? nameInp.value.trim() : "";
    const phone = phoneInp ? phoneInp.value.trim() : "";
    if (!full_name) {
      msg.textContent = "El nombre no puede estar vacío.";
      msg.style.color = "#b91c1c";
      return;
    }
    msg.textContent = "Guardando cambios...";
    msg.style.color = "#1d6f8a";
    try {
      const res = await fetch("/api/user/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name, phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo guardar.");
      updateSidebarGreeting((data.profile && data.profile.full_name) || full_name);
      // Sincronizar el input oculto por si algún script interno lo lee
      const sidebar = document.querySelector("aside");
      const waInp = sidebar ? Array.from(sidebar.querySelectorAll("input")).find(i =>
        (i.placeholder || "").toLowerCase().includes("whatsapp")
      ) : null;
      if (waInp) waInp.value = phone;

      msg.textContent = "✓ Perfil y teléfono actualizados correctamente.";
      msg.style.color = "#15803d";
    } catch (e) {
      msg.textContent = e.message || "Error al guardar los datos.";
      msg.style.color = "#b91c1c";
    }
  }

  async function loadDevices() {
    const box = document.getElementById("ev-bio-list");
    if (!box) return;
    box.innerHTML = `<div style="font-size:0.8rem;color:#64748b;">Cargando dispositivos...</div>`;
    try {
      const res = await fetch("/api/webauthn/devices");
      const data = await res.json();
      if (!res.ok) {
        box.innerHTML = `<div style="font-size:0.8rem;color:#b91c1c;">${esc(data.error || "Error al cargar")}</div>`;
        return;
      }
      const list = data.devices || [];
      if (!list.length) {
        box.innerHTML = `<div style="font-size:0.8rem;color:#64748b;padding:0.65rem;background:#f8fafc;border-radius:0.6rem;border:1px dashed #cbd5e1;">Aún no tienes dispositivos vinculados. Pulsa <strong>+ Vincular este dispositivo</strong> para activar Huella / Face ID.</div>`;
        return;
      }
      box.innerHTML = list.map(d => `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:0.6rem;padding:0.65rem 0.8rem;background:#f4faf8;border:1px solid #d2e6e0;border-radius:0.75rem;">
          <div>
            <div style="font-size:0.84rem;font-weight:800;color:#13282c;">🔐 ${esc(d.device_name)}</div>
            <div style="font-size:0.72rem;color:#5b7477;">Vinculado: ${esc(d.created_at)}${d.last_used_at ? " · Último uso: " + esc(d.last_used_at) : ""}</div>
          </div>
          <button type="button" data-del-id="${d.id}" style="background:#fee2e2;color:#b91c1c;border:1px solid #fca5a5;border-radius:0.5rem;padding:0.32rem 0.6rem;font-size:0.72rem;font-weight:800;cursor:pointer;">Desvincular</button>
        </div>
      `).join("");
      box.querySelectorAll("[data-del-id]").forEach(btn => {
        btn.addEventListener("click", async () => {
          if (!confirm("¿Seguro que deseas desvincular este dispositivo?")) return;
          const id = btn.getAttribute("data-del-id");
          const dr = await fetch("/api/webauthn/devices/" + id, { method: "DELETE" });
          if (dr.ok) loadDevices();
        });
      });
    } catch (e) {
      box.innerHTML = `<div style="font-size:0.8rem;color:#b91c1c;">No se pudo conectar con el servidor.</div>`;
    }
  }

  async function registerCurrentDevice() {
    const msg = document.getElementById("ev-bio-msg");
    if (!window.PublicKeyCredential) {
      msg.textContent = "Este navegador no soporta Huella / Face ID (WebAuthn).";
      msg.style.color = "#b91c1c";
      return;
    }
    msg.textContent = "Solicitando verificación biométrica en tu dispositivo...";
    msg.style.color = "#1d6f8a";
    try {
      const optRes = await fetch("/api/webauthn/register/options", { method: "POST" });
      const optData = await optRes.json();
      if (!optRes.ok) throw new Error(optData.error || "No se pudo iniciar el registro.");

      const pk = optData.options;
      pk.challenge = b64uToBuf(pk.challenge);
      pk.user.id = b64uToBuf(pk.user.id);
      if (Array.isArray(pk.excludeCredentials)) {
        pk.excludeCredentials = pk.excludeCredentials.map(c => Object.assign({}, c, { id: b64uToBuf(c.id) }));
      }

      const cred = await navigator.credentials.create({ publicKey: pk });
      if (!cred) throw new Error("Operación cancelada.");

      const customName = (document.getElementById("ev-bio-name")?.value || "").trim();
      const payload = {
        device_name: customName,
        credential: {
          id: cred.id,
          rawId: bufToB64u(cred.rawId),
          type: cred.type,
          response: {
            clientDataJSON: bufToB64u(cred.response.clientDataJSON),
            attestationObject: bufToB64u(cred.response.attestationObject),
          },
        },
      };

      const vRes = await fetch("/api/webauthn/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const vData = await vRes.json();
      if (!vRes.ok) throw new Error(vData.error || "Error al verificar.");

      msg.textContent = "✓ Dispositivo vinculado correctamente.";
      msg.style.color = "#15803d";
      const nameInp = document.getElementById("ev-bio-name");
      if (nameInp) nameInp.value = "";
      loadDevices();
    } catch (e) {
      msg.textContent = e.message || "Cancelado o no disponible.";
      msg.style.color = "#b91c1c";
    }
  }

  function switchTab(tab) {
    const tProf = document.getElementById("ev-opt-tab-prof");
    const tBio = document.getElementById("ev-opt-tab-bio");
    const pProf = document.getElementById("ev-opt-pane-prof");
    const pBio = document.getElementById("ev-opt-pane-bio");
    if (!tProf || !tBio || !pProf || !pBio) return;
    if (tab === "bio") {
      pProf.style.display = "none";
      pBio.style.display = "flex";
      tBio.style.background = "#13282c";
      tBio.style.color = "#ffffff";
      tProf.style.background = "#eef5f4";
      tProf.style.color = "#1c363e";
      loadDevices();
    } else {
      pBio.style.display = "none";
      pProf.style.display = "flex";
      tProf.style.background = "#13282c";
      tProf.style.color = "#ffffff";
      tBio.style.background = "#eef5f4";
      tBio.style.color = "#1c363e";
      loadProfile();
    }
  }

  function openUserOptionsModal(defaultTab) {
    let ov = document.getElementById("ev-bio-overlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "ev-bio-overlay";
      ov.style.cssText = "position:fixed;inset:0;background:rgba(15,29,32,0.72);backdrop-filter:blur(3px);z-index:10099;display:flex;align-items:center;justify-content:center;padding:1rem;font-family:Arial,Helvetica,sans-serif;";
      ov.innerHTML = `
        <div style="background:#ffffff;color:#13282c;border-radius:1.2rem;width:100%;max-width:500px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.35);border:1px solid #d5e2de;">
          <div style="background:linear-gradient(135deg,#13282c 0%,#1d6f8a 100%);color:#fff;padding:1.15rem 1.35rem;display:flex;justify-content:space-between;align-items:center;">
            <div>
              <div style="font-size:0.68rem;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#a8dcd2;">Configuración de tu cuenta</div>
              <h3 style="margin:0.15rem 0 0;font-size:1.1rem;font-weight:900;">⚙️ Opciones de Usuario</h3>
            </div>
            <button type="button" id="ev-bio-close" style="background:rgba(255,255,255,0.16);border:none;color:#fff;width:30px;height:30px;border-radius:999px;cursor:pointer;font-weight:900;">✕</button>
          </div>
          <div style="padding:0.9rem 1.35rem 0;display:flex;gap:0.5rem;">
            <button type="button" id="ev-opt-tab-prof" style="flex:1;padding:0.5rem 0.7rem;border:none;border-radius:0.6rem;font-size:0.78rem;font-weight:800;cursor:pointer;">👤 Perfil y WhatsApp</button>
            <button type="button" id="ev-opt-tab-bio" style="flex:1;padding:0.5rem 0.7rem;border:none;border-radius:0.6rem;font-size:0.78rem;font-weight:800;cursor:pointer;">🔐 Seguridad Biométrica</button>
          </div>

          <div id="ev-opt-pane-prof" style="padding:1.1rem 1.35rem 1.35rem;display:flex;flex-direction:column;gap:0.75rem;">
            <div>
              <label style="display:block;font-size:0.72rem;font-weight:800;color:#3d585b;margin-bottom:0.25rem;text-transform:uppercase;">Nombre completo</label>
              <input id="ev-opt-name" type="text" placeholder="Tu nombre completo" style="width:100%;padding:0.55rem 0.75rem;border:1px solid #cfdcd9;border-radius:0.6rem;font-size:0.84rem;box-sizing:border-box;" />
            </div>
            <div>
              <label style="display:block;font-size:0.72rem;font-weight:800;color:#3d585b;margin-bottom:0.25rem;text-transform:uppercase;">Teléfono / WhatsApp</label>
              <input id="ev-opt-phone" type="tel" placeholder="Ej. +58 414 1234567" style="width:100%;padding:0.55rem 0.75rem;border:1px solid #cfdcd9;border-radius:0.6rem;font-size:0.84rem;box-sizing:border-box;" />
            </div>
            <div>
              <label style="display:block;font-size:0.72rem;font-weight:800;color:#3d585b;margin-bottom:0.25rem;text-transform:uppercase;">Correo electrónico</label>
              <input id="ev-opt-email" type="email" disabled style="width:100%;padding:0.55rem 0.75rem;border:1px solid #e2ecea;background:#f3f7f6;color:#5b7477;border-radius:0.6rem;font-size:0.84rem;box-sizing:border-box;" />
            </div>
            <div id="ev-opt-prof-msg" style="font-size:0.78rem;min-height:1rem;"></div>
            <button type="button" id="ev-opt-save-btn" style="background:#2e7d6f;color:#fff;border:none;border-radius:0.65rem;padding:0.62rem 1rem;font-size:0.82rem;font-weight:800;cursor:pointer;">💾 Guardar cambios</button>
          </div>

          <div id="ev-opt-pane-bio" style="padding:1.1rem 1.35rem 1.35rem;display:none;flex-direction:column;gap:0.85rem;">
            <div>
              <label style="display:block;font-size:0.72rem;font-weight:800;color:#3d585b;margin-bottom:0.3rem;text-transform:uppercase;">Nombre opcional para este dispositivo</label>
              <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
                <input id="ev-bio-name" type="text" placeholder="Ej. Mi teléfono / Laptop casa" style="flex:1;min-width:170px;padding:0.5rem 0.7rem;border:1px solid #cfdcd9;border-radius:0.6rem;font-size:0.82rem;" />
                <button type="button" id="ev-bio-add-btn" style="background:#2e7d6f;color:#fff;border:none;border-radius:0.6rem;padding:0.52rem 0.9rem;font-size:0.78rem;font-weight:800;cursor:pointer;white-space:nowrap;">+ Vincular este dispositivo</button>
              </div>
              <div id="ev-bio-msg" style="font-size:0.76rem;margin-top:0.35rem;min-height:1rem;"></div>
            </div>
            <div>
              <div style="font-size:0.72rem;font-weight:800;color:#3d585b;text-transform:uppercase;margin-bottom:0.4rem;">Dispositivos vinculados</div>
              <div id="ev-bio-list" style="display:flex;flex-direction:column;gap:0.5rem;"></div>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(ov);
      ov.addEventListener("click", (e) => { if (e.target === ov) ov.style.display = "none"; });
      ov.querySelector("#ev-bio-close").addEventListener("click", () => { ov.style.display = "none"; });
      ov.querySelector("#ev-opt-tab-prof").addEventListener("click", () => switchTab("prof"));
      ov.querySelector("#ev-opt-tab-bio").addEventListener("click", () => switchTab("bio"));
      ov.querySelector("#ev-opt-save-btn").addEventListener("click", saveProfile);
      ov.querySelector("#ev-bio-add-btn").addEventListener("click", registerCurrentDevice);
    }
    ov.style.display = "flex";
    switchTab(defaultTab || "prof");
  }

  function injectSidebarButton() {
    const oldBtn = document.getElementById("ev-bio-sidebar-btn");
    if (oldBtn) oldBtn.remove();
    if (document.getElementById("ev-user-options-btn")) return;

    const sidebar = document.querySelector("aside");
    if (!sidebar) return;

    const btn = document.createElement("button");
    btn.id = "ev-user-options-btn";
    btn.type = "button";
    btn.style.cssText = "width:100%;display:flex;align-items:center;justify-content:center;gap:0.45rem;padding:0.5rem 0.75rem;border-radius:0.65rem;background:rgba(243,182,100,0.14);border:1px solid rgba(243,182,100,0.4);color:#fde68a;font-size:0.78rem;font-weight:800;margin:0.45rem 0;cursor:pointer;";
    btn.innerHTML = "<span>⚙️</span><span>Opciones de Usuario</span>";
    btn.addEventListener("click", () => openUserOptionsModal("prof"));

    // Insertar justo ANTES del botón "Cerrar Sesión" (no al final fuera de lugar)
    const logoutEl = Array.from(sidebar.querySelectorAll("button, a")).find(el =>
      (el.textContent || "").trim().toLowerCase().includes("cerrar sesión") ||
      (el.textContent || "").trim().toLowerCase().includes("cerrar sesion")
    );
    if (logoutEl && logoutEl.parentElement) {
      logoutEl.parentElement.insertBefore(btn, logoutEl);
    } else {
      sidebar.appendChild(btn);
    }

    hideSidebarWhatsAppInput();
  }

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(injectSidebarButton, 250);
  });
})();
