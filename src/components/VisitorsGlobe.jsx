import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Globe from "react-globe.gl";
import { MeshBasicMaterial } from "three";
import "./VisitorsGlobe.css";

const HOUR = 3600e3;
const RANGES = [
  { key: "1h", label: "1h", ms: HOUR },
  { key: "24h", label: "24h", ms: 24 * HOUR },
  { key: "7d", label: "7d", ms: 7 * 24 * HOUR },
  { key: "30d", label: "30d", ms: 30 * 24 * HOUR },
  { key: "all", label: "All", ms: Infinity },
];
// Anything this fresh is red, the color of "you are here" on the whole site, and sends out rings.
const LIVE_MS = 30 * 60e3;
const TIP_ROWS = 5;
// The camera stands far away, in radii from the ground, and its lens is so long that the globe just fills its circle.
const AWAY = 2.9;
const LENS = (Math.asin(1 / (1 + AWAY)) * 360) / Math.PI;
const EDGE = (12 * Math.PI) / 180;

/** The canvas can't use CSS variables, so it gets the colors of styles/base.css by name. */
const color = (name) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
/** For visitors who asked their system for less motion the globe stands still. */
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Rows arrive compact to keep the page small — see visitors.astro.
function inflate([ts, lat, lng, place, client, path, referrer, ip, duration]) {
  return { ts, lat, lng, place, client, path, referrer, ip, duration };
}

/** "48s", "1m 20s", "1h 05m" — or null when the page never reported back. */
function fmtDuration(ms) {
  if (ms == null) return null;
  const total = Math.round(ms / 1000);
  if (total < 60) return `${total}s`;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
  return sec ? `${m}m ${String(sec).padStart(2, "0")}s` : `${m}m`;
}

/** "first visit", "2nd visit", "11th visit" — how many times this address has been here so far. */
function nthVisit(n) {
  if (n === 1) return "first visit";
  const mod100 = n % 100;
  const suffix =
    mod100 >= 11 && mod100 <= 13 ? "th"
    : n % 10 === 1 ? "st"
    : n % 10 === 2 ? "nd"
    : n % 10 === 3 ? "rd"
    : "th";
  return `${n}${suffix} visit`;
}

function median(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function ago(ts, now) {
  const seconds = Math.round((now - ts) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

function host(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function plural(n, word) {
  if (n === 1) return `${n} ${word}`;
  return `${n} ${word}${word.endsWith("s") ? "es" : "s"}`;
}

/** One pin per location; 2 dp (~1 km) folds a city's jittery geo-IP into one. */
function cluster(visits) {
  const groups = new Map();
  for (const visit of visits) {
    if (visit.lat == null || visit.lng == null) continue;
    const key = `${visit.lat.toFixed(2)},${visit.lng.toFixed(2)}`;
    let group = groups.get(key);
    if (!group) {
      group = { key, lat: visit.lat, lng: visit.lng, place: visit.place, visits: [] };
      groups.set(key, group);
    }
    group.visits.push(visit);
  }
  return [...groups.values()].map((group) => ({
    ...group,
    count: group.visits.length,
    latest: group.visits[0].ts,
  }));
}

/** Several parts on one line with a mark between them. Where the line is full, it breaks behind a mark. */
const row = (parts, mark) =>
  parts.filter(Boolean).map((part, i, all) => <Fragment key={i}>{i > 0 && " "}<span>{part}{i < all.length - 1 && mark}</span></Fragment>);
const facts = (...parts) => row(parts, " ·");
const inParts = (place) => row(place.split(", "), ",");

/** What is known about the visits behind a pin. */
function Tip({ group, now }) {
  const ips = [...new Set(group.visits.map((v) => v.ip))];
  const typical = median(group.visits.map((v) => v.duration).filter((d) => d != null));
  const hidden = group.count - TIP_ROWS;
  return (
    <>
      <strong>{inParts(group.place)}</strong>
      <p>{facts(plural(group.count, "visit"), plural(ips.length, "address"), typical != null && `typically ${fmtDuration(typical)}`)}</p>
      <ul>
        {group.visits.slice(0, TIP_ROWS).map((v, i) => (
          <li key={i}>{facts(ago(v.ts, now), v.client, v.path, v.referrer && `from ${host(v.referrer)}`, fmtDuration(v.duration))}</li>
        ))}
      </ul>
      {hidden > 0 && <p>and {plural(hidden, "more visit")}</p>}
      <p className="ips">{facts(...ips.slice(0, 3))}</p>
    </>
  );
}

export default function VisitorsGlobe({ visits: rows }) {
  // Client time, not server time: the tab may sit open for a while.
  const [now] = useState(() => Date.now());
  const visits = useMemo(() => {
    const all = rows.map(inflate).sort((a, b) => a.ts - b.ts);
    // Count each address's visits oldest-first so every row knows its ordinal.
    const seen = new Map();
    for (const v of all) {
      const n = (seen.get(v.ip) ?? 0) + 1;
      seen.set(v.ip, n);
      v.nth = n;
    }
    return all.reverse();
  }, [rows]);

  const [range, setRange] = useState("24h");
  const [land, setLand] = useState([]);
  const [size, setSize] = useState(0);
  const [hovered, setHovered] = useState(null);
  const frameRef = useRef(null);
  const globeRef = useRef(null);
  const tipRef = useRef(null);
  const inside = useRef(false);

  const counts = useMemo(
    () =>
      Object.fromEntries(
        RANGES.map((r) => [r.key, visits.filter((v) => now - v.ts <= r.ms).length]),
      ),
    [visits, now],
  );
  const inRange = useMemo(() => {
    const { ms } = RANGES.find((r) => r.key === range);
    return visits.filter((v) => now - v.ts <= ms);
  }, [visits, range, now]);
  const clusters = useMemo(() => cluster(inRange), [inRange]);
  const live = useMemo(
    () => clusters.filter((c) => now - c.latest <= LIVE_MS),
    [clusters, now],
  );
  const liveCount = live.reduce(
    (n, c) => n + c.visits.filter((v) => now - v.ts <= LIVE_MS).length,
    0,
  );
  const addresses = new Set(inRange.map((v) => v.ip)).size;
  const timed = inRange.map((v) => v.duration).filter((d) => d != null);
  const typicalStay = median(timed);
  const longestStay = timed.length ? Math.max(...timed) : null;

  useEffect(() => {
    fetch("/data/land-110m.geojson")
      .then((res) => res.json())
      .then((geo) => setLand(geo.features))
      .catch(() => {});
  }, []);

  // globe.gl sizes itself to the window unless told otherwise.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new ResizeObserver(([entry]) => setSize(Math.round(entry.contentRect.width)));
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const [colors] = useState(() => ({ water: color("paper"), land: color("hairline"), visit: color("ink"), live: color("mark") }));
  const globeMaterial = useMemo(() => new MeshBasicMaterial({ color: colors.water }), [colors]);
  const aim = (target, ms = 1200) => {
    if (target?.lat == null) return;
    globeRef.current?.pointOfView({ lat: target.lat, lng: target.lng, altitude: AWAY }, still() ? 0 : ms);
  };

  const onReady = () => {
    const globe = globeRef.current;
    const camera = globe.camera();
    const controls = globe.controls();
    // Dev-only handle so the globe can be driven from a test harness.
    if (import.meta.env.DEV) window.__globe = globe;
    camera.fov = LENS;
    camera.updateProjectionMatrix();
    controls.maxDistance = 100 * (1 + AWAY);
    controls.autoRotate = !still();
    controls.autoRotateSpeed = 0.35;
    globe.scene().onBeforeRender = (renderer, scene) => {
      const distance = camera.position.length() / 100;
      // The land stays under the finger that turns it.
      controls.rotateSpeed = 0.085 * (distance - 1);
      // Seen from the side a pin is only a thick stroke on the line, so close to the edge there is none.
      const edge = Math.acos(1 / distance) - EDGE;
      scene.traverse((thing) => {
        if (thing.__globeObjType !== "point" && thing.__globeObjType !== "ring") return;
        thing.visible = thing.position.angleTo(camera.position) < edge;
        thing.layers.set(thing.visible ? 0 : 1);
      });
    };
    aim(clusters[0] ?? { lat: 30, lng: -40 });
  };

  // Switching ranges swings the camera to the newest pin that survives the filter.
  useEffect(() => {
    aim(clusters[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range]);

  // Hold still while a pin is under the cursor, so that its box stays put. After a tap it stays until the next one somewhere else.
  useEffect(() => {
    const controls = globeRef.current?.controls?.();
    if (controls) controls.autoRotate = !hovered && !still();
    if (!hovered) return;
    const close = ({ target }) => frameRef.current.contains(target) || setHovered(null);
    addEventListener("pointerdown", close);
    return () => removeEventListener("pointerdown", close);
  }, [hovered]);
  // The library goes on looking for pins where a mouse was last, also when it has left.
  const leave = ({ pointerType }) => {
    if (pointerType !== "mouse") return;
    inside.current = false;
    setHovered(null);
  };

  // The box opens above or below its pin, where the window has more room, and is always whole.
  useLayoutEffect(() => {
    const box = tipRef.current;
    if (!box) return;
    const frame = frameRef.current;
    const pin = globeRef.current.getScreenCoords(hovered.lat, hovered.lng);
    const left = frame.offsetLeft + pin.x;
    const top = frame.getBoundingClientRect().top + pin.y;
    const wish = top > innerHeight / 2 ? top - 16 - box.offsetHeight : top + 16;
    const inside = Math.max(8, Math.min(wish, innerHeight - 8 - box.offsetHeight));
    box.style.left = `${left}px`;
    box.style.top = `${frame.offsetTop + pin.y + inside - top}px`;
    box.style.transform = `translateX(${(-100 * left) / box.offsetParent.clientWidth}%)`;
  }, [hovered]);

  const byCount = [...clusters].sort((a, b) => b.count - a.count).slice(0, 8);
  const maxCount = byCount[0]?.count ?? 1;
  const rangeLabel = RANGES.find((r) => r.key === range).label;
  const pixel = 88.2 / size;                              // one pixel in the middle of the globe, in degrees

  return (
    <main className="live-view">
      <header>
        <h1>Visitors</h1>
        <p className={`pulse ${liveCount > 0 ? "on" : ""}`}>
          {liveCount > 0 ? `${liveCount} here in the last 30 min` : "quiet right now"}
        </p>
        <div className="ranges words" role="tablist" aria-label="Time range">
          {RANGES.map((r) => (
            <button
              key={r.key}
              role="tab"
              type="button"
              aria-selected={range === r.key}
              className="word"
              onClick={() => setRange(r.key)}
            >
              <span>{r.label}</span>
              <small>{counts[r.key]}</small>
            </button>
          ))}
        </div>
      </header>

      <dl className="numbers">
        <Figure label="Right now" value={liveCount} note="last 30 min" />
        <Figure label="Visits" value={inRange.length} note={range === "all" ? "all time" : `last ${rangeLabel}`} />
        <Figure label="Addresses" value={addresses} note="distinct IPs" />
        <Figure label="Locations" value={clusters.length} note="on the globe" />
        <Figure
          label="Time on page"
          value={typicalStay != null ? fmtDuration(typicalStay) : "—"}
          note={timed.length ? `median of ${timed.length}` : "no reports yet"}
        />
        <Figure label="Longest stay" value={longestStay != null ? fmtDuration(longestStay) : "—"} note="in range" />
      </dl>

      <div className="stage">
        {/* The wheel moves the page. Two fingers, or Ctrl and the wheel, bring the globe closer. */}
        <div
          className="globe-frame"
          ref={frameRef}
          onPointerEnter={() => (inside.current = true)}
          onPointerLeave={leave}
          onWheelCapture={(event) => event.ctrlKey || event.stopPropagation()}
        >
          {size > 0 && (
            <Globe
              ref={globeRef}
              width={size}
              height={size}
              backgroundColor="rgba(0,0,0,0)"
              globeMaterial={globeMaterial}
              showAtmosphere={false}
              hexPolygonsData={land}
              hexPolygonResolution={3}
              hexPolygonMargin={0.55}
              hexPolygonUseDots
              hexPolygonColor={() => colors.land}
              pointsData={clusters}
              pointLat="lat"
              pointLng="lng"
              pointColor={(c) => (now - c.latest <= LIVE_MS ? colors.live : colors.visit)}
              pointAltitude={0.004}
              pointRadius={(c) => (5.5 + Math.log2(c.count)) * pixel}
              pointsTransitionDuration={still() ? 0 : 600}
              onPointHover={(pin) => setHovered(inside.current ? pin : null)}
              ringsData={still() ? [] : live}
              ringLat="lat"
              ringLng="lng"
              ringColor={() => (t) => colors.live + Math.round(255 * (1 - t)).toString(16).padStart(2, "0")}
              ringMaxRadius={20 * pixel}
              ringPropagationSpeed={8 * pixel}
              ringRepeatPeriod={1200}
              onGlobeReady={onReady}
            />
          )}
        </div>
        {hovered && <div className="tip" ref={tipRef}><Tip group={hovered} now={now} /></div>}
        <p className="legend" aria-hidden="true">
          <span><i /> visit</span>
          <span><i className="live" /> last 30 min</span>
        </p>
      </div>

      <section className="places">
        <h2>Visits by location</h2>
        {byCount.length === 0 ? (
          <p className="empty">No located visits in this range.</p>
        ) : (
          <ol>
            {byCount.map((c) => (
              <li key={c.key}>
                <button type="button" onClick={() => aim(c, 900)} onMouseEnter={() => aim(c, 900)}>
                  <span>{inParts(c.place)}</span>
                  <i style={{ transform: `scaleX(${c.count / maxCount})` }} />
                  <b>{c.count}</b>
                </button>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="recent">
        <h2>Recent</h2>
        {inRange.length === 0 ? (
          <p className="empty">Nothing in this range yet.</p>
        ) : (
          <ol className="feed">
            {inRange.map((v, i) => (
              <li key={`${v.ts}-${v.ip}-${i}`} onMouseEnter={() => aim(v, 700)}>
                <p>{inParts(v.place)}</p>
                <time dateTime={new Date(v.ts).toISOString()}>{ago(v.ts, now)}</time>
                <p className="details">
                  {facts(
                    v.client,
                    nthVisit(v.nth),
                    v.duration != null && `stayed ${fmtDuration(v.duration)}`,
                    v.referrer && `from ${host(v.referrer)}`,
                    v.path !== "/" && v.path,
                    v.lat == null && "no coordinates",
                  )}
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}

/** A large number with its meaning beside it. */
function Figure({ label, value, note }) {
  return (
    <div>
      <dt><span>{label}</span> <small>{note}</small></dt>
      <dd>{value}</dd>
    </div>
  );
}
