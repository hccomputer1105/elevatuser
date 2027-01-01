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
        box.innerHTML = `<div style="font-size:0.8rem;color:#64748b;padding:0.65rem;background:#f8fafc;border-radius:0.6rem;border:1px dashed #cbd5e1;">Aún no tienes dispositivos vinculados. Pulsa <strong>Vincular este dispositivo</strong> para activar Huella / Face ID.</div>`;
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

  function openBioModal() {
    let ov = document.getElementById("ev-bio-overlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "ev-bio-overlay";
      ov.style.cssText = "position:fixed;inset:0;background:rgba(15,29,32,0.72);backdrop-filter:blur(3px);z-index:10099;display:flex;align-items:center;justify-content:center;padding:1rem;font-family:Arial,Helvetica,sans-serif;";
      ov.innerHTML = `
        <div style="background:#ffffff;color:#13282c;border-radius:1.2rem;width:100%;max-width:480px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.35);border:1px solid #d5e2de;">
          <div style="background:linear-gradient(135deg,#13282c 0%,#1d6f8a 100%);color:#fff;padding:1.15rem 1.35rem;display:flex;justify-content:space-between;align-items:center;">
            <div>
              <div style="font-size:0.68rem;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#a8dcd2;">Seguridad de tu cuenta</div>
              <h3 style="margin:0.15rem 0 0;font-size:1.1rem;font-weight:900;">🔐 Huella / Face ID y Dispositivos</h3>
            </div>
            <button type="button" id="ev-bio-close" style="background:rgba(255,255,255,0.16);border:none;color:#fff;width:30px;height:30px;border-radius:999px;cursor:pointer;font-weight:900;">✕</button>
          </div>
          <div style="padding:1.2rem 1.35rem;display:flex;flex-direction:column;gap:0.85rem;">
            <div>
              <label style="display:block;font-size:0.72rem;font-weight:800;color:#3d585b;margin-bottom:0.3rem;text-transform:uppercase;">Nombre opcional para este dispositivo</label>
              <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
                <input id="ev-bio-name" type="text" placeholder="Ej. Mi iPhone / Laptop casa" style="flex:1;min-width:170px;padding:0.5rem 0.7rem;border:1px solid #cfdcd9;border-radius:0.6rem;font-size:0.82rem;" />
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
      ov.querySelector("#ev-bio-add-btn").addEventListener("click", registerCurrentDevice);
    }
    ov.style.display = "flex";
    loadDevices();
  }

  function injectSidebarButton() {
    if (document.getElementById("ev-bio-sidebar-btn")) return;
    const sidebar = document.querySelector("aside");
    if (!sidebar) return;
    const btn = document.createElement("button");
    btn.id = "ev-bio-sidebar-btn";
    btn.type = "button";
    btn.style.cssText = "width:100%;display:flex;align-items:center;justify-content:center;gap:0.45rem;padding:0.48rem 0.7rem;border-radius:0.6rem;background:rgba(243,182,100,0.14);border:1px solid rgba(243,182,100,0.38);color:#fde68a;font-size:0.76rem;font-weight:800;margin:0.4rem 0;cursor:pointer;";
    btn.innerHTML = "<span>🔐</span><span>Seguridad Biométrica</span>";
    btn.addEventListener("click", openBioModal);
    sidebar.appendChild(btn);
  }

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(injectSidebarButton, 300);
  });
})();
