/**
 * Turns Vercel's edge geo headers + user agent into a sentence a human
 * can read at a glance in the Runtime Logs.
 */

// Vercel sends region codes ("TX"), not names. Intl handles countries but
// not subdivisions, so the common ones are spelled out here and anything
// else falls through as its raw code.
const REGIONS: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California",
  CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "Washington DC",
  FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois",
  IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana",
  ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan",
  MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana",
  NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey",
  NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota",
  OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania",
  RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota",
  TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia",
  WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
  ON: "Ontario", QC: "Quebec", BC: "British Columbia", AB: "Alberta",
  MB: "Manitoba", SK: "Saskatchewan", NS: "Nova Scotia",
  NB: "New Brunswick", NL: "Newfoundland",
};

const countryNames = new Intl.DisplayNames(["en"], { type: "region" });

function countryName(code: string) {
  try {
    return countryNames.of(code) ?? code;
  } catch {
    return code;
  }
}

export type Place = {
  city: string | null;
  region: string | null;
  country: string | null;
  lat: number | null;
  lng: number | null;
  /** "Austin, Texas, United States" — skipping whatever Vercel couldn't resolve. */
  place: string;
  /** Their clock, as "Europe/Helsinki". */
  tz: string | null;
};

function coordinate(value: string | null) {
  if (value == null) return null;
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : null;
}

/** City arrives percent-encoded ("San%20Francisco"); a malformed one is worth less than no city. */
function decodeCity(raw: string | null) {
  if (!raw) return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/** Only a name that Intl knows, because it throws at every other one. */
function timeZone(name: string | null) {
  try {
    return name && new Intl.DateTimeFormat("en", { timeZone: name }).resolvedOptions().timeZone;
  } catch {
    return null;
  }
}

export function parsePlace(headers: Headers): Place {
  const city = decodeCity(headers.get("x-vercel-ip-city"));
  const regionCode = headers.get("x-vercel-ip-country-region");
  const countryCode = headers.get("x-vercel-ip-country");

  // A named region reads well ("Austin, Texas"). A bare code does not, so
  // it only earns its place when there is no city to carry the detail.
  const regionName = regionCode ? REGIONS[regionCode] : null;
  const region =
    regionName && regionName !== city ? regionName
    : !city && regionCode ? regionCode
    : null;

  const country = countryCode ? countryName(countryCode) : null;
  const parts = [city, region, country].filter(Boolean);

  return {
    city,
    region,
    country,
    lat: coordinate(headers.get("x-vercel-ip-latitude")),
    lng: coordinate(headers.get("x-vercel-ip-longitude")),
    place: parts.length ? parts.join(", ") : "an unknown location",
    tz: timeZone(headers.get("x-vercel-ip-timezone")),
  };
}

type Names = [string, RegExp][];
const nameIn = (names: Names, ua: string) => names.find(([, sign]) => sign.test(ua))?.[0] ?? null;

// Apps open links in a browser of their own. Most of them never say which page
// the link was on, so the app is all that tells where somebody comes from.
const APPS: Names = [
  ["LinkedIn", /LinkedInApp/], ["Instagram", /Instagram/], ["Threads", /Barcelona/], ["WeChat", /MicroMessenger/],
  ["Messenger", /messenger|orca-/i], ["Facebook", /FBA[NV]|FB_IAB/], ["X", /Twitter/], ["Slack", /Slack/], ["Reddit", /Reddit/],
  ["TikTok", /TikTok|musical_ly|BytedanceWebview/], ["Snapchat", /Snapchat/], ["Pinterest", /Pinterest/], ["Discord", /discord/i],
  ["Telegram", /Telegram/], ["LINE", /\bLine\//], ["Google", /\bGSA\//],
];

// The order matters: nearly all of them also call themselves Chrome or Safari.
const BROWSERS: Names = [
  ["Edge", /Edg(A|iOS)?\//], ["Opera", /OP[RT]\//], ["Samsung Internet", /SamsungBrowser\//], ["DuckDuckGo", /DuckDuckGo\/|Ddg\//],
  ["Firefox", /Firefox\/|FxiOS\//], ["Chrome", /Chrome\/|CriOS\//], ["Safari", /Safari\//],
];

const SYSTEMS: Names = [
  ["iPhone", /iPhone|iPod/], ["iPad", /iPad/], ["Android", /Android/], ["ChromeOS", /CrOS/], ["macOS", /Mac OS X/], ["Windows", /Windows/], ["Linux", /Linux/],
];

// Every browser begins like one, and none of them has an address in its name.
// There are phones called Cubot.
const BOT = /^(?!Mozilla\/|Opera\/)|https?:|compatible;|(?<!cu)bot|crawl|spider|slurp|preview|headless|lighthouse|inspection|screenshot|prerender/i;

export type Client = {
  /** "Chrome on macOS", "LinkedIn on iPhone" — enough to recognise yourself in the log, no more. */
  client: string;
  app: string | null;
  device: "phone" | "tablet" | "computer";
  /** Nobody: a crawler, or a service that makes a preview of the page. */
  bot: boolean;
};

export function describeClient(ua: string | null): Client {
  if (!ua) return { client: "an unknown client", app: null, device: "computer", bot: true };

  const app = nameIn(APPS, ua);
  const system = nameIn(SYSTEMS, ua);
  const browser = app ?? nameIn(BROWSERS, ua) ?? "an unknown browser";

  return {
    client: system ? `${browser} on ${system}` : browser,
    app,
    // Only an Android tablet leaves out "Mobile". An iPad calls itself a Mac, see readVisits.
    device: /iPad|Tablet|^(?!.*Mobile).*Android/.test(ua) ? "tablet" : /iPhone|iPod|Android/.test(ua) ? "phone" : "computer",
    bot: BOT.test(ua),
  };
}

/** First entry of x-forwarded-for is the real client; the rest are proxies. */
export function clientIp(headers: Headers, fallback?: string) {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return headers.get("x-real-ip") ?? fallback ?? "unknown IP";
}
