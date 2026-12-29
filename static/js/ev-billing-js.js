(function () {
  let subInfoCache = null;

  function isCoachView() {
    const txt = document.body.innerText || "";
    return txt.includes("Admin · Alumnos y Libros") || txt.includes("ADMINISTRADOR · COACH");
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function openQrZoom(src, title) {
    let bg = document.getElementById("ev-qr-zoom-bg");
    if (!bg) {
      bg = document.createElement("div");
      bg.id = "ev-qr-zoom-bg";
      bg.innerHTML = `<div style="background:#fff; padding:1rem; border-radius:1rem; max-width:92vw; max-height:92vh; text-align:center;">
        <div id="ev-qz-title" style="font-weight:900; font-size:0.9rem; color:#13282c; margin-bottom:0.5rem;"></div>
        <img id="ev-qz-img" src="" style="max-width:85vw; max-height:75vh; object-fit:contain; border-radius:0.65rem; display:block; margin:0 auto;">
        <button type="button" id="ev-qz-close" style="margin-top:0.65rem; padding:0.4rem 0.9rem; border-radius:0.6rem; border:1px solid #cddad6; background:#f4f8f7; font-weight:800; cursor:pointer;">Cerrar</button>
      </div>`;
      document.body.appendChild(bg);
      bg.addEventListener("click", (e) => { if (e.target === bg || e.target.id === "ev-qz-close") bg.classList.remove("open"); });
    }
    bg.querySelector("#ev-qz-title").textContent = title || "Código QR / Comprobante";
    bg.querySelector("#ev-qz-img").src = src;
    bg.classList.add("open");
  }

  function compressImageFile(file, maxW, cb) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const tmp = new Image();
      tmp.onload = () => {
        let w = tmp.width, h = tmp.height;
        if (w > maxW) {
          h = Math.round((h * maxW) / w);
          w = maxW;
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(tmp, 0, 0, w, h);
        cb(canvas.toDataURL("image/jpeg", 0.8));
      };
      tmp.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function buildPaymentCardsHtml(cfg) {
    const b = cfg.binance || {};
    const pm = cfg.pago_movil || {};
    const z = cfg.zelle || {};
    let html = "";

    if (b.enabled !== false) {
      html += `<div class="ev-pay-card">
        <strong style="color:#b47b00; font-size:0.86rem;">🟡 ${escapeHtml(b.label || "Binance Pay")}</strong>
        ${b.pay_id ? `<div><strong>Pay ID:</strong> ${escapeHtml(b.pay_id)}</div>` : ""}
        ${b.email ? `<div><strong>Correo:</strong> ${escapeHtml(b.email)}</div>` : ""}
        ${b.network ? `<div><strong>Red:</strong> ${escapeHtml(b.network)}</div>` : ""}
        ${b.notes ? `<div style="color:#5b7477; font-size:0.72rem;">${escapeHtml(b.notes)}</div>` : ""}
        ${b.qr_url ? `<img src="${escapeHtml(b.qr_url)}" class="ev-pay-qr ev-qr-click" data-title="QR Binance Pay" alt="QR Binance">` : `<div style="font-size:0.7rem; color:#627a7d;">Sin QR cargado aún.</div>`}
      </div>`;
    }

    if (pm.enabled !== false) {
      html += `<div class="ev-pay-card">
        <strong style="color:#1f6b5d; font-size:0.86rem;">📱 ${escapeHtml(pm.label || "Pago Móvil (Venezuela)")}</strong>
        ${pm.bank ? `<div><strong>Banco:</strong> ${escapeHtml(pm.bank)}</div>` : ""}
        ${pm.phone ? `<div><strong>Teléfono:</strong> ${escapeHtml(pm.phone)}</div>` : ""}
        ${pm.ci_rif ? `<div><strong>C.I. / RIF:</strong> ${escapeHtml(pm.ci_rif)}</div>` : ""}
        ${pm.notes ? `<div style="color:#5b7477; font-size:0.72rem;">${escapeHtml(pm.notes)}</div>` : ""}
        ${pm.qr_url ? `<img src="${escapeHtml(pm.qr_url)}" class="ev-pay-qr ev-qr-click" data-title="QR Pago Móvil" alt="QR Pago Móvil">` : `<div style="font-size:0.7rem; color:#627a7d;">Sin QR cargado aún.</div>`}
      </div>`;
    }

    if (z.enabled !== false) {
      html += `<div class="ev-pay-card">
        <strong style="color:#5b3da8; font-size:0.86rem;">💜 ${escapeHtml(z.label || "Zelle")}</strong>
        ${z.email ? `<div><strong>Correo / Teléfono:</strong> ${escapeHtml(z.email)}</div>` : ""}
        ${z.holder ? `<div><strong>Titular:</strong> ${escapeHtml(z.holder)}</div>` : ""}
        ${z.notes ? `<div style="color:#5b7477; font-size:0.72rem;">${escapeHtml(z.notes)}</div>` : ""}
        ${z.qr_url ? `<img src="${escapeHtml(z.qr_url)}" class="ev-pay-qr ev-qr-click" data-title="QR Zelle" alt="QR Zelle">` : `<div style="font-size:0.7rem; color:#627a7d;">Sin QR cargado aún.</div>`}
      </div>`;
    }

    return html || `<div style="font-size:0.8rem; color:#627a7d;">El administrador aún no ha configurado métodos de pago.</div>`;
  }

  // === VISTA PARTICIPANTE: BARRA SUPERIOR + MODAL DE RENOVACIÓN ===
  async function loadStudentSubscriptionBar() {
    if (isCoachView()) return;
    const main = document.querySelector("main");
    if (!main) return;
    try {
      const res = await fetch("/api/student/subscription-info");
      if (!res.ok) return;
      const data = await res.json();
      subInfoCache = data;
      const sub = data.subscription || {};
      const cfg = data.config || {};
      const priceTxt = `${cfg.subscription_price || "20"} ${cfg.currency_label || "USD"}`;
      const daysPlan = cfg.subscription_days || 30;

      let bar = document.getElementById("ev-sub-topbar");
      if (!bar) {
        bar = document.createElement("div");
        bar.id = "ev-sub-topbar";
        main.insertBefore(bar, main.firstChild);
      }

      bar.className = "";
      let statusHtml = "";
      if (!sub.is_active || (sub.days_left !== null && sub.days_left < 0)) {
        bar.className = "expired";
        statusHtml = `<strong>⚠️ Tu suscripción ha vencido</strong>${sub.expires_at ? ` (Venció el ${escapeHtml(sub.expires_at)})` : ""} · Renueva para continuar con tus sesiones y herramientas.`;
      } else if (sub.days_left !== null && sub.days_left <= 7) {
        bar.className = "expiring";
        statusHtml = `<strong>⏳ Te quedan ${sub.days_left} día(s) de suscripción</strong> (Vence: ${escapeHtml(sub.expires_at)}).`;
      } else if (sub.days_left !== null) {
        statusHtml = `<strong>✅ Suscripción activa:</strong> te quedan <strong>${sub.days_left} días</strong> (Vence: ${escapeHtml(sub.expires_at)}).`;
      } else {
        statusHtml = `<strong>✅ Suscripción activa</strong>`;
      }

      bar.innerHTML = `
        <div>${statusHtml}</div>
        <button type="button" id="ev-btn-renew-sub"
                style="padding:0.42rem 0.9rem; border-radius:0.65rem; border:none; background:#13282c; color:#ffffff; font-size:0.76rem; font-weight:800; cursor:pointer;">
          💳 Renovar Suscripción (${escapeHtml(priceTxt)} / ${daysPlan} días)
        </button>
      `;
      bar.querySelector("#ev-btn-renew-sub").addEventListener("click", openStudentRenewalModal);

      injectExtraSessionCostButton(cfg);
    } catch (e) {}
  }

  function injectExtraSessionCostButton(cfg) {
    if (document.getElementById("ev-btn-view-pay-methods")) return;
    const payLabel = Array.from(document.querySelectorAll("main div, main p")).find(el =>
      (el.textContent || "").includes("Ya utilizaste tus 3 sesiones gratuitas") && el.children.length <= 2
    );
    if (!payLabel) return;
    const wrap = document.createElement("div");
    wrap.style.cssText = "display:flex; flex-wrap:wrap; align-items:center; gap:0.5rem; margin-top:0.45rem;";
    wrap.innerHTML = `
      <span style="font-size:0.73rem; font-weight:800; color:#8c5f0b; background:#fef4dc; border:1px solid #f0ca7d; border-radius:0.5rem; padding:0.22rem 0.55rem;">
        Costo sesión adicional: ${escapeHtml(cfg.extra_session_price || "15")} ${escapeHtml(cfg.currency_label || "USD")}
      </span>
      <button type="button" id="ev-btn-view-pay-methods"
              style="font-size:0.72rem; font-weight:800; color:#1f6b5d; background:#e8f5f1; border:1px solid #b8dbd2; border-radius:0.5rem; padding:0.24rem 0.6rem; cursor:pointer;">
        📲 Ver Binance / Pago Móvil / Zelle y QR
      </button>
    `;
    payLabel.appendChild(wrap);
    wrap.querySelector("#ev-btn-view-pay-methods").addEventListener("click", openStudentRenewalModal);
  }

  function openStudentRenewalModal() {
    if (!subInfoCache) return;
    const cfg = subInfoCache.config || {};
    const myPays = subInfoCache.my_payments || [];
    const priceTxt = `${cfg.subscription_price || "20"} ${cfg.currency_label || "USD"}`;
    const extraTxt = `${cfg.extra_session_price || "15"} ${cfg.currency_label || "USD"}`;

    let bg = document.getElementById("ev-stu-renew-bg");
    if (!bg) {
      bg = document.createElement("div");
      bg.id = "ev-stu-renew-bg";
      bg.className = "ev-bill-bg";
      bg.innerHTML = `<div class="ev-bill-modal" id="ev-stu-renew-box"></div>`;
      document.body.appendChild(bg);
      bg.addEventListener("click", (e) => { if (e.target === bg) bg.classList.remove("open"); });
    }

    const box = document.getElementById("ev-stu-renew-box");
    const histHtml = myPays.length
      ? myPays.map(p => `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; background:#f8fbfa; border:1px solid #d5dfdc; border-radius:0.65rem; padding:0.45rem 0.7rem; font-size:0.74rem;">
            <div><strong>${escapeHtml(p.method)}</strong> · Ref: ${escapeHtml(p.reference)} · ${escapeHtml(p.amount)} <span style="color:#627a7d;">(${escapeHtml(p.created_at)})</span></div>
            <span style="font-weight:800; padding:0.15rem 0.5rem; border-radius:999px; font-size:0.68rem; background:${p.status === "approved" ? "#e3f5ee" : p.status === "rejected" ? "#fbecee" : "#fef4dc"}; color:${p.status === "approved" ? "#1f6b5d" : p.status === "rejected" ? "#b63d48" : "#8c5f0b"};">
              ${p.status === "approved" ? "✅ Aprobado" : p.status === "rejected" ? "❌ Rechazado" : "⏳ En validación"}
            </span>
          </div>`).join("")
      : `<div style="font-size:0.75rem; color:#627a7d;">Aún no has enviado comprobantes de renovación.</div>`;

    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e1eae7; padding-bottom:0.75rem;">
        <div>
          <h3 style="margin:0; font-size:1.15rem; font-weight:900;">💳 Renovar Suscripción y Métodos de Pago</h3>
          <div style="font-size:0.76rem; color:#5b7477;">
            Renovación: <strong>${escapeHtml(priceTxt)} (${cfg.subscription_days || 30} días)</strong> · Sesión adicional: <strong>${escapeHtml(extraTxt)}</strong>
          </div>
        </div>
        <button type="button" id="ev-sr-close" style="background:#f1f5f4; border:1px solid #cddad6; border-radius:0.6rem; padding:0.35rem 0.7rem; font-weight:800; cursor:pointer;">✕ Cerrar</button>
      </div>

      <div class="ev-pay-grid">${buildPaymentCardsHtml(cfg)}</div>
      <div style="font-size:0.7rem; color:#627a7d; margin-top:-0.4rem; margin-bottom:0.75rem;">Haz clic en cualquier código QR para ampliarlo y escanearlo más fácil.</div>

      <form id="ev-sr-form" style="background:#f4f8f7; border:1px solid #d5dfdc; border-radius:0.9rem; padding:0.9rem; display:flex; flex-direction:column; gap:0.65rem;">
        <strong style="font-size:0.84rem;">Enviar comprobante para renovar mi suscripción</strong>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:0.6rem;">
          <div>
            <label class="ev-blbl">Método de pago *</label>
            <select id="ev-sr-method" class="ev-bfield">
              <option value="Binance Pay">Binance Pay</option>
              <option value="Pago Móvil (Venezuela)">Pago Móvil (Venezuela)</option>
              <option value="Zelle">Zelle</option>
            </select>
          </div>
          <div>
            <label class="ev-blbl">Número de referencia *</label>
            <input id="ev-sr-ref" class="ev-bfield" placeholder="Ej. #482910" required>
          </div>
          <div>
            <label class="ev-blbl">Monto pagado</label>
            <input id="ev-sr-amount" class="ev-bfield" value="${escapeHtml(priceTxt)}">
          </div>
          <div>
            <label class="ev-blbl">Captura del pago (opcional)</label>
            <input type="file" id="ev-sr-proof" class="ev-bfield" accept="image/*" style="padding:0.32rem;">
            <input type="hidden" id="ev-sr-proof-data" value="">
          </div>
        </div>
        <div style="display:flex; justify-content:flex-end;">
          <button type="submit" id="ev-sr-submit" style="padding:0.48rem 1.1rem; border-radius:0.65rem; border:none; background:#2e7d6f; color:#fff; font-weight:800; font-size:0.8rem; cursor:pointer;">📤 Enviar comprobante de renovación</button>
        </div>
      </form>

      <div style="margin-top:0.9rem;">
        <strong style="font-size:0.8rem; color:#13282c;">Tus últimos reportes de pago</strong>
        <div style="display:flex; flex-direction:column; gap:0.4rem; margin-top:0.4rem;">${histHtml}</div>
      </div>
    `;

    box.querySelector("#ev-sr-close").addEventListener("click", () => bg.classList.remove("open"));
    box.querySelectorAll(".ev-qr-click").forEach(img => {
      img.addEventListener("click", () => openQrZoom(img.src, img.dataset.title));
    });
    const pf = box.querySelector("#ev-sr-proof");
    const pd = box.querySelector("#ev-sr-proof-data");
    pf.addEventListener("change", () => {
      if (pf.files && pf.files[0]) compressImageFile(pf.files[0], 900, (d) => { pd.value = d; });
    });

    box.querySelector("#ev-sr-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = box.querySelector("#ev-sr-submit");
      btn.disabled = true;
      btn.textContent = "Enviando...";
      try {
        const res = await fetch("/api/student/submit-subscription-payment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            method: box.querySelector("#ev-sr-method").value,
            reference: box.querySelector("#ev-sr-ref").value.trim(),
            amount: box.querySelector("#ev-sr-amount").value.trim(),
            proof_url: pd.value.trim()
          })
        });
        const data = await res.json();
        if (res.ok) {
          alert("✅ Comprobante enviado. El administrador lo validará para renovar tu suscripción.");
          await loadStudentSubscriptionBar();
          openStudentRenewalModal();
        } else {
          alert(data.error || "No se pudo enviar el comprobante.");
        }
      } finally {
        btn.disabled = false;
        btn.textContent = "📤 Enviar comprobante de renovación";
      }
    });

    bg.classList.add("open");
  }

  // === PANEL ADMINISTRADOR: CONFIGURAR COSTOS, MÉTODOS, QR Y VALIDAR PAGOS ===
  let adminBillingData = { config: {}, payments: [] };

  function ensureAdminBillingModal() {
    if (document.getElementById("ev-adm-bill-bg")) return;
    const bg = document.createElement("div");
    bg.id = "ev-adm-bill-bg";
    bg.className = "ev-bill-bg";
    bg.innerHTML = `<div class="ev-bill-modal" id="ev-adm-bill-box"></div>`;
    document.body.appendChild(bg);
    bg.addEventListener("click", (e) => { if (e.target === bg) bg.classList.remove("open"); });
  }

  async function openAdminBillingModal(initialTab) {
    ensureAdminBillingModal();
    const bg = document.getElementById("ev-adm-bill-bg");
    const box = document.getElementById("ev-adm-bill-box");
    bg.classList.add("open");
    box.innerHTML = `<div style="padding:1.5rem; text-align:center; color:#5b7477; font-weight:700;">Cargando pagos y configuración...</div>`;
    const res = await fetch("/api/coach/billing");
    const data = await res.json();
    if (!res.ok) {
      box.innerHTML = `<div style="padding:1rem; color:#b63d48;">${escapeHtml(data.error || "Error")}</div>`;
      return;
    }
    adminBillingData = data;
    renderAdminBillingModal(initialTab || "payments");
  }

  function renderAdminBillingModal(activeTab) {
    const bg = document.getElementById("ev-adm-bill-bg");
    const box = document.getElementById("ev-adm-bill-box");
    const cfg = adminBillingData.config || {};
    const b = cfg.binance || {};
    const pm = cfg.pago_movil || {};
    const z = cfg.zelle || {};
    const payments = adminBillingData.payments || [];
    const pendingCount = payments.filter(p => p.status === "pending").length;

    const payListHtml = payments.length
      ? payments.map(p => `
          <div style="border:1px solid #d5dfdc; border-radius:0.85rem; padding:0.8rem; background:#f8fbfa; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.65rem;">
            <div style="flex:1; min-width:220px; font-size:0.78rem;">
              <div style="font-weight:900; color:#13282c;">${escapeHtml(p.user_name)} <span style="font-weight:600; color:#627a7d;">(${escapeHtml(p.user_email)})</span></div>
              <div><strong>${escapeHtml(p.method)}</strong> · Ref: <strong>${escapeHtml(p.reference)}</strong> · Monto: <strong>${escapeHtml(p.amount)}</strong></div>
              <div style="font-size:0.7rem; color:#627a7d;">Enviado: ${escapeHtml(p.created_at)} ${p.new_expires_at ? `· Renovado hasta: ${escapeHtml(p.new_expires_at)}` : ""}</div>
            </div>
            <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.4rem;">
              ${p.proof_url ? `<button type="button" class="ev-adm-proof-btn" data-src="${escapeHtml(p.proof_url)}" style="padding:0.28rem 0.6rem; border-radius:0.5rem; border:1px solid #c3d8e4; background:#eef4f8; color:#2b5c74; font-size:0.72rem; font-weight:700; cursor:pointer;">🖼 Ver captura</button>` : ""}
              ${p.status === "pending"
                ? `<button type="button" class="ev-adm-act" data-id="${p.id}" data-act="approve" data-days="${cfg.subscription_days || 30}" style="padding:0.3rem 0.65rem; border-radius:0.5rem; border:none; background:#2e7d6f; color:#fff; font-size:0.72rem; font-weight:800; cursor:pointer;">✅ Aprobar (+${cfg.subscription_days || 30}d)</button>
                   <button type="button" class="ev-adm-act" data-id="${p.id}" data-act="approve" data-days="365" style="padding:0.3rem 0.65rem; border-radius:0.5rem; border:none; background:#1e4d6b; color:#fff; font-size:0.72rem; font-weight:800; cursor:pointer;">+1 Año</button>
                   <button type="button" class="ev-adm-act" data-id="${p.id}" data-act="reject" style="padding:0.3rem 0.6rem; border-radius:0.5rem; border:1px solid #eabec2; background:#fbecee; color:#c44550; font-size:0.72rem; font-weight:700; cursor:pointer;">Rechazar</button>`
                : `<span style="font-weight:800; font-size:0.7rem; padding:0.2rem 0.55rem; border-radius:999px; background:${p.status === "approved" ? "#e3f5ee" : "#fbecee"}; color:${p.status === "approved" ? "#1f6b5d" : "#b63d48"};">${p.status === "approved" ? "✅ Aprobado" : "❌ Rechazado"}</span>`
              }
              <button type="button" class="ev-adm-act" data-id="${p.id}" data-act="delete" style="padding:0.28rem 0.5rem; border-radius:0.5rem; border:1px solid #cddad6; background:#fff; color:#5b7477; font-size:0.72rem; cursor:pointer;">🗑</button>
            </div>
          </div>`).join("")
      : `<div style="text-align:center; padding:1rem; font-size:0.8rem; color:#627a7d;">No hay comprobantes de renovación registrados todavía.</div>`;

    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e1eae7; padding-bottom:0.75rem; margin-bottom:0.85rem;">
        <div>
          <h3 style="margin:0; font-size:1.15rem; font-weight:900;">💳 Pagos, Suscripciones y Códigos QR</h3>
          <div style="font-size:0.75rem; color:#5b7477;">Configura costos, Binance, Pago Móvil y Zelle; valida comprobantes para renovar automáticamente.</div>
        </div>
        <button type="button" id="ev-ab-close" style="background:#f1f5f4; border:1px solid #cddad6; border-radius:0.6rem; padding:0.35rem 0.7rem; font-weight:800; cursor:pointer;">✕ Cerrar</button>
      </div>

      <div style="display:flex; gap:0.5rem; margin-bottom:0.9rem;">
        <button type="button" class="ev-btab ${activeTab === "payments" ? "active" : ""}" id="ev-btab-pay">📋 Pagos por validar (${pendingCount})</button>
        <button type="button" class="ev-btab ${activeTab === "config" ? "active" : ""}" id="ev-btab-cfg">⚙️ Costos, Métodos y QR</button>
      </div>

      <div id="ev-ab-panel-pay" style="display:${activeTab === "payments" ? "flex" : "none"}; flex-direction:column; gap:0.55rem;">
        ${payListHtml}
      </div>

      <form id="ev-ab-panel-cfg" style="display:${activeTab === "config" ? "flex" : "none"}; flex-direction:column; gap:0.85rem;">
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:0.65rem; background:#f4f8f7; padding:0.85rem; border-radius:0.85rem; border:1px solid #d5dfdc;">
          <div><label class="ev-blbl">Costo renovación suscripción</label><input id="cfg-sub-price" class="ev-bfield" value="${escapeHtml(cfg.subscription_price || "20")}"></div>
          <div><label class="ev-blbl">Días por renovación</label><input type="number" id="cfg-sub-days" class="ev-bfield" value="${escapeHtml(cfg.subscription_days || 30)}"></div>
          <div><label class="ev-blbl">Costo sesión adicional</label><input id="cfg-ext-price" class="ev-bfield" value="${escapeHtml(cfg.extra_session_price || "15")}"></div>
          <div><label class="ev-blbl">Moneda</label><input id="cfg-currency" class="ev-bfield" value="${escapeHtml(cfg.currency_label || "USD")}"></div>
        </div>

        <div class="ev-pay-grid">
          <div class="ev-pay-card">
            <strong style="color:#b47b00;">🟡 Binance Pay</strong>
            <label class="ev-blbl">Pay ID</label><input id="cfg-b-id" class="ev-bfield" value="${escapeHtml(b.pay_id || "")}">
            <label class="ev-blbl">Correo</label><input id="cfg-b-email" class="ev-bfield" value="${escapeHtml(b.email || "")}">
            <label class="ev-blbl">Red</label><input id="cfg-b-net" class="ev-bfield" value="${escapeHtml(b.network || "USDT (TRC20 / Binance Pay)")}">
            <label class="ev-blbl">Subir QR Binance</label><input type="file" id="cfg-b-qr-file" class="ev-bfield" accept="image/*">
            <input type="hidden" id="cfg-b-qr" value="${escapeHtml(b.qr_url || "")}">
            ${b.qr_url ? `<img id="cfg-b-qr-prev" src="${escapeHtml(b.qr_url)}" class="ev-pay-qr">` : `<img id="cfg-b-qr-prev" src="" class="ev-pay-qr" style="display:none;">`}
          </div>

          <div class="ev-pay-card">
            <strong style="color:#1f6b5d;">📱 Pago Móvil (Venezuela)</strong>
            <label class="ev-blbl">Banco</label><input id="cfg-pm-bank" class="ev-bfield" value="${escapeHtml(pm.bank || "")}">
            <label class="ev-blbl">Teléfono</label><input id="cfg-pm-phone" class="ev-bfield" value="${escapeHtml(pm.phone || "")}">
            <label class="ev-blbl">C.I. / RIF</label><input id="cfg-pm-ci" class="ev-bfield" value="${escapeHtml(pm.ci_rif || "")}">
            <label class="ev-blbl">Subir QR Pago Móvil</label><input type="file" id="cfg-pm-qr-file" class="ev-bfield" accept="image/*">
            <input type="hidden" id="cfg-pm-qr" value="${escapeHtml(pm.qr_url || "")}">
            ${pm.qr_url ? `<img id="cfg-pm-qr-prev" src="${escapeHtml(pm.qr_url)}" class="ev-pay-qr">` : `<img id="cfg-pm-qr-prev" src="" class="ev-pay-qr" style="display:none;">`}
          </div>

          <div class="ev-pay-card">
            <strong style="color:#5b3da8;">💜 Zelle</strong>
            <label class="ev-blbl">Correo / Teléfono</label><input id="cfg-z-email" class="ev-bfield" value="${escapeHtml(z.email || "")}">
            <label class="ev-blbl">Titular</label><input id="cfg-z-holder" class="ev-bfield" value="${escapeHtml(z.holder || "")}">
            <label class="ev-blbl">Nota opcional</label><input id="cfg-z-notes" class="ev-bfield" value="${escapeHtml(z.notes || "")}">
            <label class="ev-blbl">Subir QR Zelle</label><input type="file" id="cfg-z-qr-file" class="ev-bfield" accept="image/*">
            <input type="hidden" id="cfg-z-qr" value="${escapeHtml(z.qr_url || "")}">
            ${z.qr_url ? `<img id="cfg-z-qr-prev" src="${escapeHtml(z.qr_url)}" class="ev-pay-qr">` : `<img id="cfg-z-qr-prev" src="" class="ev-pay-qr" style="display:none;">`}
          </div>
        </div>

        <div style="display:flex; justify-content:flex-end;">
          <button type="submit" id="cfg-save-btn" style="padding:0.5rem 1.2rem; border-radius:0.65rem; border:none; background:#2e7d6f; color:#fff; font-weight:800; font-size:0.82rem; cursor:pointer;">💾 Guardar Costos, Datos y QR</button>
        </div>
      </form>
    `;

    box.querySelector("#ev-ab-close").addEventListener("click", () => bg.classList.remove("open"));
    box.querySelector("#ev-btab-pay").addEventListener("click", () => renderAdminBillingModal("payments"));
    box.querySelector("#ev-btab-cfg").addEventListener("click", () => renderAdminBillingModal("config"));

    box.querySelectorAll(".ev-adm-proof-btn").forEach(btn => {
      btn.addEventListener("click", () => openQrZoom(btn.dataset.src, "Comprobante de pago"));
    });

    box.querySelectorAll(".ev-adm-act").forEach(btn => {
      btn.addEventListener("click", async () => {
        const act = btn.dataset.act;
        if (act === "delete" && !confirm("¿Eliminar este registro de pago?")) return;
        if (act === "reject" && !confirm("¿Rechazar este pago?")) return;
        const res = await fetch("/api/coach/billing/validate-payment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: btn.dataset.id, action: act, days: Number(btn.dataset.days || cfg.subscription_days || 30) })
        });
        const data = await res.json();
        if (res.ok) {
          adminBillingData.payments = data.payments || [];
          renderAdminBillingModal("payments");
          if (act === "approve") alert(`✅ Suscripción renovada hasta: ${data.new_expires_at || "actualizada"}`);
        } else {
          alert(data.error || "No se pudo procesar el pago.");
        }
      });
    });

    function bindQrInput(fileId, hiddenId, prevId) {
      const f = box.querySelector(fileId);
      const h = box.querySelector(hiddenId);
      const p = box.querySelector(prevId);
      f.addEventListener("change", () => {
        if (f.files && f.files[0]) {
          compressImageFile(f.files[0], 600, (d) => {
            h.value = d;
            p.src = d;
            p.style.display = "block";
          });
        }
      });
    }
    bindQrInput("#cfg-b-qr-file", "#cfg-b-qr", "#cfg-b-qr-prev");
    bindQrInput("#cfg-pm-qr-file", "#cfg-pm-qr", "#cfg-pm-qr-prev");
    bindQrInput("#cfg-z-qr-file", "#cfg-z-qr", "#cfg-z-qr-prev");

    box.querySelector("#ev-ab-panel-cfg").addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = box.querySelector("#cfg-save-btn");
      btn.disabled = true;
      btn.textContent = "Guardando...";
      const payload = {
        subscription_price: box.querySelector("#cfg-sub-price").value.trim(),
        subscription_days: Number(box.querySelector("#cfg-sub-days").value || 30),
        extra_session_price: box.querySelector("#cfg-ext-price").value.trim(),
        currency_label: box.querySelector("#cfg-currency").value.trim() || "USD",
        binance: {
          enabled: true,
          pay_id: box.querySelector("#cfg-b-id").value.trim(),
          email: box.querySelector("#cfg-b-email").value.trim(),
          network: box.querySelector("#cfg-b-net").value.trim(),
          qr_url: box.querySelector("#cfg-b-qr").value.trim()
        },
        pago_movil: {
          enabled: true,
          bank: box.querySelector("#cfg-pm-bank").value.trim(),
          phone: box.querySelector("#cfg-pm-phone").value.trim(),
          ci_rif: box.querySelector("#cfg-pm-ci").value.trim(),
          qr_url: box.querySelector("#cfg-pm-qr").value.trim()
        },
        zelle: {
          enabled: true,
          email: box.querySelector("#cfg-z-email").value.trim(),
          holder: box.querySelector("#cfg-z-holder").value.trim(),
          notes: box.querySelector("#cfg-z-notes").value.trim(),
          qr_url: box.querySelector("#cfg-z-qr").value.trim()
        }
      };
      try {
        const res = await fetch("/api/coach/billing/save-config", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (res.ok) {
          adminBillingData.config = data.config;
          alert("✅ Costos, métodos de pago y QR guardados correctamente.");
        } else {
          alert(data.error || "No se pudo guardar.");
        }
      } finally {
        btn.disabled = false;
        btn.textContent = "💾 Guardar Costos, Datos y QR";
      }
    });
  }

  function injectAdminSidebarButton() {
    if (!isCoachView() || document.getElementById("nav-admin-billing")) return;
    const sidebar = document.querySelector("aside");
    if (!sidebar) return;
    const refBtn = document.getElementById("nav-admin-analytics") ||
      document.getElementById("nav-admin-banners") ||
      Array.from(sidebar.querySelectorAll("button")).find(b => (b.textContent || "").includes("Admin · Alumnos y Libros"));
    if (!refBtn || !refBtn.parentElement) return;

    const btn = document.createElement("button");
    btn.id = "nav-admin-billing";
    btn.type = "button";
    btn.style.cssText = "width:100%; display:flex; align-items:center; gap:0.5rem; padding:0.5rem 0.75rem; border-radius:0.65rem; font-size:0.78rem; font-weight:700; color:#e6f4f1; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12); margin-top:0.3rem; cursor:pointer; text-align:left;";
    btn.innerHTML = `<span>💳</span><span>Pagos y Suscripciones</span>`;
    btn.addEventListener("mouseenter", () => { btn.style.background = "rgba(232,168,85,0.22)"; });
    btn.addEventListener("mouseleave", () => { btn.style.background = "rgba(255,255,255,0.06)"; });
    btn.addEventListener("click", () => openAdminBillingModal("payments"));

    refBtn.parentElement.insertBefore(btn, refBtn.nextSibling);
  }

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => {
      injectAdminSidebarButton();
      loadStudentSubscriptionBar();
    }, 350);
  });
})();
