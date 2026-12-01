const zone = "Asia/Kuala_Lumpur";
const cutoffHours = 6;

function malaysiaDate(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function businessDateOffset(days = 0, now = Date.now()) {
  return malaysiaDate(new Date(now - (days * 24 + cutoffHours) * 3_600_000));
}
