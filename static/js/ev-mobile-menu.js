(function () {
  function isMobile() {
    return window.matchMedia("(max-width: 900px)").matches;
  }

  function closeMenu() {
    document.body.classList.remove("ev-mobile-menu-open");
  }

  function openMenu() {
    document.body.classList.add("ev-mobile-menu-open");
  }

  function toggleMenu() {
    if (document.body.classList.contains("ev-mobile-menu-open")) {
      closeMenu();
    } else {
      openMenu();
    }
  }

  function setupMobileMenu() {
    const aside = document.querySelector("aside");
    if (!aside) return;

    // 1. Barra superior fija (solo visible en <= 900px por CSS)
    if (!document.getElementById("ev-mobile-topbar")) {
      const bar = document.createElement("header");
      bar.id = "ev-mobile-topbar";
      bar.innerHTML = `
        <button type="button" id="ev-mobile-menu-btn" aria-label="Abrir menú">
          <span>☰</span><span>Menú</span>
        </button>
        <div id="ev-mobile-brand">ElevaTuVida</div>
        <div style="width:74px;"></div>
      `;
      document.body.insertBefore(bar, document.body.firstChild);
      bar.querySelector("#ev-mobile-menu-btn").addEventListener("click", toggleMenu);
    }

    // 2. Fondo oscuro detrás del menú abierto
    if (!document.getElementById("ev-mobile-backdrop")) {
      const bd = document.createElement("div");
      bd.id = "ev-mobile-backdrop";
      bd.addEventListener("click", closeMenu);
      document.body.appendChild(bd);
    }

    // 3. Botón de cerrar (✕) dentro del menú lateral en móvil
    if (!document.getElementById("ev-mobile-close-btn")) {
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.id = "ev-mobile-close-btn";
      closeBtn.setAttribute("aria-label", "Cerrar menú");
      closeBtn.textContent = "✕";
      closeBtn.addEventListener("click", closeMenu);
      aside.insertBefore(closeBtn, aside.firstChild);
    }

    // 4. Cerrar automáticamente el menú al tocar una opción de navegación en móvil
    aside.addEventListener("click", (e) => {
      if (!isMobile()) return;
      const target = e.target.closest("button, a");
      if (!target) return;
      if (target.id === "ev-mobile-close-btn") return;
      // No cerrar si es un acordeón/encabezado de sección desplegable
      const txt = (target.textContent || "").trim().toLowerCase();
      if (txt.includes("herramientas del administrador") || txt.includes("desarrollo de cursos")) return;
      setTimeout(closeMenu, 140);
    });

    window.addEventListener("resize", () => {
      if (!isMobile()) closeMenu();
    });
  }

  document.addEventListener("DOMContentLoaded", setupMobileMenu);
})();
