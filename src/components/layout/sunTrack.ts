const RAD = Math.PI / 180;

/** "05:15" as 5.25. */
export function clockHours(text: string): number {
  const [hours, minutes] = text.split(':').map(Number);
  return hours + minutes / 60;
}

/**
 * The sun's height at `hour` on the day of `day`, for drawing only. It uses that day's declination and
 * solar noon from the sun model, so a whole day costs no further model runs while a slider moves.
 */
export function sunElevationAt(hour: number, day: { declinationDeg: number; noon: string }, latitude: number): number {
  const lat = latitude * RAD;
  const dec = day.declinationDeg * RAD;
  const hourAngle = (hour - clockHours(day.noon)) * 15 * RAD;
  return Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hourAngle)) / RAD;
}
