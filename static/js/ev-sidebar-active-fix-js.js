(function () {
  const ACTIVE_CLS = [
    "bg-amber-400", "bg-amber-500", "text-slate-950", "text-slate-900",
    "font-extrabold", "active", "bg-amber-300"
  ];

  function clearOtherActiveButtons(clickedBtn) {
    const sidebar = document.querySelector("aside");
    if (!sidebar) return;
    const btns = Array.from(sidebar.querySelectorAll("button"));
    btns.forEach(b => {
      if (b === clickedBtn) return;
      if (b.id === "nav-admin-dp-course" || b.id === "nav-admin-ss-course" || (b.id || "").startsWith("nav-admin-mc-")) return;
      if (b.id === "nav-softskills-btn" || b.id === "nav-rrhh-btn") {
        b.style.outline = "none";
        b.style.boxShadow = "none";
        return;
      }
      // Si es un botón de navegación normal del menú lateral
      const txt = (b.textContent || "").trim();
      if (!txt || txt === "✓") return;
      if (b.dataset.tab || b.getAttribute("onclick")?.includes("showTab")) {
        ACTIVE_CLS.forEach(c => b.classList.remove(c));
        b.style.background = "";
        b.style.color = "";
      }
    });
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("aside button");
    if (!btn) return;
    const txt = (btn.textContent || "").trim();
    if (!txt || txt === "✓") return;
    if (btn.id === "nav-admin-dp-course" || btn.id === "nav-admin-ss-course" || (btn.id || "").startsWith("nav-admin-mc-")) return;
    if (btn.dataset.tab || btn.getAttribute("onclick")?.includes("showTab") || btn.id === "nav-softskills-btn" || btn.id === "nav-rrhh-btn") {
      setTimeout(() => clearOtherActiveButtons(btn), 40);
      setTimeout(() => clearOtherActiveButtons(btn), 160);
    }
  }, true);
})();
