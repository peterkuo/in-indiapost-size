'use strict';

// India Post Domestic Speed Post (effective 1 Oct 2025, Gazette Notification No. 4256)
// and Inland Registered Parcel estimator + Volumetric Weight (/6000) & 18% GST.

const GST_RATE = 0.18;
const SPEED_POST_MAX_G = 35000;
const PARCEL_MAX_G = 20000;
const MAX_LENGTH_CM = 150;
const MAX_LENGTH_PLUS_GIRTH_CM = 300;

const DISTANCE_BANDS = Object.freeze([
  'local',
  'upTo200',
  'd201to500',
  'd501to1000',
  'd1001to2000',
  'above2000'
]);

const SPEED_POST_SLABS = Object.freeze({
  upTo50: Object.freeze({ local: 19, upTo200: 47, d201to500: 47, d501to1000: 47, d1001to2000: 47, above2000: 47 }),
  g51to250: Object.freeze({ local: 24, upTo200: 59, d201to500: 63, d501to1000: 68, d1001to2000: 72, above2000: 77 }),
  g251to500: Object.freeze({ local: 28, upTo200: 70, d201to500: 75, d501to1000: 82, d1001to2000: 86, above2000: 93 }),
  extraPer500: Object.freeze({ local: 10, upTo200: 15, d201to500: 30, d501to1000: 30, d1001to2000: 40, above2000: 50 })
});

const REGISTERED_PARCEL = Object.freeze({
  first500: 19,
  extraPer500: 16,
  regFee: 17
});

const ADDON_OTP_FEE = 5;
const ADDON_REG_FEE = 5;
const STUDENT_DISCOUNT_RATE = 0.10;

function clampNumber(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function normalizeConfig(raw = {}) {
  const service = raw.service === 'parcel' ? 'parcel' : 'speed';
  const band = DISTANCE_BANDS.includes(raw.band) ? raw.band : 'd201to500';
  const weightGrams = Math.round(clampNumber(raw.weightGrams, 1, SPEED_POST_MAX_G, 250));
  const lengthCm = +clampNumber(raw.lengthCm, 0, 300, 0).toFixed(1);
  const breadthCm = +clampNumber(raw.breadthCm, 0, 300, 0).toFixed(1);
  const heightCm = +clampNumber(raw.heightCm, 0, 300, 0).toFixed(1);
  return {
    service,
    band,
    weightGrams,
    lengthCm,
    breadthCm,
    heightCm,
    otp: Boolean(raw.otp),
    reg: Boolean(raw.reg),
    student: Boolean(raw.student)
  };
}

function evaluateDimensions(weightGrams, lengthCm, breadthCm, heightCm, service) {
  const hasDims = lengthCm > 0 && breadthCm > 0 && heightCm > 0;
  const volumetricGramsExact = hasDims ? (lengthCm * breadthCm * heightCm) / 6 : 0;
  const volumetricGrams = hasDims ? Math.ceil(volumetricGramsExact) : 0;
  const chargeableGrams = Math.max(weightGrams, volumetricGrams);
  const volumetricApplied = hasDims && volumetricGrams > weightGrams;

  const sorted = [lengthCm, breadthCm, heightCm].sort((a, b) => b - a);
  const maxSideCm = sorted[0];
  const girthCm = hasDims ? +(2 * (sorted[1] + sorted[2])).toFixed(1) : 0;
  const lengthPlusGirthCm = hasDims ? +(maxSideCm + girthCm).toFixed(1) : 0;

  const oversizeLength = maxSideCm > MAX_LENGTH_CM;
  const oversizeGirth = hasDims && lengthPlusGirthCm > MAX_LENGTH_PLUS_GIRTH_CM;
  const maxWeightGrams = service === 'parcel' ? PARCEL_MAX_G : SPEED_POST_MAX_G;
  const overweight = chargeableGrams > maxWeightGrams;

  const fitsDocEnvelope = !hasDims || (sorted[0] <= 42 && sorted[1] <= 29.7 && sorted[2] <= 2.4);
  const isDocumentEligible = service === 'speed' && chargeableGrams <= 500 && fitsDocEnvelope;

  return {
    hasDims,
    actualGrams: weightGrams,
    volumetricGramsExact: +volumetricGramsExact.toFixed(1),
    volumetricGrams,
    chargeableGrams,
    volumetricApplied,
    maxSideCm,
    girthCm,
    lengthPlusGirthCm,
    oversizeLength,
    oversizeGirth,
    maxWeightGrams,
    overweight,
    hasLimitIssue: oversizeLength || oversizeGirth || overweight,
    isDocumentEligible
  };
}

function computeSpeedPostBase(chargeableGrams, band) {
  const safeGrams = Math.max(1, chargeableGrams);
  if (safeGrams <= 50) {
    return { basePostage: SPEED_POST_SLABS.upTo50[band], slabKey: 'upTo50', extraSlabs: 0 };
  }
  if (safeGrams <= 250) {
    return { basePostage: SPEED_POST_SLABS.g51to250[band], slabKey: 'g51to250', extraSlabs: 0 };
  }
  if (safeGrams <= 500) {
    return { basePostage: SPEED_POST_SLABS.g251to500[band], slabKey: 'g251to500', extraSlabs: 0 };
  }
  const extraSlabs = Math.ceil((safeGrams - 500) / 500);
  const basePostage = SPEED_POST_SLABS.g251to500[band] + extraSlabs * SPEED_POST_SLABS.extraPer500[band];
  return { basePostage, slabKey: 'over500', extraSlabs };
}

function computeRegisteredParcelBase(chargeableGrams) {
  const safeGrams = Math.max(1, chargeableGrams);
  const extraSlabs = safeGrams > 500 ? Math.ceil((safeGrams - 500) / 500) : 0;
  const basePostage = REGISTERED_PARCEL.first500 + extraSlabs * REGISTERED_PARCEL.extraPer500;
  return {
    basePostage,
    regFee: REGISTERED_PARCEL.regFee,
    slabKey: safeGrams <= 500 ? 'upTo500' : 'over500',
    extraSlabs
  };
}

function estimateSpeedPostForBand(chargeableGrams, band, config) {
  const slab = computeSpeedPostBase(chargeableGrams, band);
  const discountAmount = config.student ? +(slab.basePostage * STUDENT_DISCOUNT_RATE).toFixed(2) : 0;
  const discountedBase = +(slab.basePostage - discountAmount).toFixed(2);
  const addonAmount = (config.otp ? ADDON_OTP_FEE : 0) + (config.reg ? ADDON_REG_FEE : 0);
  const taxableSubtotal = +(discountedBase + addonAmount).toFixed(2);
  const gstAmount = +(taxableSubtotal * GST_RATE).toFixed(2);
  const totalPayable = +(taxableSubtotal + gstAmount).toFixed(2);
  return {
    band,
    slabKey: slab.slabKey,
    extraSlabs: slab.extraSlabs,
    basePostage: slab.basePostage,
    discountAmount,
    discountedBase,
    addonAmount,
    taxableSubtotal,
    gstAmount,
    totalPayable,
    totalRounded: Math.round(totalPayable)
  };
}

function estimatePostage(rawConfig = {}) {
  const config = normalizeConfig(rawConfig);
  const dims = evaluateDimensions(
    config.weightGrams,
    config.lengthCm,
    config.breadthCm,
    config.heightCm,
    config.service
  );

  let pricing;
  if (config.service === 'parcel') {
    const parcel = computeRegisteredParcelBase(dims.chargeableGrams);
    const taxableSubtotal = +(parcel.basePostage + parcel.regFee).toFixed(2);
    const gstAmount = +(taxableSubtotal * GST_RATE).toFixed(2);
    const totalPayable = +(taxableSubtotal + gstAmount).toFixed(2);
    pricing = {
      slabKey: parcel.slabKey,
      extraSlabs: parcel.extraSlabs,
      basePostage: parcel.basePostage,
      discountAmount: 0,
      discountedBase: parcel.basePostage,
      addonAmount: parcel.regFee,
      taxableSubtotal,
      gstAmount,
      totalPayable,
      totalRounded: Math.round(totalPayable)
    };
  } else {
    pricing = estimateSpeedPostForBand(dims.chargeableGrams, config.band, config);
  }

  const bandMatrix = DISTANCE_BANDS.map(band => estimateSpeedPostForBand(dims.chargeableGrams, band, config));

  return {
    config,
    dims,
    ...pricing,
    bandMatrix
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    GST_RATE,
    SPEED_POST_MAX_G,
    PARCEL_MAX_G,
    MAX_LENGTH_CM,
    MAX_LENGTH_PLUS_GIRTH_CM,
    DISTANCE_BANDS,
    SPEED_POST_SLABS,
    REGISTERED_PARCEL,
    normalizeConfig,
    evaluateDimensions,
    computeSpeedPostBase,
    computeRegisteredParcelBase,
    estimatePostage
  };
}
