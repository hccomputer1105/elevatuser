(function () {
  const COURSE_MAP = {
    "ev_dp_course_v1": "dp",
    "ev_ss_course_v1": "softskills",
    "ev_mc_org_v1": "org",
    "ev_mc_pareja_v1": "pareja",
    "ev_mc_constelaciones_v1": "constelaciones",
    "ev_mc_jovenes_v1": "jovenes",
    "ev_mc_pnl_v1": "pnl"
  };

  const timers = {};
  const origSetItem = localStorage.setItem.bind(localStorage);

  function pushDiff(slug, prevObj, nextObj) {
    const prevViewed = new Set(Array.isArray(prevObj.viewed) ? prevObj.viewed : []);
    const nextViewed = new Set(Array.isArray(nextObj.viewed) ? nextObj.viewed : []);
    const prevDone = new Set(Array.isArray(prevObj.completed) ? prevObj.completed : []);
    const nextDone = new Set(Array.isArray(nextObj.completed) ? nextObj.completed : []);
    const prevNotes = prevObj.notes || {};
    const nextNotes = nextObj.notes || {};

    const keys = new Set([
      ...prevViewed, ...nextViewed,
      ...prevDone, ...nextDone,
      ...Object.keys(prevNotes), ...Object.keys(nextNotes)
    ]);

    keys.forEach(lessonKey => {
      const vChanged = prevViewed.has(lessonKey) !== nextViewed.has(lessonKey);
      const dChanged = prevDone.has(lessonKey) !== nextDone.has(lessonKey);
      const nChanged = (prevNotes[lessonKey] || "") !== (nextNotes[lessonKey] || "");
      if (!vChanged && !dChanged && !nChanged) return;

      const tKey = slug + "::" + lessonKey;
      clearTimeout(timers[tKey]);
      timers[tKey] = setTimeout(() => {
        fetch("/api/course/progress/" + slug, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lesson_key: lessonKey,
            viewed: nextViewed.has(lessonKey),
            completed: nextDone.has(lessonKey),
            note: nextNotes[lessonKey] || ""
          })
        }).catch(() => {});
      }, nChanged && !vChanged && !dChanged ? 650 : 120);
    });
  }

  localStorage.setItem = function (key, value) {
    const slug = COURSE_MAP[key];
    let prevObj = null;
    if (slug) {
      try { prevObj = JSON.parse(localStorage.getItem(key) || "{}"); } catch (e) { prevObj = {}; }
    }
    origSetItem(key, value);
    if (slug) {
      try {
        const nextObj = JSON.parse(value || "{}");
        pushDiff(slug, prevObj || {}, nextObj);
      } catch (e) {}
    }
  };

  async function hydrateFromServer() {
    for (const [storeKey, slug] of Object.entries(COURSE_MAP)) {
      try {
        const res = await fetch("/api/course/progress/" + slug);
        if (!res.ok) continue;
        const data = await res.json();
        if (data.status !== "ok") continue;

        let cur = {};
        try { cur = JSON.parse(localStorage.getItem(storeKey) || "{}"); } catch (e) { cur = {}; }

        const mergedViewed = Array.from(new Set([...(cur.viewed || []), ...(data.viewed || [])]));
        const mergedDone = Array.from(new Set([...(cur.completed || []), ...(data.completed || [])]));
        const mergedNotes = Object.assign({}, cur.notes || {}, data.notes || {});

        origSetItem(storeKey, JSON.stringify({
          active: typeof cur.active === "number" ? cur.active : 0,
          open: cur.open !== false,
          viewed: mergedViewed,
          completed: mergedDone,
          notes: mergedNotes
        }));
      } catch (e) {}
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(hydrateFromServer, 200);
  });
})();
