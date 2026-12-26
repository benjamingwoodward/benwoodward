import type { APIRoute } from "astro";
import { checkTrip } from "../../lib/trip";
import { clientIp, describeClient, parsePlace } from "../../lib/visitor";
import { recordDuration, recordTrip, recordVisit } from "../../lib/visits";

// One of only a few server-rendered routes; everything else stays static.
export const prerender = false;

/** No page of this site ever sends more than this, in bytes. */
const LIMIT = 16 * 1024;

/** What the page sent, or null for anything that no page of this site sends. */
async function bodyOf(request: Request) {
  if (Number(request.headers.get("content-length")) > LIMIT) return null;
  try {
    const text = await request.text();
    const body = text.length > LIMIT ? null : JSON.parse(text);
    // Ids are client-made, so only a plain token is allowed into a key name.
    return typeof body?.id === "string" && /^[A-Za-z0-9-]{8,64}$/.test(body.id) ? body : null;
  } catch {
    return null;
  }
}

/** An address on the web, or null. As a URL it holds nothing that a log or a chat could take for more than text. */
function addressOf(url: unknown, base?: string) {
  try {
    const address = new URL(String(url), base);
    return /^(https?|android-app):$/.test(address.protocol) ? address : null;
  } catch {
    return null;
  }
}

const hostOf = ({ hostname }: URL) => hostname.replace(/^www\./, "");

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const { headers } = request;
  // Nothing to say back to the browser, whatever it sent.
  const done = () => new Response(null, { status: 204 });

  // Whoever looks at a preview of the site is no visitor. It also shares the list with the live site, which may not understand what a newer page says.
  if (process.env.VERCEL_ENV === "preview") return done();

  const body = await bodyOf(request);
  if (!body) return done();
  const { id } = body;
  const { client, app, device, bot } = describeClient(headers.get("user-agent"));

  // A later report of how it goes on: update, never re-record —
  // even a malformed one must not masquerade as a fresh visit.
  if ("duration" in body) {
    const ms = body.duration;
    if (bot || typeof ms !== "number" || !(ms >= 0 && ms <= 86_400_000)) return done();
    const trip = checkTrip(body.trip);
    await (trip ? recordTrip(id, ms, trip) : recordDuration(id, ms)).catch((error) =>
      console.error("report sink failed:", error),
    );
    return done();
  }

  const path = addressOf(body.path, request.url)?.pathname.slice(0, 200) ?? "/";
  // The Referer header on a beacon is the page that sent it, so the page
  // passes document.referrer instead — and its own pages say nothing.
  const from = addressOf(body.referrer);
  const referrer = from && hostOf(from) !== hostOf(new URL(request.url)) ? from.href.slice(0, 500) : null;

  const ip = clientIp(headers, clientAddress);
  const { place, city, region, country, lat, lng, tz } = parsePlace(headers);

  const sentence =
    `Visitor from ${place} (${ip}) opened ${path} using ${client}` +
    (referrer ? `, arriving from ${referrer}` : "") +
    ".";

  await recordVisit({
    id,
    ts: Date.now(),
    sentence,
    ip,
    place,
    client,
    path,
    referrer,
    lat,
    lng,
    city,
    region,
    country,
    tz,
    device,
    ...(app && { app }),
    ...(bot && { bot }),
  });

  return done();
};
