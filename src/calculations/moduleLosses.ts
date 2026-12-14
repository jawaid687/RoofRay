/**
 * Module-level loss models used by the canonical yield model (src/calculations/yieldModel.ts).
 * Pure TypeScript: no React / Three.js imports, no network access.
 *
 * ── Glass angle (incidence angle modifier, Martin & Ruiz 2001) ─────────────────────────────
 *   Beam:    IAM_b(θ) = (1 − exp(−cosθ / a_r)) / (1 − exp(−1 / a_r)),   0 for θ ≥ 90°
 *   Diffuse: F_d(β)   = 1 − exp(−(c1 + c2·u)·u / a_r),
 *            u = sinβ + (π − β − sinβ) / (1 + cosβ),  c1 = 0.4244,  c2 = 0.5·a_r − 0.154
 *   Ground:  F_g(β)   = 1 − exp(−(c1 + c2·u_g)·u_g / a_r),  u_g = sinβ + (β − sinβ) / (1 − cosβ)
 *   Same form, constants and tilt guards as pvlib-python `pvlib.iam.martin_ruiz` and
 *   `pvlib.iam.martin_ruiz_diffuse` (sky and ground terms; pvlib/iam.py, checked 2026-12-14). pvlib cites
 *   N. Martin, J. M. Ruiz, Sol. Energy Mater. Sol. Cells 70 (2001) 25–38 (corrigendum 110 (2013)
 *   154) and IEC 61853-3:2018 §7.2 for c2. c1 = 0.4244 ≈ 4/(3π). With a_r = 0.16, c2 = −0.074.
 *   a_r = 0.16 is pvlib's default and is PROVISIONAL here: it is not confirmed to be the value
 *   PVGIS uses internally. The ground term is used for the ground-reflected irradiance of the
 *   NASA-based decomposition (E4); the clear-sky model has no ground-reflected component.
 *
 * ── Module temperature (Faiman 2008) ───────────────────────────────────────────────────────
 *   T_mod = T_a + G_POA / (U0 + U1·v),   f_T = 1 + γ·(T_mod − 25 °C)
 *   Default U0 26.9 W/m²K, U1 6.2 W·s/m³K: PVGIS values for free-standing crystalline silicon
 *   (JRC PVGIS methods page, after Koehl et al. 2011). Roof-mounted values (U0 20.0, U1 3.2) are
 *   only used as a sensitivity case in tests.
 *
 * ── Daily air-temperature cycle (assumption) ───────────────────────────────────────────────
 *   T_a(t) = T2M + (T2M_RANGE / 2) · cos(2π (t − 15) / 24), t = local clock hour.
 *   A symmetric cosine around the monthly mean temperature with its peak at 15:00 local time. The
 *   shape and the 15:00 peak are assumptions, not data. T2M_RANGE is NASA's mean daily range
 *   (daily max − min). NASA T2M_MAX is never used: it is a record extreme, not a daily maximum.
 */

const DEG = Math.PI / 180;

/** Martin–Ruiz beam incidence angle modifier from the cosine of the incidence angle. */
export function martinRuizBeamIam(cosIncidence: number, aR: number): number {
  if (!(aR > 0) || !Number.isFinite(cosIncidence) || cosIncidence <= 0) return 0;
  const c = Math.min(1, cosIncidence);
  return (1 - Math.exp(-c / aR)) / (1 - Math.exp(-1 / aR));
}

/**
 * Martin–Ruiz isotropic sky-diffuse modifier at tilt β (degrees), pvlib `martin_ruiz_diffuse`
 * (sky term) with its default c1 = 0.4244 and c2 = 0.5·a_r − 0.154.
 */
export function martinRuizSkyDiffuseIam(tiltDeg: number, aR: number): number {
  if (!(aR > 0) || !Number.isFinite(tiltDeg)) return 0;
  // pvlib: avoid undefined results for horizontal or upside-down surfaces
  const zeroAng = 1e-6;
  let tilt = tiltDeg === 0 ? zeroAng : tiltDeg;
  if (tilt === 180) tilt = 180 - zeroAng;
  const beta = tilt * DEG;
  const sinBeta = tilt < 90 ? Math.sin(beta) : Math.sin(Math.PI - beta);
  const u = sinBeta + (Math.PI - beta - sinBeta) / (1 + Math.cos(beta));
  const c1 = 0.4244;
  const c2 = 0.5 * aR - 0.154;
  return 1 - Math.exp(-(c1 + c2 * u) * u / aR);
}

/**
 * Martin–Ruiz ground-reflected diffuse modifier at tilt β (degrees), pvlib `martin_ruiz_diffuse`
 * ground term ('ground'), same guards and constants as the sky term.
 */
export function martinRuizGroundDiffuseIam(tiltDeg: number, aR: number): number {
  if (!(aR > 0) || !Number.isFinite(tiltDeg)) return 0;
  const zeroAng = 1e-6;
  let tilt = tiltDeg === 0 ? zeroAng : tiltDeg;
  if (tilt === 180) tilt = 180 - zeroAng;
  const beta = tilt * DEG;
  const sinBeta = tilt < 90 ? Math.sin(beta) : Math.sin(Math.PI - beta);
  const u = sinBeta + (beta - sinBeta) / (1 - Math.cos(beta));
  // Near-horizontal: 1 − cosβ rounds to 0 in floating point (pvlib returns NaN). The limit of
  // F_g for β → 0 is 0, and a horizontal panel sees no ground anyway.
  if (!Number.isFinite(u)) return 0;
  const c1 = 0.4244;
  const c2 = 0.5 * aR - 0.154;
  return 1 - Math.exp(-(c1 + c2 * u) * u / aR);
}

/** Air temperature at local clock hour t from the monthly mean and mean daily range (see header). */
export function ambientTemperatureAtHourC(meanC: number, dailyRangeC: number, localHour: number, peakHour: number): number {
  return meanC + (dailyRangeC / 2) * Math.cos((2 * Math.PI * (localHour - peakHour)) / 24);
}

/**
 * Faiman module temperature (°C). The yield model passes NASA WS2M (wind at 2 m) with the PVGIS
 * free-standing U0/U1. The reference wind height of those coefficients is not verified here; if
 * they assume a higher (windier) measurement height, 2 m wind makes modules run hotter in the
 * model, which errs on the conservative side.
 */
export function faimanModuleTemperatureC(ambientC: number, poaWPerM2: number, windMS: number, u0: number, u1: number): number {
  return ambientC + poaWPerM2 / (u0 + u1 * Math.max(0, windMS));
}
