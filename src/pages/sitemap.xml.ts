// The sitemap lists the page with every picture on it, so that image search finds them all.
import type { APIRoute } from "astro";
import { poster, views } from "../data/poster";
import { site } from "../data/search";
import { onPage, photos, portraits, updated } from "../data/story";

export const GET: APIRoute = () => {
  const images = [...portraits, ...onPage(photos), ...views, poster.wide].map(({ src }) => `    <image:image><image:loc>${new URL(src, site).href}</image:loc></image:image>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${site}</loc>
    <lastmod>${updated}</lastmod>
${images.join("\n")}
  </url>
</urlset>
`, { headers: { "Content-Type": "application/xml" } });
};
