(function () {
  let extraCfg = {
    visibility: { binance: true, pagomovil: true, zelle: true, zinli: false, paypal: false },
    zinli: { email: "", holder: "", note: "", qr: "" },
    paypal: { email: "", holder: "", link: "", qr: "" }
  };
  let loaded = false;
  let isApplying = false;
  let applyTimer = null;

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function isCoachView() {
    const txt = document.body ? (document.body.innerText || "") : "";
    return txt.includes("ADMINISTRADOR · COACH");
  }

  async function loadExtraConfig() {
    try {
      const res = await fetch("/api/payments/extra-config");
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.config) {
        extraCfg = {
          visibility: Object.assign({ binance: true, pagomovil: true, zelle: true, zinli: false, paypal: false }, data.config.visibility || {}),
          zinli: Object.assign({ email: "", holder: "", note: "", qr: "" }, data.config.zinli || {}),
          paypal: Object.assign({ email: "", holder: "", link: "", qr: "" }, data.config.paypal || {})
        };
        loaded = true;
        scheduleRun();
      }
    } catch (e) {}
  }

  async function saveExtraConfig() {
    syncFromAdminInputs();
    try {
      const res = await fetch("/api/payments/extra-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(extraCfg)
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.config) extraCfg = data.config;
      }
    } catch (e) {}
  }

  function syncFromAdminInputs() {
    ["binance", "pagomovil", "zelle", "zinli", "paypal"].forEach(k => {
      const chk = document.getElementById("ev-vis-" + k);
      if (chk) extraCfg.visibility[k] = !!chk.checked;
    });
    const zEmail = document.getElementById("ev-zinli-email");
    const zHolder = document.getElementById("ev-zinli-holder");
    const zNote = document.getElementById("ev-zinli-note");
    if (zEmail) extraCfg.zinli.email = zEmail.value.trim();
    if (zHolder) extraCfg.zinli.holder = zHolder.value.trim();
    if (zNote) extraCfg.zinli.note = zNote.value.trim();

    const pEmail = document.getElementById("ev-paypal-email");
    const pHolder = document.getElementById("ev-paypal-holder");
    const pLink = document.getElementById("ev-paypal-link");
    if (pEmail) extraCfg.paypal.email = pEmail.value.trim();
    if (pHolder) extraCfg.paypal.holder = pHolder.value.trim();
    if (pLink) extraCfg.paypal.link = pLink.value.trim();
  }

  function readQrFile(input, methodKey, previewId) {
    const file = input.files && input.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert("La imagen QR debe pesar menos de 2 MB.");
      input.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      extraCfg[methodKey].qr = String(reader.result || "");
      const img = document.getElementById(previewId);
      if (img) {
        img.src = extraCfg[methodKey].qr;
        img.style.display = "block";
      }
    };
    reader.readAsDataURL(file);
  }

  function makeToggleHtml(key, checked) {
    return `
      <label style="display:flex;align-items:center;gap:0.35rem;font-size:0.71rem;font-weight:800;color:#1d6f8a;background:#eef6f5;border:1px solid #cce2de;padding:0.25rem 0.5rem;border-radius:0.5rem;cursor:pointer;margin:0.35rem 0 0.55rem 0;user-select:none;">
        <input type="checkbox" id="ev-vis-${key}" ${checked ? "checked" : ""} style="accent-color:#2e7d6f;cursor:pointer;" />
        <span>Mostrar al participante</span>
      </label>
    `;
  }

  function findMethodCard(grid, keyword) {
    return Array.from(grid.children).find(el => {
      if (el.classList.contains("ev-stu-zinli-card") || el.classList.contains("ev-stu-paypal-card")) return false;
      const firstTxt = (el.textContent || "").toLowerCase();
      return firstTxt.includes(keyword);
    });
  }

  function enhanceAdminModal() {
    if (!isCoachView()) return;
    const modalHeading = Array.from(document.querySelectorAll("h1, h2, h3, div")).find(el =>
      (el.textContent || "").includes("Pagos, Suscripciones y Códigos QR") && el.children.length <= 2
    );
    if (!modalHeading) return;
    const modal = modalHeading.closest("div.bg-white, div.rounded-2xl, div.rounded-3xl, div[role='dialog']") || modalHeading.parentElement?.parentElement;
    if (!modal) return;

    const saveBtn = Array.from(modal.querySelectorAll("button")).find(b =>
      (b.textContent || "").includes("Guardar Costos, Datos y QR")
    );
    if (saveBtn && !saveBtn.dataset.evExtraBound) {
      saveBtn.dataset.evExtraBound = "1";
      saveBtn.addEventListener("click", () => {
        saveExtraConfig();
      });
    }

    const grids = Array.from(modal.querySelectorAll("div")).filter(el => {
      const kids = el.children;
      if (kids.length < 3) return false;
      const t = el.textContent || "";
      return t.includes("Binance Pay") && t.includes("Pago Móvil") && t.includes("Zelle");
    });
    const grid = grids.sort((a, b) => a.children.length - b.children.length)[0];
    if (!grid) return;

    [
      { key: "binance", kw: "binance pay" },
      { key: "pagomovil", kw: "pago móvil" },
      { key: "zelle", kw: "zelle" }
    ].forEach(item => {
      const card = findMethodCard(grid, item.kw);
      if (!card || card.querySelector("#ev-vis-" + item.key)) return;
      const wrap = document.createElement("div");
      wrap.innerHTML = makeToggleHtml(item.key, !!extraCfg.visibility[item.key]);
      card.insertBefore(wrap.firstElementChild, card.children[1] || card.firstChild);
    });

    grid.style.gridTemplateColumns = "repeat(auto-fit, minmax(220px, 1fr))";

    if (!document.getElementById("ev-card-zinli")) {
      const zinliCard = document.createElement("div");
      zinliCard.id = "ev-card-zinli";
      zinliCard.style.cssText = "border:1px solid #d7e2df;border-radius:1rem;padding:0.9rem;background:#ffffff;display:flex;flex-direction:column;gap:0.45rem;";
      zinliCard.innerHTML = `
        <div style="font-size:0.92rem;font-weight:900;color:#6c2bd9;">💜 Zinli</div>
        ${makeToggleHtml("zinli", !!extraCfg.visibility.zinli)}
        <label style="font-size:0.68rem;font-weight:800;color:#3d585b;text-transform:uppercase;">Correo / Teléfono</label>
        <input id="ev-zinli-email" type="text" value="${esc(extraCfg.zinli.email)}" placeholder="correo@zinli.com" style="width:100%;padding:0.48rem 0.65rem;border:1px solid #cfdcd9;border-radius:0.6rem;font-size:0.8rem;" />
        <label style="font-size:0.68rem;font-weight:800;color:#3d585b;text-transform:uppercase;">Titular</label>
        <input id="ev-zinli-holder" type="text" value="${esc(extraCfg.zinli.holder)}" placeholder="Nombre del titular" style="width:100%;padding:0.48rem 0.65rem;border:1px solid #cfdcd9;border-radius:0.6rem;font-size:0.8rem;" />
        <label style="font-size:0.68rem;font-weight:800;color:#3d585b;text-transform:uppercase;">Nota opcional</label>
        <input id="ev-zinli-note" type="text" value="${esc(extraCfg.zinli.note)}" placeholder="Ej. Enviar comprobante" style="width:100%;padding:0.48rem 0.65rem;border:1px solid #cfdcd9;border-radius:0.6rem;font-size:0.8rem;" />
        <label style="font-size:0.68rem;font-weight:800;color:#3d585b;text-transform:uppercase;">Subir QR Zinli</label>
        <input id="ev-zinli-qr-file" type="file" accept="image/*" style="font-size:0.74rem;" />
        <img id="ev-zinli-qr-prev" src="${esc(extraCfg.zinli.qr)}" style="max-width:120px;border-radius:0.6rem;border:1px solid #d5e2de;margin-top:0.25rem;display:${extraCfg.zinli.qr ? "block" : "none"};" />
      `;
      grid.appendChild(zinliCard);
      zinliCard.querySelector("#ev-zinli-qr-file").addEventListener("change", function () {
        readQrFile(this, "zinli", "ev-zinli-qr-prev");
      });
    }

    if (!document.getElementById("ev-card-paypal")) {
      const ppCard = document.createElement("div");
      ppCard.id = "ev-card-paypal";
      ppCard.style.cssText = "border:1px solid #d7e2df;border-radius:1rem;padding:0.9rem;background:#ffffff;display:flex;flex-direction:column;gap:0.45rem;";
      ppCard.innerHTML = `
        <div style="font-size:0.92rem;font-weight:900;color:#0070ba;">💙 PayPal</div>
        ${makeToggleHtml("paypal", !!extraCfg.visibility.paypal)}
        <label style="font-size:0.68rem;font-weight:800;color:#3d585b;text-transform:uppercase;">Correo PayPal</label>
        <input id="ev-paypal-email" type="text" value="${esc(extraCfg.paypal.email)}" placeholder="correo@paypal.com" style="width:100%;padding:0.48rem 0.65rem;border:1px solid #cfdcd9;border-radius:0.6rem;font-size:0.8rem;" />
        <label style="font-size:0.68rem;font-weight:800;color:#3d585b;text-transform:uppercase;">Titular</label>
        <input id="ev-paypal-holder" type="text" value="${esc(extraCfg.paypal.holder)}" placeholder="Nombre del titular" style="width:100%;padding:0.48rem 0.65rem;border:1px solid #cfdcd9;border-radius:0.6rem;font-size:0.8rem;" />
        <label style="font-size:0.68rem;font-weight:800;color:#3d585b;text-transform:uppercase;">Link PayPal.me (opcional)</label>
        <input id="ev-paypal-link" type="text" value="${esc(extraCfg.paypal.link)}" placeholder="https://paypal.me/tuusuario" style="width:100%;padding:0.48rem 0.65rem;border:1px solid #cfdcd9;border-radius:0.6rem;font-size:0.8rem;" />
        <label style="font-size:0.68rem;font-weight:800;color:#3d585b;text-transform:uppercase;">Subir QR PayPal</label>
        <input id="ev-paypal-qr-file" type="file" accept="image/*" style="font-size:0.74rem;" />
        <img id="ev-paypal-qr-prev" src="${esc(extraCfg.paypal.qr)}" style="max-width:120px;border-radius:0.6rem;border:1px solid #d5e2de;margin-top:0.25rem;display:${extraCfg.paypal.qr ? "block" : "none"};" />
      `;
      grid.appendChild(ppCard);
      ppCard.querySelector("#ev-paypal-qr-file").addEventListener("change", function () {
        readQrFile(this, "paypal", "ev-paypal-qr-prev");
      });
    }
  }

  function applyParticipantVisibility() {
    if (isCoachView() || !loaded) return;
    const vis = extraCfg.visibility;

    // Buscar ÚNICAMENTE dentro del modal "Renovar Suscripción y Métodos de Pago"
    const stuHeading = Array.from(document.querySelectorAll("h1, h2, h3, div")).find(el =>
      (el.textContent || "").includes("Renovar Suscripción y Métodos de Pago") && el.children.length <= 2
    );
    if (!stuHeading) return;
    const modal = stuHeading.closest("div.bg-white, div.rounded-2xl, div.rounded-3xl, div[role='dialog']") || stuHeading.parentElement?.parentElement;
    if (!modal) return;

    const candidates = Array.from(modal.querySelectorAll("div")).filter(el => {
      const kids = Array.from(el.children);
      if (kids.length < 3 || kids.length > 6) return false;
      const t = (el.textContent || "").toLowerCase();
      return t.includes("binance") && (t.includes("pago móvil") || t.includes("pago movil")) && t.includes("zelle");
    });

    const grid = candidates.sort((a, b) => a.querySelectorAll("*").length - b.querySelectorAll("*").length)[0];
    if (grid) {
      grid.style.gridTemplateColumns = "repeat(auto-fit, minmax(220px, 1fr))";

      [
        { key: "binance", kw: "binance" },
        { key: "pagomovil", kw: "pago móvil" },
        { key: "zelle", kw: "zelle" }
      ].forEach(item => {
        const card = findMethodCard(grid, item.kw);
        if (card) card.style.display = vis[item.key] ? "" : "none";
      });

      const hasZinli = extraCfg.zinli.email || extraCfg.zinli.holder || extraCfg.zinli.note || extraCfg.zinli.qr;
      const zHtml = `
        <div style="font-weight:900;color:#6c2bd9;margin-bottom:0.35rem;">💜 Zinli</div>
        ${extraCfg.zinli.email ? `<div><strong>Correo/Tel:</strong> ${esc(extraCfg.zinli.email)}</div>` : ""}
        ${extraCfg.zinli.holder ? `<div><strong>Titular:</strong> ${esc(extraCfg.zinli.holder)}</div>` : ""}
        ${extraCfg.zinli.note ? `<div style="color:#5b7477;font-size:0.74rem;margin-top:0.2rem;">${esc(extraCfg.zinli.note)}</div>` : ""}
        ${extraCfg.zinli.qr ? `<img src="${esc(extraCfg.zinli.qr)}" style="max-width:130px;border-radius:0.55rem;border:1px solid #d5e2de;margin-top:0.45rem;" />` : ""}
        ${!hasZinli ? `<div style="color:#64748b;font-size:0.76rem;">Sin datos ni QR cargados aún.</div>` : ""}
      `;
      let zBox = grid.querySelector(".ev-stu-zinli-card");
      if (vis.zinli) {
        if (!zBox) {
          zBox = document.createElement("div");
          zBox.className = "ev-stu-zinli-card";
          zBox.style.cssText = "border:1px solid #d7e2df;border-radius:1rem;padding:0.85rem;background:#ffffff;font-size:0.8rem;color:#1c363e;";
          grid.appendChild(zBox);
        }
        if (zBox.dataset.evSig !== zHtml) {
          zBox.dataset.evSig = zHtml;
          zBox.innerHTML = zHtml;
        }
      } else if (zBox) {
        zBox.remove();
      }

      const hasPp = extraCfg.paypal.email || extraCfg.paypal.holder || extraCfg.paypal.link || extraCfg.paypal.qr;
      const pHtml = `
        <div style="font-weight:900;color:#0070ba;margin-bottom:0.35rem;">💙 PayPal</div>
        ${extraCfg.paypal.email ? `<div><strong>Correo:</strong> ${esc(extraCfg.paypal.email)}</div>` : ""}
        ${extraCfg.paypal.holder ? `<div><strong>Titular:</strong> ${esc(extraCfg.paypal.holder)}</div>` : ""}
        ${extraCfg.paypal.link ? `<div style="margin-top:0.25rem;"><a href="${esc(extraCfg.paypal.link)}" target="_blank" rel="noopener" style="color:#0070ba;font-weight:800;text-decoration:underline;">Ir a PayPal.me →</a></div>` : ""}
        ${extraCfg.paypal.qr ? `<img src="${esc(extraCfg.paypal.qr)}" style="max-width:130px;border-radius:0.55rem;border:1px solid #d5e2de;margin-top:0.45rem;" />` : ""}
        ${!hasPp ? `<div style="color:#64748b;font-size:0.76rem;">Sin datos ni QR cargados aún.</div>` : ""}
      `;
      let pBox = grid.querySelector(".ev-stu-paypal-card");
      if (vis.paypal) {
        if (!pBox) {
          pBox = document.createElement("div");
          pBox.className = "ev-stu-paypal-card";
          pBox.style.cssText = "border:1px solid #d7e2df;border-radius:1rem;padding:0.85rem;background:#ffffff;font-size:0.8rem;color:#1c363e;";
          grid.appendChild(pBox);
        }
        if (pBox.dataset.evSig !== pHtml) {
          pBox.dataset.evSig = pHtml;
          pBox.innerHTML = pHtml;
        }
      } else if (pBox) {
        pBox.remove();
      }
    }

    modal.querySelectorAll("select").forEach(sel => {
      const textAll = (sel.textContent || "").toLowerCase();
      if (!(textAll.includes("binance") && textAll.includes("zelle"))) return;
      Array.from(sel.options).forEach(opt => {
        const t = (opt.textContent || "").toLowerCase();
        if (t.includes("binance")) opt.hidden = !vis.binance;
        if (t.includes("pago móvil") || t.includes("pago movil")) opt.hidden = !vis.pagomovil;
        if (t.includes("zelle")) opt.hidden = !vis.zelle;
        if (t.includes("zinli")) opt.hidden = !vis.zinli;
        if (t.includes("paypal")) opt.hidden = !vis.paypal;
      });
      if (vis.zinli && !Array.from(sel.options).some(o => o.value === "Zinli")) {
        const o = document.createElement("option");
        o.value = "Zinli";
        o.textContent = "Zinli";
        sel.appendChild(o);
      }
      if (vis.paypal && !Array.from(sel.options).some(o => o.value === "PayPal")) {
        const o = document.createElement("option");
        o.value = "PayPal";
        o.textContent = "PayPal";
        sel.appendChild(o);
      }
    });
  }

  function runSafe() {
    if (isApplying) return;
    isApplying = true;
    try {
      enhanceAdminModal();
      applyParticipantVisibility();
    } finally {
      isApplying = false;
    }
  }

  function scheduleRun() {
    clearTimeout(applyTimer);
    applyTimer = setTimeout(runSafe, 180);
  }

  document.addEventListener("DOMContentLoaded", () => {
    loadExtraConfig();
    const obs = new MutationObserver(() => {
      if (!isApplying) scheduleRun();
    });
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();
