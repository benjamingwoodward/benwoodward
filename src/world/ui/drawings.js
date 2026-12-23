// Ten small front views, one per place: for the cards, the road line on the ending, and the article.
// Each stands on the line y = 60 of a 64 x 64 field. Lines take their color and weight from the style sheet.
// Class "fine" marks detail that is left out when the drawing is small, and "on-paint" what lies on light paint: on dark paper those lines are ink.

export const drawings = {
  // the instruction sign on the beach
  start: `
    <path d="M20 60V14M44 60V14M14 60h36"/>
    <path d="M10 16h44v20H10z"/>
    <path d="M14 42h31l6 5-6 5H14z"/>
    <path class="fine on-paint" d="M15 21h24M15 25.5h33M15 30h18M19 47h20m-4-3 4 3-4 3"/><path class="fine" d="M17 60c1-3-1-4 0-7M47 60c-1-3 2-4 1-6"/>`,

  // a sheet of graph paper with a machine on it, and the pencil
  child: `
    <path d="M8 9h33v14M41 48v12H8V9"/>
    <path class="on-paint" d="M13 30a9 9 0 0 1 18 0v4H13z"/><circle class="on-paint" cx="17" cy="38" r="4"/><circle class="on-paint" cx="28" cy="38" r="4"/>
    <path d="m57 10-4-4-4 1-23 40-1 9 8-5 23-39zM49 7l8 5"/>
    <path class="fine on-paint" d="M8 15.5h33M8 22h33M8 28.5h5M8 35h5M8 41.5h5M8 48h17M8 54.5h16M14.6 9v14M21.2 9v12M27.8 9v13M34.4 9v14M14.6 44v16M21.2 42v18M27.8 53v7M34.4 47v13M26 47l7 4M22 30l6-4"/>`,

  // the robot arm under the roof of the workshop
  shed: `
    <path d="M6 60V27L32 8l26 19v33M2 60h60M3 29.5 32 8l29 21.5"/>
    <path d="M20 60v-5h14v5M27 55V44"/><circle cx="27" cy="41" r="3.2"/>
    <path d="m29 38.5 9-10"/><circle cx="40" cy="26" r="2.8"/><path d="m42.3 27.7 5.7 7.3M45 38.5l3-3.5 4.5 1.5M45 38.5v4.5M52.5 36.5l.5 5"/>
    <path class="fine" d="M11 60V34M53 60V46M32 8V4M32 4h6v3h-6M23 55l4-4 4 4M44 60v-6h8v6M44 57h8M12 31v6h6v-6zM15 31v6"/>`,

  // the first shop, with its awning out
  shop: `
    <path d="M9 60V13h46v47M5 60h54M6 13h52M9 13V8h46v5"/>
    <path d="M11 24h42l4 10H7z"/><path d="M7 34a4.17 4.17 0 0 0 8.33 0 4.17 4.17 0 0 0 8.34 0 4.17 4.17 0 0 0 8.33 0 4.17 4.17 0 0 0 8.33 0 4.17 4.17 0 0 0 8.34 0A4.17 4.17 0 0 0 57 34"/>
    <path d="M15 42h18v12H15zM39 60V42h11v18"/>
    <path class="fine on-paint" d="m18 24-2.7 10M25 24l-1.3 10M32 24v10M39 24l1.3 10M46 24l2.7 10"/><path class="fine" d="M20 18.5h24M42 45h5v7h-5zM42 55.5h2M15 57h18M18 54v-5h5v5M25 54v-7h5v7"/>`,

  // the billboard beside the road: three wins
  hack: `
    <path d="M6 10h52v26H6zM3 40h58M29 40v20M35 40v20M22 60h20M10 36v4M54 36v4"/>
    <path d="m18 16 1.9 4.1 4.5.5-3.4 3 1 4.4-4-2.3-4 2.3 1-4.4-3.4-3 4.5-.5zM32 16l1.9 4.1 4.5.5-3.4 3 1 4.4-4-2.3-4 2.3 1-4.4-3.4-3 4.5-.5zM46 16l1.9 4.1 4.5.5-3.4 3 1 4.4-4-2.3-4 2.3 1-4.4-3.4-3 4.5-.5z"/>
    <path class="fine" d="M12 32h40M14 10V6h3M30 10V6h3M46 10V6h3M29 46h6M29 52h6M8 40v3M56 40v3M16 40v3M48 40v3"/>`,

  // the cathedral over the old town, all roofs steep for the snow
  finland: `
    <path d="M22 60V32L38 6l16 26v28M2 60h60"/><path d="M19.5 34 38 4l18.5 30"/>
    <path d="M4 60V44l8-9 8 9v16M2 46l10-11 10 11"/>
    <path d="M34 60v-9a4 4 0 0 1 8 0v9"/><circle cx="38" cy="38" r="3.6"/>
    <path class="fine" d="M38 4V0M36 1.5h4M38 16v10M33.5 21h9M28 34v7M31 34v7M45 34v7M48 34v7M27 60V48M49 60V48M9 60v-8h6v8M9 43h6v5H9zM12 43v5M22 45h32"/>`,

  // the finisher's medal, with the kilometers on it
  run: `
    <path d="M19 4h9l6 17M45 4h-9l-6 17M28 4l4 11.5L36 4"/>
    <circle cx="32" cy="42" r="17"/><circle cx="32" cy="42" r="13"/><path d="M28 21h8v4.2h-8z"/>
    <path class="fine" d="M23 4l6 17M41 4l-6 17"/><path class="fine on-paint" d="M32 29v3M32 52v3M22.8 32.8l2.1 2.1M39.1 49.1l2.1 2.1M41.2 32.8l-2.1 2.1M24.9 49.1l-2.1 2.1"/>
    <path class="on-paint" d="M28.6 47V37l-5.4 7.2h7.6M33.6 39.9c0-1.8 1.4-2.9 3.2-2.9s3.2 1.1 3.2 2.8c0 1.4-.8 2.3-2 3.4L33.5 47h7"/>`,

  // a flask of spring water
  pure: `
    <path d="M25 6h14M27 6v17L12.5 52.5A5 5 0 0 0 17 60h30a5 5 0 0 0 4.5-7.5L37 23V6"/>
    <path d="M18.5 41c4.5-3.5 9 3 13.5 0s9 3 13.5 0"/>
    <path class="on-paint" d="M32 11c2.3 3 3.4 4.7 3.4 6.5a3.4 3.4 0 0 1-6.8 0c0-1.8 1.1-3.5 3.4-6.5z"/>
    <path class="fine" d="M40.5 35h-5M43.5 47h-5M46.5 53h-5M24 50h.1M30 54h.1M35 49h.1M27 45.5h.1"/>`,

  // parcels on the belt
  redo: `
    <path d="M4 48h56M4 56h56M4 48a4 4 0 0 0 0 8M60 48a4 4 0 0 1 0 8"/>
    <path d="M12 48V20h26v28M38 48V32h16v16M12 20l5-6h26l-5 6M43 14v18M22 20v9h6v-9l4-6h-6z"/>
    <path class="fine" d="M12 60v-4M52 60v-4M9 52h.1M17 52h.1M25 52h.1M33 52h.1M41 52h.1M49 52h.1M56 52h.1"/><path class="fine on-paint" d="M16 42h8M16 45h5M46 32v5h4v-5M30 44l3-3 3 3M33 41v5"/>`,

  // the lighthouse on the summit
  top: `
    <path d="M24 56l3-32h10l3 32M23 24h18M26 24v-9h12v9M24.5 15 32 8l7.5 7zM32 8V4"/>
    <path d="M6 60c5-1 7-4 13-4h26c6 0 8 3 13 4"/>
    <path d="M20 18 5 13M20 21 5 24M44 18l15-5M44 21l15 3"/>
    <path class="fine on-paint" d="M26.2 33h11.6M25.3 42h13.4M30 56v-6a2 2 0 0 1 4 0v6M30 15v9M34 15v9M31 36.5h2v3h-2z"/><path class="fine" d="M23 24v-3h18v3"/>`,
};
