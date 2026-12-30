// An architectural study of the first bend. The quay, clock and moving
// wheel share their centres and proportions with art/chapters/cities/london.py.
const { cos, min, max, PI, sin } = Math;
const TAU = PI * 2;
const ink = '#e1f2ff', ice = '#a7d0ff', etch = '#749fda', faint = '#82b5ec7a';
const gold = '#ffdf9a', lit = '#fff2c9', wall = '#173e78', shade = '#102854', slate = '#23508c';

export function drawLondon(ctx, project, scale, alpha, t) {
  const width = min(1.15, .48 + scale * .041);
  const fine = min(1, max(0, (scale - 4) / 5));

  // Group fine work into single strokes and let it fall away as the
  // camera rises, before the hatching can turn solid on a small screen.
  function stroke(points, color = ink, weight = 1, fill) {
    ctx.beginPath();
    let move = true;
    for (const xyz of points) {
      if (!xyz) { move = true; continue; }
      const p = project(...xyz);
      if (!p) return;
      if (move) ctx.moveTo(p[0], p[1]);
      else ctx.lineTo(p[0], p[1]);
      move = false;
    }
    if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
    ctx.strokeStyle = color; ctx.lineWidth = weight * width; ctx.stroke();
  }
  function etched(points, color = ice, weight = .7) {
    if (!fine) return;
    const before = ctx.globalAlpha;
    ctx.globalAlpha *= fine;
    stroke(points, color, weight);
    ctx.globalAlpha = before;
  }
  function ring(p, radius, color, weight, fill, n = 48) {
    const loop = [];
    for (let i = 0; i <= n; i++) loop.push(p(radius * cos(i * TAU / n), radius * sin(i * TAU / n)));
    stroke(loop, color, weight, fill);
  }
  function glow(xyz, size, tint) {
    const p = project(...xyz);
    if (!p) return;
    const r = size * scale;
    const gradient = ctx.createRadialGradient(...p, 0, ...p, r);
    gradient.addColorStop(0, tint);
    gradient.addColorStop(1, '#ffce6d00');
    ctx.fillStyle = gradient;
    ctx.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r);
  }
  function box(x, y, z, w, h, d, front = wall, top = slate, edge = ice) {
    const left = x - w / 2, right = x + w / 2, back = z - d / 2, side = z + d / 2, up = y + h;
    // At the start the eye is below the cornice. Its far edge would
    // otherwise project down across the glass and the XII.
    const a = project(left,up,back), b = project(left,up,side);
    const c = project(left,y,back), e = project(right,up,back);
    if (a && b && c && (b[0]-a[0])*(c[1]-a[1]) > (c[0]-a[0])*(b[1]-a[1])) {
      stroke([[left,y,back], [left,y,side], [left,up,side], [left,up,back]], etch, .92, shade);
    }
    stroke([[left,y,side], [right,y,side], [right,up,side], [left,up,side]], edge, 1, front);
    if (a && b && e && (e[0]-a[0])*(b[1]-a[1]) > (b[0]-a[0])*(e[1]-a[1])) {
      stroke([[left,up,back], [right,up,back], [right,up,side], [left,up,side]], edge, .9, top);
    }
  }
  function spire(x, y, z, r, h, tip) {
    const peak = [x, y + h, z];
    stroke([[x-r,y,z-r], [x-r,y,z+r], peak], ice, .96, shade);
    stroke([[x-r,y,z+r], [x+r,y,z+r], peak], ink, 1.1, slate);
    stroke([peak, [x, y + h + tip, z]], gold, 1.22);
  }
  // Draw the rear rim first. Each capsule stays upright as the wheel turns.
  function wheel() {
    const p = (x, y, d = 0) => [-108.15 + x, 14.3 + y, -263.9 + d];
    const spokes = [], truss = [], rigging = [];
    ring((x,y) => p(x,y,-.63), 7.27, etch, .88, null, 80);
    for (let i = 0; i < 64; i++) {
      const a = i * TAU / 64 + t * .115;
      const point = (r, angle = a) => p(r * cos(angle), r * sin(angle));
      if (!(i % 2)) {
        const tip = point(6.94);
        spokes.push(p(.54*cos(a-.18),.54*sin(a-.18),-.7), tip, null);
        rigging.push(p(.56*cos(a+.18),.56*sin(a+.18),.42), tip, null);
      }
      truss.push(point(6.94), point(7.34, a + PI / 64), point(6.94, a + TAU / 64), null);
    }
    stroke(spokes, ice, .55);
    etched(rigging, etch, .55);
    etched(truss, ice, .78);
    for (const r of [6.94, 7.34]) ring(p, r, ink, 1.12, null, 80);
    for (let i = 0; i < 16; i++) {
      const a = i * TAU / 16 + t * .115, x = 7.72 * cos(a), y = 7.72 * sin(a);
      const pod = (u,v) => p(x + u, y + v * .71, .08);
      ring(pod, .56, ink, 1.04, wall, 20);
      stroke([pod(-.49,-.25), pod(.49,-.25)], i % 4 ? ice : gold, 1.23);
      etched([pod(-.38,.43),pod(.38,.43),null,pod(-.22,.49),pod(-.22,-.22),null,
        pod(.22,.49),pod(.22,-.22),null,pod(-.43,-.42),pod(.43,-.42)], ice);
    }
    // The steel spindle cantilevers out of the wheel. The bearings and
    // A-frame stay still while the outer spoke flange turns with the rim.
    const hub = (x,y) => p(x,y,.75);
    ring((x,y) => p(x,y,-.73), .69, ice, 1, slate, 24);
    stroke([p(0,.66,-.73),hub(0,.66),hub(0,-.66),p(0,-.66,-.73)],ice,.95,shade);
    for (const j of [-1,1]) {
      const foot = (w,y) => p(j*(3.21+w), -8.9+y, 2);
      stroke([hub(j*.34,0), foot(.26,0), foot(-.26,0), hub(-j*.06,0)], ink, 1, slate);
      etched([hub(j*.2,0),foot(.04,0),null,foot(-.31,.25),foot(.33,.25)], ice);
      stroke([foot(-.43,0),foot(.43,0),foot(.43,.2),foot(-.43,.2)], ice,.89,shade);
    }
    ring(hub, .69, ink, 1.18, shade, 32);
    const bolts = [];
    for (let i=0;i<16;i++) {
      const a = i*TAU/16 + t*.115;
      bolts.push(hub(.45*cos(a),.45*sin(a)),hub(.6*cos(a),.6*sin(a)),null);
    }
    etched(bolts, ice, 1.1);
    ring(hub, .4, gold, 1, slate, 24);
    ring(hub, .22, ice, 1, wall, 16);
    ring(hub, .073, lit, .9, gold, 12);
  }
  // Stained glass, gilded spandrels and engraved numerals. Constructed
  // directly on both façades so the lettering foreshortens with the dial.
  function dial(face, front) {
    const at = (u,v) => face(u, 22.1 + v, 2.32);
    const a = project(...at(-1,0)), b = project(...at(1,0));
    if (!a || !b || b[0] <= a[0]) return;
    const size = Math.hypot(a[0] - b[0], a[1] - b[1]) * .5;
    const macro = min(1, max(0, (size - 16) / 21));
    const weight = min(2.8, max(1, size / 87));
    const outer = size > 33 ? 132 : 48;
    const frame = (r,color,w) => stroke([at(-r,-r), at(r,-r), at(r,r), at(-r,r), at(-r,-r)], color, w);
    const polar = (q, r, u = 0) => at(r * sin(q) + u * cos(q), r * cos(q) - u * sin(q));
    stroke([at(-2.03,-2.03), at(2.03,-2.03), at(2.03,2.03), at(-2.03,2.03)], gold, 1.5, shade);
    if (macro) {
      ctx.globalAlpha = alpha * macro;
      frame(2.1, ink, 1.08);
      frame(1.97, ice, .84);
      for (const i of [-1,1]) for (const j of [-1,1]) {
        const p = (x,y) => at(i * x, j * y);
        const petal = [];
        // Four quatrefoils with vine tracery in the spaces between.
        for (let k = 0; k <= 56; k++) {
          const q = TAU * k / 56, r = .275 + .068 * cos(4*q);
          petal.push(p(1.55 + cos(q) * r, 1.55 + sin(q) * r));
        }
        stroke(petal, gold, 1.05, wall);
        ring((x,y) => p(1.55+x,1.55+y), .113, ink, .93, slate, 16);
        const leaves = [];
        for (const flip of [false,true]) {
          const v = (x,y) => flip ? p(y,x) : p(x,y);
          leaves.push(v(.29,1.91), v(1.27,1.91), v(1.1,1.76), v(.63,1.81), v(1,1.64), v(1.38,1.78), null,
            v(1.5,1.83), v(1.88,1.87), v(1.76,1.71), null, v(1.5,1.66), v(1.54,1.87), null);
        }
        stroke(leaves, ice, .9);
        ring((x,y) => p(1.02+x,1.8+y), .047, gold, .83, gold, 12);
        ring((x,y) => p(1.8+x,1.02+y), .047, gold, .83, gold, 12);
        // The Corinthian surround and small carved diamond mouldings.
        const trim = [];
        for (let k = 0; k < 9; k++) {
          const h = .11 + k * .23;
          trim.push(p(2.19,h-.1),p(2.25,h),p(2.19,h+.1),p(2.13,h),p(2.19,h-.1),null);
        }
        stroke(trim, ice, .79);
      }
      ctx.globalAlpha = alpha;
    }
    ring(at, 1.88, ink, 1.32 * weight, wall, outer);
    ring(at, 1.80, gold, 1.1 * weight, shade, outer);
    ring(at, 1.61, ice, 1.1, '#102d63', outer);
    ring(at, 1.12, gold, 1.2 * weight, '#215a92', outer);
    const minutes = [], hours = [], tracery = [], numbers = [];
    for (let i = 0; i < 60; i++) {
      const q = i * TAU / 60, major = !(i % 5);
      minutes.push(polar(q,1.63),polar(q,1.79),null);
      if (!major) continue;
      hours.push(polar(q,1.24 + .4 * macro),polar(q,1.79),null);
      if (!macro) continue;
      for (const sign of [-1,1]) {
        const v = (r,u) => polar(q, r, u * sign);
        tracery.push(v(.18,0),v(.73,.13),v(.93,.095),v(1.03,0),null,
          v(.24,.032),v(.6,.128),v(.91,.102),null,v(.49,.136),v(1.025,.275),null);
      }
      // Stroke the three letterforms along each tangent, with fine serifs.
      const roman = ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i/5];
      const glyphWidth = l => l === 'I' ? .121 : .196;
      let cursor = -[...roman].reduce((sum, l) => sum + glyphWidth(l), 0) / 2;
      for (const l of roman) {
        const w = glyphWidth(l), middle = cursor + .5*w;
        const v = (x,h) => polar(q,1.38+h,middle+x);
        for (const sign of l === 'I' ? [0] : [-1,1]) {
          const start = .074 * sign, end = l === 'V' ? 0 : -start;
          numbers.push(v(start-.036,.148),v(start+.036,.148),null,v(start,.148),v(end,-.148),null,
            v(end-.036,-.148),v(end+.036,-.148),null);
        }
        cursor += w;
      }
    }
    etched(minutes, ice, .89 * weight);
    stroke(hours, gold, 1.92 * weight);
    if (macro) {
      ctx.globalAlpha = alpha * macro;
      ring(at, 1.055, ice, 1.1 * weight, null, outer);
      ring(at, .71, ice, .65 * weight, null, outer);
      ring(at, .28, ink, .65 * weight);
      stroke(tracery, ice, .88 * weight);
      stroke(numbers, lit, 1.49 * weight);
      ctx.globalAlpha = alpha;
    }
    if (front) glow(at(0,0), 2.7, '#ffe89b3a');
    // The same 10:09 as the painted clock. A short glint runs along the
    // brass as the eye leaves the clock and the road comes into view.
    for (const [q, r] of [[-1.04,.91], [.91,1.34]]) {
      const v = (s,w = 0) => polar(q, s * r, w);
      if (macro) {
        stroke([v(-.18),v(.06,.045),v(.45,.034),v(.6,.101),v(.77,.042),v(1),
          v(.77,-.042),v(.6,-.101),v(.45,-.034),v(.06,-.045)], shade, 1.6*weight, gold);
        stroke([v(.51),v(.6,.044),v(.71),v(.6,-.044)], lit, .89 * weight, shade);
      } else {
        stroke([v(0),v(1)], shade, 4);
        stroke([v(0),v(1)], lit, 2.24);
      }
    }
    ring(at, .116, gold, 1.23, shade, 16);
    ring(at, .059, lit, 1.12, gold, 16);
    if (front && t < 1.05) {
      const phase = min(1,t / 1.05);
      const q = .91 + 2.43 * (phase * phase * (3 - 2*phase));
      ctx.globalAlpha = alpha * sin(phase * PI);
      glow(polar(q,1.77), .57, '#ffcf67ed');
      ring((x,y) => at(x + 1.77*sin(q),y + 1.77*cos(q)), .037, lit, 1, lit, 10);
      ctx.globalAlpha = alpha;
    }
  }
  function tower(x, z) {
    box(x, 5.4, z, 4.9, .68, 4.9);
    box(x, 6.08, z, 4.2, 13.42, 4.2, wall, slate, ink);
    const faces = [(u,y,d) => [x + u,y,z + d], (u,y,d) => [x - d,y,z + u]];
    for (const face of faces) {
      const ribs = [], glass = [], arch = [];
      for (const u of [-1.94,-1.11,-.37,.37,1.11,1.94]) ribs.push(face(u,6.13,2.1), face(u,19.57,2.1), null);
      for (const h of [6.5,9.55,12.6,15.65]) {
        ribs.push(face(-2.1,h,2.12), face(2.1,h,2.12), null);
        if (fine) for (const u of [-1.48,-.74,0,.74,1.48]) {
          const p = (i,j) => face(u + i, h + j, 2.12);
          arch.push(p(-.22,.38), p(-.22,2.12), p(0,2.5), p(.22,2.12), p(.22,.38), p(-.22,.38), null);
          glass.push(p(0,.4), p(0,2.22), null, p(-.22,1.8), p(.22,1.8), null);
        }
      }
      stroke(ribs, ice, 1.04);
      etched(arch, ink, .86);
      etched(glass, etch, .52);
    }
    box(x,19.1,z,4.51,.34,4.51);
    box(x,19.45,z,4.95,.5,4.95,slate,wall,ink);
    function pinnacle(a, b) {
      box(a,24.61,b,.51,.45,.51);
      spire(a,25.06,b,.32,1.3,.43);
    }
    pinnacle(x-2.08,z-2.08);
    box(x,19.95,z,4.6,4.3,4.6,wall,slate,ink);
    box(x,24.25,z,4.96,.36,4.96,slate,wall,ink);
    for (const y of [19.52,19.84,24.34,24.55]) {
      etched([faces[0](-2.47,y,2.47),faces[0](2.47,y,2.47)], ice, .79);
    }
    // Truncated lower roof, then the open bell chamber and its finial.
    const eaves = [];
    for (const face of faces) {
      const a = u => face(u * 2.3,24.61,2.3), b = u => face(u * 1.04,26.76,1.04);
      stroke([a(-1), a(1), b(1), b(-1)], ink, 1.18, face === faces[0] ? slate : shade);
      for (let j = -4; j <= 4; j++) eaves.push(a(j/5), b(j/5), null);
      for (let j = 1; j < 7; j++) {
        const r = 2.3 - 1.26 * j / 7, y = 24.61 + 2.15 * j / 7;
        eaves.push(face(-r,y,r), face(r,y,r), null);
      }
    }
    etched(eaves, ice, .57);
    box(x,26.76,z,2.18,1.22,2.18,shade);
    for (const face of faces) {
      const slats = [];
      for (let i = -2; i <= 2; i++) slats.push(face(i*.4,26.78,1.1), face(i*.4,27.92,1.1), null);
      stroke(slats, ice, 1.13);
      stroke([face(-1.14,27.23,1.12), face(1.14,27.23,1.12)], gold, .82);
    }
    box(x,27.98,z,2.59,.19,2.59,slate);
    spire(x,28.17,z,1.27,2.39,1.06);
    pinnacle(x+2.08,z+2.08);
    pinnacle(x-2.08,z+2.08);
    glow([x,31.53,z], .92, '#ffd483aa');
    dial(faces[1], false);
    dial(faces[0], true);
  }
  function terrace(x, z, base, floors, count) {
    const pitch = 3.78;
    // Stone coping under the whole row, then each bay from back to front.
    box(x,base-.65,z,pitch*count+.38,.67,5.22,shade);
    const h = floors * 2.18 + .51, top = base+h;
    for (let i = count-1; i >= 0; i--) {
      const a = x + (i - (count-1)/2) * pitch;
      box(a,base,z,pitch,h,4.2,i%2 ? wall : '#1c487e');
      const p = (u,v,d=0) => [a+u,top+v,z+d];
      const r = i%3 === 0 ? 1.9 : 1.56;
      stroke([p(-1.89,0,-2.15),p(-1.89,0,2.15),p(-1.89,r)],ice,.89,shade);
      stroke([p(-1.89,0,2.15),p(1.89,0,2.15),p(1.89,r),p(-1.89,r)],ice,.84,slate);
      box(a+1.22,top+.97,z-.13,.48,1.34,.74,shade);
      if (!fine) continue;
      const cuts = [p(-1.9,-.16,2.15),p(1.9,-.16,2.15),null,
        p(.88,2.26,.28),p(1.54,2.26,.28),null];
      for (let k=1;k<5;k++) {
        const y=r*k/5, d=2.15*(1-k/5);
        cuts.push(p(-1.89,y,d),p(1.89,y,d),null);
      }
      // Flashing, sashes, fanlights and alternating windows still lit.
      const panes = [], lamps = [];
      for (let j=0;j<floors;j++) {
        const y = base+j*2.18+.44;
        for (const u of [-1.04,0,1.04]) {
          const q = (s,v) => [a+u+s,y+v,z+2.14];
          const door = !u && !j;
          const bottom = door ? -.41 : 0;
          panes.push(q(-.31,bottom),q(-.31,1.1),q(0,1.23),q(.31,1.1),q(.31,bottom),q(-.31,bottom),null);
          cuts.push(q(-.37,bottom-.04),q(.37,bottom-.04),null,q(-.31,.72),q(.31,.72),null);
          if (door) cuts.push(q(0,.87),q(0,1.18),null);
          else if ((i*3+j*2+Math.round(u))%5===0) lamps.push(q(-.17,.47),q(.17,.47),null);
        }
      }
      etched(panes, ice, .84);
      etched(cuts, etch, .72);
      etched(lamps, gold, 2.15);
      // One bay after another catches the light that leaves the dial.
      if (x === -93.7) {
        const wave = max(0, 1 - Math.abs(t - .8 - i * .067) / .17);
        if (wave) {
          const before = ctx.globalAlpha;
          ctx.globalAlpha *= wave * fine;
          glow([a, base + 3.22, z + 2.15], 1.68, '#ffc072da');
          ctx.globalAlpha = before;
        }
      }
    }
  }
  function quay() {
    box(-115.65,.25,-260,21,5.14,9.1);
    box(-115.65,5.1,-260,21.4,.33,9.45,shade);
    const coping = [];
    for (let x=-125.85;x<-105.5;x+=.92) coping.push([x,4.24,-255.42],[x,5.11,-255.42],null);
    for (let z=-264.52;z<-255.4;z+=.9) coping.push([-126.16,3.62,z],[-126.16,5.1,z],null);
    etched(coping, etch, .85);
    for (const x of [-125.28,-117.9,-111.65,-105.94]) {
      const p = (u,y) => [x+u,y,-255.56];
      stroke([p(0,5.43),p(0,8.19)],ink,1.35);
      stroke([p(-.12,8.13),p(-.21,8.6),p(0,8.82),p(.21,8.6),p(.12,8.13)],gold,.9,lit);
      glow(p(0,8.41), .81, '#ffcc7899');
    }
  }
  function hall() {
    box(-115.34,5.4,-261.6,7.26,4.17,3.75);
    box(-115.34,9.57,-261.6,7.47,.27,4,shade);
    for (const x of [-112.05,-118.62]) {
      box(x,5.4,-259.69,.79,5.08,.65,slate);
      spire(x,10.48,-259.69,.49,1.35,.37);
    }
    const windows = [];
    for (let j=-3;j<=3;j++) {
      const p = (a,y) => [-115.34+j*.82+a,y,-259.69];
      windows.push(p(-.28,5.86),p(-.28,8.59),p(0,9.11),p(.28,8.59),p(.28,5.86),p(-.28,5.86),null);
      etched([p(-.28,8.13),p(.28,8.13),null,p(0,5.9),p(0,8.6)], j%3 ? etch : gold, .69);
    }
    stroke(windows,ice,1);
  }
  // Faint witness lines align the clock and its cornices on the sheet.
  if (fine) {
    ctx.globalAlpha = alpha * fine * .88;
    const marks = [];
    for (const y of [5.4,19.45,22.1,24.6,28,31.62]) {
      const p = (x,v=0) => [x,y+v,-257.61];
      marks.push(p(-131),p(-121.35),null,p(-129.44,-.22),p(-129.08,.22),null);
    }
    marks.push([-129.26,4,-257.61],[-129.26,32.14,-257.61],null,
      [-121.35,5.4,-257.61],[-121.35,34.6,-257.61],null,
      [-123.68,5.4,-257.61],[-123.68,33.2,-257.61],null,
      [-119.02,5.4,-257.61],[-119.02,33.2,-257.61]);
    stroke(marks, faint, .92);
  }
  ctx.globalAlpha = alpha * .73;
  terrace(-85, -263.7, 6.04, 4, 4);
  ctx.globalAlpha = alpha;
  terrace(-93.7, -258.75, 5.79, 3, 4);
  quay();
  wheel();
  hall();
  tower(-121.35, -259.9);
  terrace(-134.2, -256.4, 4.37, 3, 4);
  ctx.globalAlpha = 1;
}
