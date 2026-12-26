/**
 * A wall-clock date (YYYY-MM-DD) and time (HH:MM) in an IANA time zone, as the
 * instant it happens. Interview slots are entered in the recruiter's zone, so
 * the server's own zone must not be used. A missing or unknown zone falls back
 * to server-local time (rounds saved before the zone was recorded).
 */
function zonedTimeToDate(dateKey, timeKey, timeZone) {
  const [year, month, day] = String(dateKey).split("-").map(Number);
  const [hour, minute] = String(timeKey || "00:00").split(":").map((part) => parseInt(part, 10) || 0);
  const serverLocal = new Date(year, month - 1, day, hour, minute || 0);
  if (!timeZone) return serverLocal;

  let format;
  try {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric"
    });
  } catch {
    return serverLocal;
  }

  const wall = Date.UTC(year, month - 1, day, hour, minute || 0);
  if (Number.isNaN(wall)) return serverLocal;
  const offsetAt = (instant) => {
    const p = Object.fromEntries(format.formatToParts(instant).map((x) => [x.type, Number(x.value)]));
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - instant;
  };
  // The second pass settles days on which the offset changes (daylight saving).
  return new Date(wall - offsetAt(wall - offsetAt(wall)));
}

module.exports = { zonedTimeToDate };
