const ZONE = "America/Los_Angeles";

const DAY = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
const MOMENT = new Intl.DateTimeFormat("en-US", {
  timeZone: ZONE,
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});

/** The calendar day in Las Vegas time, as 2027-01-04. */
export const pacificDay = (at: Date): string => DAY.format(at);

/** For stamps: "Jan 4, 2027, 9:14 AM PST". */
export const pacificMoment = (at: Date): string => MOMENT.format(at).replace(/\u202f/g, " ");
