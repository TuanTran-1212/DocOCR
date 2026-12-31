export function isWithinDateRange(
  iso: string | null | undefined,
  from: string,
  to: string,
): boolean {
  if (!from && !to) {
    return true;
  }

  if (!iso) {
    return false;
  }

  const time = new Date(iso).getTime();

  if (from && time < new Date(`${from}T00:00:00`).getTime()) {
    return false;
  }

  if (to && time > new Date(`${to}T23:59:59.999`).getTime()) {
    return false;
  }

  return true;
}
