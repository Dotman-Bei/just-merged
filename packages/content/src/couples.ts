import { parseText } from "@jm/merge/text";
import type { DocLine } from "@jm/merge/types";

/** Every couple here is fictional: Dana, Marcus, Priya, Theo and Lena are made up. */
export interface CoupleContent {
  id: string;
  title: string;
  olderName: string;
  newerName: string;
  /** ISO times set on the files in Box. The later one is the newer file. */
  olderModified: string;
  newerModified: string;
  olderText: string;
  newerText: string;
}

export interface BookingContent extends CoupleContent {
  /** The wedding day, on the Pacific calendar. */
  date: string;
  expects: "marries" | "waits";
}

const text = (lines: string[]): string => lines.join("\n");

export const LOBBY: readonly CoupleContent[] = [
  {
    id: "potluck",
    title: "Potluck list",
    olderName: "Potluck FINAL.docx",
    newerName: "Potluck FINAL (1).docx",
    olderModified: "2026-12-12T18:04:00-08:00",
    newerModified: "2026-12-14T23:51:00-08:00",
    olderText: text([
      "# Holiday Potluck",
      "Dinner is at 6:00 pm",
      "Headcount: 12",
      "## Who brings what",
      "- Dana brings the ham",
      "- Priya brings green beans",
      "- Theo brings rolls",
      "## Good to know",
      "One guest has a nut allergy, so please bring nothing with nuts",
      "Park on the street, not in the driveway",
    ]),
    newerText: text([
      "# Holiday Potluck",
      "Dinner is at 7:30 pm",
      "Headcount: 14",
      "## Who brings what",
      "- Marcus brings the ham",
      "- Priya brings green beans",
      "- Theo brings the rolls",
      "- Lena brings a lemon pie",
      "## Good to know",
      "Park on the street, not in the driveway",
      "Wear the ugliest sweater you own",
    ]),
  },
  {
    id: "cabin",
    title: "Cabin trip",
    olderName: "Cabin plan.docx",
    newerName: "Cabin plan (edited).docx",
    olderModified: "2026-12-03T09:20:00-08:00",
    newerModified: "2026-12-05T21:47:00-08:00",
    olderText: text([
      "# Cabin Trip",
      "Door code: 4471",
      "Check in after 3 pm",
      "Priya has the map, because there is no signal",
      "- Bring your own towels",
      "- Bring slippers",
    ]),
    newerText: text([
      "# Cabin Trip",
      "Door code: 4417",
      "Check in after 3 pm",
      "- Bring slippers",
      "- Firewood is stacked behind the shed",
    ]),
  },
  {
    id: "mirror",
    title: "Carpool plan",
    olderName: "Carpool.docx",
    newerName: "Copy of Carpool.docx",
    olderModified: "2026-12-08T12:00:00-08:00",
    newerModified: "2026-12-08T12:01:00-08:00",
    olderText: text(["# Carpool", "Theo drives", "Lena picks the music", "Leave at 9:15 am"]),
    newerText: text(["# Carpool", "Theo drives", "Lena picks the music", "Leave at 9:15 am"]),
  },
  {
    id: "hand-me-down",
    title: "House notes",
    olderName: "House notes.docx",
    newerName: "House notes v2.docx",
    olderModified: "2026-11-20T08:30:00-08:00",
    newerModified: "2026-12-18T19:10:00-08:00",
    olderText: text([
      "# House Notes",
      "Water the fern on Sundays",
      "The back door sticks, so lift and push",
    ]),
    newerText: text([
      "# House Notes",
      "Water the fern on Sundays",
      "The back door sticks, so lift and push",
      "Recycling goes out on Wednesday night",
      "The cat has already been fed, whatever the cat says",
    ]),
  },
];

export const BOOKINGS: readonly BookingContent[] = [
  {
    id: "gift-swap",
    title: "Secret gift swap rules",
    date: "2026-12-31",
    expects: "waits",
    olderName: "Gift swap rules.docx",
    newerName: "Gift swap rules (1).docx",
    olderModified: "2026-12-10T17:00:00-08:00",
    newerModified: "2026-12-16T22:05:00-08:00",
    olderText: text([
      "# Secret Gift Swap",
      "Spend $20 at most",
      "Draw names out of the soup pot",
      "- No gift cards",
      "- Wrap it in newspaper",
    ]),
    newerText: text([
      "# Secret Gift Swap",
      "Spend $35 at most",
      "Draw names out of the soup pot",
      "- No gift cards",
      "- Stealing a gift is allowed",
    ]),
  },
  {
    id: "brunch",
    title: "New Year's Day brunch",
    date: "2027-01-01",
    expects: "marries",
    olderName: "Brunch.docx",
    newerName: "Brunch (Lena's copy).docx",
    olderModified: "2026-12-26T10:00:00-08:00",
    newerModified: "2026-12-28T20:40:00-08:00",
    olderText: text([
      "# New Year's Day Brunch",
      "Doors open at 11 am",
      "- Theo makes waffles",
      "- Priya squeezes oranges",
      "Nobody has to talk before coffee",
    ]),
    newerText: text([
      "# New Year's Day Brunch",
      "Doors open at 11 am",
      "- Theo makes waffles",
      "- Lena slices melon",
      "Pajamas count as formal wear",
    ]),
  },
  {
    id: "leftovers",
    title: "Leftovers list",
    date: "2027-01-02",
    expects: "marries",
    olderName: "Leftovers.docx",
    newerName: "Leftovers (1).docx",
    olderModified: "2026-12-26T21:00:00-08:00",
    newerModified: "2026-12-27T08:15:00-08:00",
    olderText: text([
      "# Leftovers",
      "Eat the soft things first",
      "- Mashed potatoes, top shelf",
      "- Gravy in the blue jug",
      "Label everything",
    ]),
    newerText: text([
      "# Leftovers",
      "Eat the soft things first",
      "- Mashed potatoes, top shelf",
      "- Ham, behind the milk",
      "Label everything",
      "Marcus has finished the pie, so stop looking",
    ]),
  },
  {
    id: "decorations",
    title: "Taking down the decorations",
    date: "2027-01-03",
    expects: "waits",
    olderName: "Decorations.docx",
    newerName: "Decorations FINAL.docx",
    olderModified: "2026-12-27T13:30:00-08:00",
    newerModified: "2026-12-29T18:22:00-08:00",
    olderText: text([
      "# Taking Down the Decorations",
      "The tree goes to the curb on January 6",
      "Priya climbs the ladder",
      "- Lights go in the green bin",
      "- Wrap the glass star in a sock",
    ]),
    newerText: text([
      "# Taking Down the Decorations",
      "The tree goes to the curb on January 12",
      "Marcus climbs the ladder",
      "- Lights go in the green bin",
      "- The inflatable snowman stays up",
    ]),
  },
  {
    id: "thank-yous",
    title: "Thank-you cards",
    date: "2027-01-04",
    expects: "marries",
    olderName: "Thank yous.docx",
    newerName: "Thank yous updated.docx",
    olderModified: "2026-12-27T09:00:00-08:00",
    newerModified: "2026-12-29T09:45:00-08:00",
    olderText: text([
      "# Thank-You Cards",
      "Write them before the pen runs out",
      "- Dana, for the slippers",
      "- Theo, for the bread knife",
    ]),
    newerText: text([
      "# Thank-You Cards",
      "Write them before the pen runs out",
      "- Dana, for the slippers",
      "- Lena, who hid a puzzle under our couch",
      "Stamps live in the junk drawer",
    ]),
  },
  {
    id: "returns",
    title: "Gift returns",
    date: "2027-01-05",
    expects: "marries",
    olderName: "Returns.docx",
    newerName: "Returns (1).docx",
    olderModified: "2026-12-27T15:10:00-08:00",
    newerModified: "2026-12-28T11:32:00-08:00",
    olderText: text([
      "# Gift Returns",
      "Keep every receipt in the biscuit tin",
      "- The singing fish",
      "- Theo's other bread knife",
    ]),
    newerText: text([
      "# Gift Returns",
      "Keep every receipt in the biscuit tin",
      "- The singing fish",
      "- A sweater with working bells",
      "Do not tell Priya about the candle",
    ]),
  },
  {
    id: "resolutions",
    title: "Resolutions",
    date: "2027-01-06",
    expects: "marries",
    olderName: "Resolutions.docx",
    newerName: "Resolutions real.docx",
    olderModified: "2026-12-28T07:00:00-08:00",
    newerModified: "2026-12-29T23:58:00-08:00",
    olderText: text([
      "# Resolutions",
      "- Stretch in the morning",
      "- Learn to whistle",
      "- Stop naming files FINAL",
    ]),
    newerText: text([
      "# Resolutions",
      "- Stretch in the morning",
      "- Call Lena more often",
      "- Stop naming files FINAL",
      "- Finish a jigsaw without hiding a piece",
    ]),
  },
  {
    id: "cookies",
    title: "Cookie recipe",
    date: "2027-01-07",
    expects: "marries",
    olderName: "Cookies.docx",
    newerName: "Cookies (Dana).docx",
    olderModified: "2026-12-20T16:00:00-08:00",
    newerModified: "2026-12-23T16:00:00-08:00",
    olderText: text([
      "# Ginger Cookies",
      "Bake at 350 for 11 minutes",
      "- Butter, soft but not melted",
      "- Dark sugar",
      "Chill the dough or it spreads",
    ]),
    newerText: text([
      "# Ginger Cookies",
      "Bake at 350 for 11 minutes",
      "- Butter, soft but not melted",
      "- Fresh ginger, grated",
      "Chill the dough or it spreads",
      "Hide some from Marcus",
    ]),
  },
  {
    id: "gift-ideas",
    title: "Next year's gift ideas",
    date: "2027-01-08",
    expects: "marries",
    olderName: "Gift ideas.docx",
    newerName: "Gift ideas new.docx",
    olderModified: "2026-12-26T12:00:00-08:00",
    newerModified: "2026-12-29T12:00:00-08:00",
    olderText: text([
      "# Gift Ideas for Next Year",
      "Buy early, for once",
      "- Theo: anything except a bread knife",
      "- Priya: a taller ladder",
    ]),
    newerText: text([
      "# Gift Ideas for Next Year",
      "Buy early, for once",
      "- Priya: a taller ladder",
      "- Dana: warm socks",
      "Nothing that sings",
    ]),
  },
];

export interface CoupleLines {
  older: DocLine[];
  newer: DocLine[];
}

export const linesOf = (couple: CoupleContent): CoupleLines => ({
  older: parseText(couple.olderText),
  newer: parseText(couple.newerText),
});

export const bookingFolder = (booking: BookingContent): string => `${booking.date} ${booking.title}`;
