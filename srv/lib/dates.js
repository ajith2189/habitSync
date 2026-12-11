const TIME_ZONE = process.env.APP_TIMEZONE || "Europe/Berlin";

function today(now = new Date(), timeZone = TIME_ZONE) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

module.exports = { today, TIME_ZONE };
