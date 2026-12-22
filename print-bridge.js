/* Adds no UI: hydrates an existing card page from completeAndPrint's saved snapshot. */
(function () {
  const KEY = 'sparsh.print.job.v1';
  const TTL_MS = 180000;

  const parseJson = (raw) => {
    try { return raw ? JSON.parse(raw) : null; } catch (_) { return null; }
  };

  const read = () => {
    let job = parseJson(sessionStorage.getItem(KEY));
    if (job) {
      try { sessionStorage.removeItem(KEY); } catch (_) {}
    } else {
      const ls = parseJson(localStorage.getItem(KEY));
      if (ls && (!ls._ts || (Date.now() - Number(ls._ts) < TTL_MS))) {
        job = ls;
      }
    }
    try { localStorage.removeItem(KEY); } catch (_) {}
    return job;
  };

  const set = (id, value) => {
    const el = document.getElementById(id);
    if (!el || value === undefined || value === null) return;
    const str = String(value);
    if (el.value === str) return;
    el.value = str;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };

  const formatDate = (iso) => {
    const p = String(iso || '').slice(0, 10).split('-');
    return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : (iso || '');
  };

  const monthShort = (iso) => {
    const m = parseInt(String(iso || '').slice(5, 7), 10);
    const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return m >= 1 && m <= 12 ? names[m - 1] : '';
  };

  const calcAgeGender = (p, b) => {
    const dob = p.dob || b.dob || '';
    if (!dob) return p.age || '';
    const d = new Date(dob);
    if (isNaN(d.getTime())) return p.age || '';
    const now = new Date();
    let age = now.getFullYear() - d.getFullYear();
    const m = now.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
    const g = (p.gender || b.gender || '').trim().charAt(0).toUpperCase();
    return age >= 0 ? (g ? age + ' / ' + g : String(age)) : '';
  };

  const parseTreatment = (raw) => {
    let obj = raw;
    if (typeof raw === 'string') obj = parseJson(raw);
    if (!obj || typeof obj !== 'object') return null;

    const onMap = Object.create(null);
    const notesMap = Object.create(null);

    if (Array.isArray(obj.ticks)) {
      obj.ticks.forEach((k) => { if (k) onMap[String(k)] = true; });
    } else if (obj.ticks && typeof obj.ticks === 'object') {
      Object.keys(obj.ticks).forEach((k) => {
        const v = obj.ticks[k];
        if (v && typeof v === 'object') {
          if (v.on) onMap[k] = true;
          if (v.note !== undefined) notesMap[k] = String(v.note || '');
        } else if (v) {
          onMap[k] = true;
        }
      });
    }

    if (obj.notes && typeof obj.notes === 'object') {
      Object.keys(obj.notes).forEach((k) => {
        notesMap[k] = String(obj.notes[k] ?? '');
        if (notesMap[k].trim()) onMap[k] = true;
      });
    }

    if (!obj.ticks && !obj.notes && !Array.isArray(obj)) {
      Object.keys(obj).forEach((k) => {
        const v = obj[k];
        if (v && typeof v === 'object') {
          if (v.on) onMap[k] = true;
          if (v.note !== undefined) notesMap[k] = String(v.note || '');
        } else if (v) {
          onMap[k] = true;
        }
      });
    }

    return { onMap, notesMap };
  };

  function hydrate(job) {
    window.dispatchEvent(new CustomEvent('sparsh:print-job', { detail: job }));

    const p = job.patient || {};
    const b = job.booking || {};
    const c = job.consultation || {};
    const txParsed = parseTreatment(c.treatment ?? c.treatmentJson);

    set('f_name', p.name || b.patientName || '');
    set('f_age', job.age || calcAgeGender(p, b) || '');
    set('f_date', formatDate(b.date || c.date));
    set('f_address', p.address || b.address || '');
    set('f_dx', c.diagnosis || '');
    set('f_ref', job.reference || c.reference || '');
    set('f_mobile', p.phone || b.phone || '');

    set('f_complaint', c.complaint || b.complaint || '');
    set('f_days', c.days ?? '');
    set('f_month', c.month ?? monthShort(b.date || c.date));
    set('f_charges', c.charges ?? c.charge ?? b.charge ?? '');
    set('f_bed', c.bedRest ?? c.bed ?? '');
    set('f_adv', c.adv ?? job.adv ?? '');
    set('f_onetime', c.onetime ?? job.onetime ?? '');
    set('f_inst1', c.inst1 ?? job.inst1 ?? '');
    set('f_inst2', c.inst2 ?? job.inst2 ?? '');

    if (txParsed) {
      document.querySelectorAll('input[type="checkbox"][data-k]').forEach((cb) => {
        const k = cb.dataset.k;
        const want = !!txParsed.onMap[k];
        if (cb.checked !== want) {
          cb.checked = want;
          cb.dispatchEvent(new Event('input', { bubbles: true }));
          cb.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
      document.querySelectorAll('input[data-n]').forEach((inp) => {
        const k = inp.dataset.n;
        const wantNote = txParsed.notesMap[k] || '';
        if (inp.value !== wantNote) {
          inp.value = wantNote;
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          inp.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
    }

    if (job.printMode) {
      document.querySelector('#segMode [data-v="' + job.printMode + '"]')?.click();
    }
    if (job.printSides) {
      document.querySelector('#segScope [data-v="' + job.printSides + '"]')?.click();
    }
    window.dispatchEvent(new CustomEvent('sparsh:print-ready', { detail: job }));
  }

  window.SparshPrint = {
    open(cardUrl, payload, options) {
      const job = Object.assign({ _ts: Date.now() }, payload || {}, options || {});
      const raw = JSON.stringify(job);
      try { sessionStorage.setItem(KEY, raw); } catch (_) {}
      try { localStorage.setItem(KEY, raw); } catch (_) {}
      const w = window.open(cardUrl, '_blank');
      if (!w) window.location.assign(cardUrl);
    },
    printCurrent() {
      document.getElementById('btnPrint')?.click();
    }
  };

  const job = read();
  if (job) {
    hydrate(job);
  }
})();
