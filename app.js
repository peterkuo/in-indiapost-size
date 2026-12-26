'use strict';

const el = id => document.getElementById(id);
const storageKey = 'in-indiapost-size.language';
const stateKey = 'in-indiapost-size.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

const DEFAULT_STATE = Object.freeze({
  schemaVersion: 1,
  service: 'speed',
  band: 'd201to500',
  weightGrams: 250,
  lengthCm: 0,
  breadthCm: 0,
  heightCm: 0,
  otp: false,
  reg: false,
  student: false
});

let state = loadState();
let lastUndoSnapshot = null;
let toastTimer = 0;

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? 1800;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.canUndo && undoBtn) {
    undoBtn.hidden = false;
    toast.classList.add('has-action');
  } else if (undoBtn) {
    undoBtn.hidden = true;
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show', 'has-action');
    if (undoBtn) undoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function loadState() {
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return normalizeConfig(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return normalizeConfig(DEFAULT_STATE);
    return normalizeConfig(parsed);
  } catch {
    return normalizeConfig(DEFAULT_STATE);
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {
    // Ignore storage quota or private mode restrictions cleanly.
  }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function formatInr(amount) {
  return '₹' + Number(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function bandLabel(t, band) {
  const map = {
    local: t.bandLocal,
    upTo200: t.bandUpTo200,
    d201to500: t.band201to500,
    d501to1000: t.band501to1000,
    d1001to2000: t.band1001to2000,
    above2000: t.bandAbove2000
  };
  return map[band] || band;
}

function slabText(t, slabKey, extraSlabs) {
  if (slabKey === 'upTo50') return t.slabUpTo50;
  if (slabKey === 'g51to250') return t.slab51to250;
  if (slabKey === 'g251to500') return t.slab251to500;
  if (slabKey === 'upTo500') return t.slabUpTo500;
  return t.slabOver500.replace('{n}', String(extraSlabs));
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  el('appTitle').textContent = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  el('dimL').placeholder = t.dimLPlaceholder;
  el('dimB').placeholder = t.dimBPlaceholder;
  el('dimH').placeholder = t.dimHPlaceholder;
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'in-indiapost-size', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

function renderMatrix(res, t) {
  const tbody = el('bandMatrix');
  if (!tbody) return;
  const rows = [];
  for (const item of res.bandMatrix) {
    const tr = document.createElement('tr');
    if (res.config.service === 'speed' && item.band === res.config.band) {
      tr.className = 'active-band';
    }
    tr.onclick = () => {
      state = normalizeConfig({ ...state, service: 'speed', band: item.band });
      saveState();
      render();
    };
    const cBand = document.createElement('td');
    cBand.textContent = bandLabel(t, item.band);
    const cBase = document.createElement('td');
    cBase.className = 'num-col';
    cBase.textContent = '₹' + item.discountedBase.toFixed(0);
    const cGst = document.createElement('td');
    cGst.className = 'num-col';
    cGst.textContent = formatInr(item.gstAmount);
    const cTotal = document.createElement('td');
    cTotal.className = 'num-col';
    cTotal.textContent = formatInr(item.totalPayable);
    tr.append(cBand, cBase, cGst, cTotal);
    rows.push(tr);
  }
  tbody.replaceChildren(...rows);
}

function render() {
  const code = currentLang();
  const t = messages[code];
  const res = estimatePostage(state);
  state = res.config;

  // Hero status
  const pill = el('statusPill');
  if (res.dims.hasLimitIssue) {
    pill.dataset.status = 'limit';
    pill.textContent = t.statusLimit;
  } else if (res.dims.volumetricApplied) {
    pill.dataset.status = 'volumetric';
    pill.textContent = t.statusVolumetric;
  } else {
    pill.dataset.status = 'ok';
    pill.textContent = t.statusOk;
  }

  el('totalPayable').textContent = formatInr(res.totalPayable);
  el('roundedNote').textContent = t.roundedNote.replace('{n}', String(res.totalRounded));
  el('bdBase').textContent = formatInr(res.discountedBase);
  el('bdAddons').textContent = formatInr(res.addonAmount);
  el('bdGst').textContent = formatInr(res.gstAmount);

  el('slabBadge').textContent = `${res.dims.chargeableGrams.toLocaleString('en-US')} ${t.weightUnit} · ${slabText(t, res.slabKey, res.extraSlabs)}`;
  el('classBadge').textContent = res.dims.isDocumentEligible ? t.classDocument : t.classParcel;

  // Service buttons
  for (const btn of document.querySelectorAll('[data-service]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.service === state.service));
  }

  // Distance bands (disabled during Registered Parcel flat tariff)
  const isParcel = state.service === 'parcel';
  for (const btn of document.querySelectorAll('[data-band]')) {
    btn.disabled = isParcel;
    btn.setAttribute('aria-pressed', String(!isParcel && btn.dataset.band === state.band));
  }
  el('bandParcelNote').hidden = !isParcel;

  // Add-ons toggle visibility
  el('addonsRow').hidden = isParcel;
  el('parcelRegNote').hidden = !isParcel;
  el('addonOtp').setAttribute('aria-pressed', String(state.otp));
  el('addonReg').setAttribute('aria-pressed', String(state.reg));
  el('addonStudent').setAttribute('aria-pressed', String(state.student));

  // Weight inputs
  const weightInput = el('weight');
  if (document.activeElement !== weightInput) weightInput.value = String(state.weightGrams);
  el('weightRange').value = String(Math.min(5000, state.weightGrams));
  for (const btn of document.querySelectorAll('[data-weight-preset]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.weightPreset) === state.weightGrams));
  }

  // Dimension inputs
  for (const [id, key] of [['dimL', 'lengthCm'], ['dimB', 'breadthCm'], ['dimH', 'heightCm']]) {
    const inp = el(id);
    if (document.activeElement !== inp) inp.value = state[key] > 0 ? String(state[key]) : '';
  }

  // Dimension meta badges
  const volBadge = el('volBadge');
  const girthBadge = el('girthBadge');
  if (res.dims.hasDims) {
    volBadge.textContent = t.volInfo
      .replace('{vol}', res.dims.volumetricGrams.toLocaleString('en-US'))
      .replace('{kg}', (res.dims.volumetricGrams / 1000).toFixed(2));
    volBadge.className = res.dims.volumetricApplied ? 'muted num warn-text' : 'muted num';

    if (res.dims.oversizeLength) {
      girthBadge.textContent = t.limitLength;
      girthBadge.className = 'muted num danger-text';
    } else if (res.dims.oversizeGirth) {
      girthBadge.textContent = t.limitGirth;
      girthBadge.className = 'muted num danger-text';
    } else if (res.dims.overweight) {
      girthBadge.textContent = t.limitWeight.replace('{max}', String(res.dims.maxWeightGrams / 1000));
      girthBadge.className = 'muted num danger-text';
    } else {
      girthBadge.textContent = t.girthInfo.replace('{val}', String(res.dims.lengthPlusGirthCm));
      girthBadge.className = 'muted num';
    }
  } else {
    volBadge.textContent = t.volEmpty;
    volBadge.className = 'muted num';
    if (res.dims.overweight) {
      girthBadge.textContent = t.limitWeight.replace('{max}', String(res.dims.maxWeightGrams / 1000));
      girthBadge.className = 'muted num danger-text';
    } else {
      girthBadge.textContent = '';
      girthBadge.className = 'muted num';
    }
  }

  el('matrixHint').textContent = t.matrixHint.replace('{grams}', res.dims.chargeableGrams.toLocaleString('en-US'));
  renderMatrix(res, t);
}

// Event wiring
for (const btn of document.querySelectorAll('[data-service]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, service: btn.dataset.service });
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('[data-band]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, band: btn.dataset.band });
    saveState();
    render();
  };
}

function updateWeight(next) {
  state = normalizeConfig({ ...state, weightGrams: next });
  saveState();
  render();
}

for (const btn of document.querySelectorAll('[data-weight-preset]')) {
  btn.onclick = () => updateWeight(Number(btn.dataset.weightPreset));
}

el('weightDown').onclick = () => updateWeight(Math.max(1, state.weightGrams - 50));
el('weightUp').onclick = () => updateWeight(Math.min(SPEED_POST_MAX_G, state.weightGrams + 50));
el('weight').oninput = () => {
  const v = Number(el('weight').value);
  if (Number.isFinite(v) && v >= 1) updateWeight(v);
};
el('weight').onblur = () => { el('weight').value = String(state.weightGrams); };
el('weightRange').oninput = () => updateWeight(Number(el('weightRange').value));

function updateDim(key, rawVal) {
  const v = Number(rawVal);
  const clean = Number.isFinite(v) && v > 0 ? v : 0;
  state = normalizeConfig({ ...state, [key]: clean });
  saveState();
  render();
}

for (const [id, key] of [['dimL', 'lengthCm'], ['dimB', 'breadthCm'], ['dimH', 'heightCm']]) {
  el(id).oninput = () => updateDim(key, el(id).value);
  el(id).onblur = () => { el(id).value = state[key] > 0 ? String(state[key]) : ''; };
}

el('dimClear').onclick = () => {
  state = normalizeConfig({ ...state, lengthCm: 0, breadthCm: 0, heightCm: 0 });
  saveState();
  render();
};

el('addonOtp').onclick = () => {
  state = normalizeConfig({ ...state, otp: !state.otp });
  saveState();
  render();
};

el('addonReg').onclick = () => {
  state = normalizeConfig({ ...state, reg: !state.reg });
  saveState();
  render();
};

el('addonStudent').onclick = () => {
  state = normalizeConfig({ ...state, student: !state.student });
  saveState();
  render();
};

async function copyText(text, okMsg, failMsg) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(okMsg);
      return;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? okMsg : failMsg);
  } catch {
    showToast(failMsg);
  }
}

el('copySummary').onclick = () => {
  const t = messages[currentLang()];
  const res = estimatePostage(state);
  const serviceName = res.config.service === 'parcel' ? t.serviceParcel : t.serviceSpeed;
  const bandName = res.config.service === 'parcel' ? 'All-India' : bandLabel(t, res.config.band);
  const text = t.summaryTemplate
    .replace('{service}', serviceName)
    .replace('{band}', bandName)
    .replace('{grams}', String(res.dims.chargeableGrams))
    .replace('{base}', res.discountedBase.toFixed(2))
    .replace('{addons}', res.addonAmount.toFixed(2))
    .replace('{gst}', res.gstAmount.toFixed(2))
    .replace('{total}', res.totalPayable.toFixed(2));
  copyText(text, t.copied, t.copyFallback);
};

el('resetBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  state = normalizeConfig(DEFAULT_STATE);
  saveState();
  render();
  showToast(messages[currentLang()].resetDone, { durationMs: 4200, canUndo: true });
};

undoBtn.onclick = () => {
  if (!lastUndoSnapshot) return;
  state = normalizeConfig(lastUndoSnapshot);
  lastUndoSnapshot = null;
  saveState();
  render();
  clearTimeout(toastTimer);
  toast.classList.remove('show', 'has-action');
  undoBtn.hidden = true;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
};

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const t = messages[currentLang()];
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    copyText(summary, t.shareCopied, t.shareFailed);
  };
}

// Global keyboard shortcut '?' to open Help when not typing in an input
document.addEventListener('keydown', event => {
  if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!dialog.open) {
      event.preventDefault();
      dialog.showModal();
    }
  }
});

// Global error boundary fallback
window.addEventListener('error', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});
window.addEventListener('unhandledrejection', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});

translate();
