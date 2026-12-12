export type ExperienceDate = [number, number] | [number, number, number];

/** The upper endpoint is exclusive: December's end is not a new year of experience. */
export function experienceTimelineYears(min: number, max: number): number[] {
  const years: number[] = [];
  for (let year = Math.floor(min / 12); year * 12 < max; year++) {
    years.push(year);
  }
  return years;
}

/** Open-ended roles span through the current month without inventing an end date. */
export function experienceEndDate(
  start: ExperienceDate,
  end: ExperienceDate | undefined,
  ongoing: boolean,
  today = new Date(),
): ExperienceDate {
  if (end) return end;
  if (ongoing) return [today.getUTCFullYear(), today.getUTCMonth() + 1];
  return start;
}