export type ExperienceDate = [number, number] | [number, number, number];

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