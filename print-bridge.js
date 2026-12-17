/* Adds no UI: hydrates an existing card page from completeAndPrint's saved snapshot. */
(function () {
  const KEY = 'sparsh.print.job.v1';
  const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (_) { return null; } };
  const set = (id, value) => { const el = document.getElementById(id); if (!el || value === undefined || value === null) return; el.value = value; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  const formatDate = iso => { const p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : iso; };
  function hydrate(job) {
    const p = job.patient || {}, b = job.booking || {}, c = job.consultation || {};
    set('f_name', p.name || b.patientName); set('f_age', job.age || ''); set('f_date', formatDate(b.date || c.date));
    set('f_address', p.address || ''); set('f_dx', c.diagnosis || ''); set('f_ref', job.reference || '');
    set('f_mobile', p.phone || b.phone); set('f_complaint', c.complaint || b.complaint || '');
    set('f_charges', c.charges || b.charge || ''); set('f_bed', c.bedRest || '');
    if (job.printSides) document.querySelector('[data-v="' + job.printSides + '"]')?.click();
    window.dispatchEvent(new CustomEvent('sparsh:print-ready', { detail: job }));
  }
  window.SparshPrint = {
    open(cardUrl, payload, options) { const job = Object.assign({}, payload, options || {}); sessionStorage.setItem(KEY, JSON.stringify(job)); const w = window.open(cardUrl, '_blank', 'noopener'); if (!w) window.location.assign(cardUrl); },
    printCurrent() { document.getElementById('btnPrint')?.click(); }
  };
  const job = read(); if (job) { hydrate(job); sessionStorage.removeItem(KEY); }
})();
