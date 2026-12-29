(function () {
  const BAR_COLORS = [
    "#1d6f8a", "#2e7d6f", "#e8a855", "#d66871",
    "#6c5ce7", "#00a896", "#f28482", "#3f7eb3",
    "#8ac926", "#ff9f1c", "#9b5de5", "#00bbf9"
  ];
  function styleWheelCharts() {
    if (typeof Chart === "undefined") return;
    const barCanvas = document.getElementById("wheelBarChart");
    if (barCanvas) {
      const ch = Chart.getChart(barCanvas);
      if (ch && ch.data && ch.data.datasets && ch.data.datasets[0]) {
        const n = (ch.data.labels || []).length || 8;
        ch.data.datasets[0].backgroundColor = Array.from({ length: n }, (_, i) => BAR_COLORS[i % BAR_COLORS.length]);
        ch.data.datasets[0].borderRadius = 6;
        ch.update("none");
      }
    }
    ["wheelRadarChart", "dashRadarChart"].forEach(id => {
      const cv = document.getElementById(id);
      if (!cv) return;
      const ch = Chart.getChart(cv);
      if (ch && ch.options && ch.options.scales && ch.options.scales.r) {
        ch.options.scales.r.pointLabels = {
          ...(ch.options.scales.r.pointLabels || {}),
          color: "#13282c",
          font: { size: 11, weight: "700" }
        };
        ch.options.scales.r.ticks = {
          ...(ch.options.scales.r.ticks || {}),
          color: "#2b4447",
          backdropColor: "rgba(255,255,255,0.85)"
        };
        ch.update("none");
      }
    });
  }
  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(styleWheelCharts, 550);
    setTimeout(styleWheelCharts, 1400);
    document.addEventListener("click", (e) => {
      if (e.target.closest('[data-tab="wheel"]') || e.target.closest('aside button')) {
        setTimeout(styleWheelCharts, 180);
      }
    });
    document.addEventListener("input", (e) => {
      if (e.target && e.target.type === "range") setTimeout(styleWheelCharts, 120);
    });
  });
})();
