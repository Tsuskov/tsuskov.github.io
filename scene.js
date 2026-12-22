/* The lake at night, drawn as a dot grid, and the T-Rex from the avatar on
   its shore. What he does depends on the season:
     winter  is Sisyphus: the snowball never makes it to the flag
     spring  waters hemp, from seedling to flower
     summer  surfs
     autumn  flies a kite
   Move the mouse and he follows (not in winter, he has a job to do), click or
   tap and he jumps.
   ?season=winter|spring|summer|autumn shows a season out of turn. */
(() => {
  const hero = document.getElementById("hero");
  const canvas = document.getElementById("scene");
  const text = hero.querySelector(".profile");
  const ctx = canvas.getContext("2d");
  const land = document.createElement("canvas");
  const lctx = land.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const SEASONS = ["winter", "spring", "summer", "autumn"];
  const asked = new URLSearchParams(location.search).get("season");
  // December, January and February are winter, and so on
  const season = SEASONS.includes(asked)
    ? asked
    : SEASONS[Math.floor(((new Date().getMonth() + 1) % 12) / 3)];

  const DOT = "#8f8d86", SNOW = "#faf9f5";
  const LOOK = {
    winter: { bits: [SNOW], leaf: null, share: 0 },
    spring: { bits: ["#eba7bd", "#f6d3de"], leaf: "#eba7bd", share: 0.45 },
    summer: { bits: [SNOW, "#6f9fe0"], leaf: "#5fae57", share: 0.4 },
    autumn: { bits: ["#e0762a", "#f0a63c", "#b8482a"], leaf: "#e0762a", share: 0.5 },
  }[season];
  const surfing = season === "summer";

  /* ── sprites, facing right ── */
  const PAL = {
    G: "#5fae57", D: "#3c7a3d", L: "#b9d99a", E: "#141414",
    B: "#2f5597", b: "#6f9fe0", W: "#faf9f5", O: "#ff8205", R: "#c4472b",
    F: "#478a43", P: "#3f9150", p: "#86c96a", q: "#2c6a3a",
  };
  const bitmap = (rows) => {
    const c = document.createElement("canvas");
    c.width = Math.max(...rows.map((r) => r.length));
    c.height = rows.length;
    const s = c.getContext("2d");
    rows.forEach((row, y) => [...row].forEach((k, x) => {
      if (k === ".") return;
      s.fillStyle = PAL[k];
      s.fillRect(x, y, 1, 1);
    }));
    return c;
  };
  const BEANIE = [
    "..............bb......",
    ".............bbbb.....",
    ".............BbbB.....",
    "............BBBBBBB...",
    "...........BBbBBbBBB..",
    "...........BbBBbBBbBB.",
    "...........bbbbbbbbbb.",
  ];
  const BARE = [
    "......................",
    "......................",
    "......................",
    "......................",
    "......................",
    "............GGGGGGG...",
    "...........GGGGGGGGG..",
  ];
  const FACE = [
    "...........GGGGGGGGGG.",
    "...........GGGEGGGGGGG",
    "...........GGGGGGGGGGG",
    "...........GGGGGGDDDDD",
  ];
  const SHADES = [
    "...........GGGOOOOOOG.",
    "...........OOOBbBBBOGG",
    "...........GGGOBBBOGGG",
    "...........GGGGGGDDDDD",
  ];
  const NECK = ["D.........GGGGGGGGGG..", "DD.......GGGGGGG......"];
  const SCARF = ["D.........ORORORO.....", "DD......OOROROR......."];
  const TORSO = [
    "GDD.....GGGGGLLGGG....",
    "GGDD...GGGGGGLLL.G....",
    ".GGGDDGGGGGGGLLL......",
    "..GGGGGGGGGGGLLL......",
    "...DGGGGGGGGGLL.......",
    ".....DGGGGGGGL........",
  ];
  const SW = 22, BODY = 19, LEG = 5; // body rows, leg rows
  const HAT = season === "winter" ? BEANIE : BARE;
  const SIDE = bitmap([
    ...HAT,
    ...(surfing ? SHADES : FACE),
    ...(season === "autumn" ? SCARF : NECK),
    ...TORSO,
  ]);
  // his silhouette in the colour of the night, one cell larger: keeps him
  // apart from the leaves he walks past
  const SHADOW = document.createElement("canvas");
  SHADOW.width = SW + 2;
  SHADOW.height = BODY + 2;
  {
    const s = SHADOW.getContext("2d");
    for (const [a, b] of [[0, 1], [2, 1], [1, 0], [1, 2]]) s.drawImage(SIDE, a, b);
    s.globalCompositeOperation = "source-in";
    s.fillStyle = PAL.E;
    s.fillRect(0, 0, SW + 2, BODY + 2);
  }
  // seen from the front: the in-between frame whenever he turns
  const FRONT = bitmap([
    ...(season === "winter" ? [
      "......bb......",
      ".....bbbb.....",
      ".....BbbB.....",
      "....BBBBBB....",
      "...BBbBBbBB...",
      "...BbBBbBBb...",
      "...bbbbbbbb...",
    ] : [
      "..............",
      "..............",
      "..............",
      "..............",
      "..............",
      "....GGGGGG....",
      "...GGGGGGGG...",
    ]),
    ...(surfing
      ? ["...OOOOOOOO...", "...BbBOOBbB...", "...GBBGGBBG..."]
      : ["...GGGGGGGG...", "...GEGGGGEG...", "...GGGGGGGG..."]),
    "...DDDDDDDD...",
    ...(season === "autumn" ? ["....ORORO.....", "....ROROR....."] : ["....GGGGGG....", "....GGLLGG...."]),
    "...GGLLLLGG...",
    "..G.GLLLLG.G..",
    "....GLLLLG....",
    "...GGLLLLGG...",
    "...GGLLLLGG...",
    "....GGLLGG....",
  ]);
  const CAN = bitmap([
    "..bbb....",
    ".b...b..W",
    ".BBBBB.b.",
    "bBBBBBb..",
    ".BBBBB...",
    ".BBBBB...",
  ]);
  const CAN_POUR = bitmap([
    ".bb.......",
    "b..BB.....",
    "b.BBBBB...",
    ".bBBBBBb..",
    "..BBBB..b.",
    "...BB....W",
  ]);
  // hemp, stage by stage
  const HEMP = [
    [
      "P.P",
      ".q.",
    ],
    [
      ".P.P.",
      "PP.PP",
      "..q..",
      "..q..",
    ],
    [
      "....p....",
      ".P..p..P.",
      ".PP.p.PP.",
      "..PPpPP..",
      "PPP.q.PPP",
      "....q....",
      "....q....",
    ],
    [
      "......p......",
      "......p......",
      "..P..PpP..P..",
      "..PP.PpP.PP..",
      "...PPPpPPP...",
      "P...PPpPP...P",
      "PPPP.PpP.PPPP",
      ".PPPPPqPPPPP.",
      "....P.q.P....",
      "...PP.q.PP...",
      "......q......",
      "......q......",
    ],
    [
      ".......p.......",
      ".......p.......",
      "...P..PpP..P...",
      "...PP.PpP.PP...",
      "P...PPPpPPP...P",
      "PPP..PPpPP..PPP",
      ".PPPP.PpP.PPPP.",
      "...PPPPqPPPP...",
      ".....P.q.P.....",
      "..P..PPqPP..P..",
      "PPPPPP.q.PPPPPP",
      ".PPP...q...PPP.",
      "..P....q....P..",
      ".......q.......",
      ".......q.......",
    ],
    [
      ".........p.........",
      ".........p.........",
      "........pLp........",
      "....P...pLp...P....",
      "....PP..LpL..PP....",
      ".....PP.pOp.PP.....",
      "P.....PPpLpPP.....P",
      "PPP....PPpPP....PPP",
      ".PPPPP..PpP..PPPPP.",
      "...PPPPPPpPPPPPP...",
      "......PPPqPPP......",
      "....PPP..q..PPP....",
      "...PP..PPqPP..PP...",
      "..P...PP.q.PP...P..",
      ".....PP..q..PP.....",
      ".....P...q...P.....",
      ".........q.........",
      ".........q.........",
    ],
  ].map(bitmap);
  const KITE = bitmap([
    "....O....",
    "...OOb...",
    "..OOObb..",
    ".OOOObbb.",
    "WWWWWWWWW",
    ".bbbbOOO.",
    "..bbbOO..",
    "...bbO...",
    "...bbO...",
    "....b....",
  ]);

  /* ── landscape ── */
  // stable pseudo-random per grid cell, so the hills never flicker
  const hash = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  // [centre, half width, height in dots], x as a fraction of the width
  const HILLS = [[0.07, 0.11, 11], [0.27, 0.12, 6], [0.4, 0.1, 3], [0.55, 0.13, 6], [0.7, 0.1, 3]];
  // [centre, height, stays a fir all year]
  const TREES = [[0.77, 9], [0.865, 11, true], [0.965, 10]];

  const snap = (n) => Math.round(n / px) * px;
  let W, H, pitch, horizon, ground, px, stars, dots, box, hill;

  function layout() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = hero.clientWidth;
    H = hero.clientHeight;
    for (const [c, k] of [[canvas, ctx], [land, lctx]]) {
      c.width = W * dpr;
      c.height = H * dpr;
      k.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    pitch = W < 600 ? 7 : W < 1500 ? 10 : 12;
    px = W < 600 ? 3 : 4;
    horizon = Math.round((H * 0.7) / pitch) * pitch;
    const shore = Math.round(((H - horizon) * 0.72) / pitch);
    ground = horizon + shore * pitch;
    const cols = Math.ceil(W / pitch);

    dots = []; // [col, row, size 1-3, shimmers, colour]
    const put = (c, r, size, wet, col = DOT) => {
      if (c < 0 || c > cols || (!surfing && r > 1 && r >= shore - 1)) return;
      dots.push([c, r, size, wet, col]);
    };

    for (let c = 0; c <= cols; c++) {
      // the far shoreline: two unbroken rows
      put(c, 0, 3);
      put(c, 1, 3);
      let h = 1;
      for (const [x, w, top] of HILLS) {
        const d = (c / cols - x) / w;
        if (Math.abs(d) < 1) h = Math.max(h, Math.round(top * (1 - d * d)));
      }
      for (let r = 1; r <= h; r++) {
        const n = hash(c, r);
        const ridge = r >= h - 1 && h > 3;
        if (ridge ? n < 0.8 : n < (r < 3 ? 0.85 : 0.5)) put(c, -r, ridge && n < 0.4 ? 3 : 1);
      }
      // its reflection breaks into short horizontal dashes
      for (let r = 3; r <= 3 + h; r++)
        if (hash(c >> 2, r + 40) < 0.3) put(c, r, 1, true);
    }

    // phones only have room for two trees
    for (const [x, top, fir] of W < 600 ? [TREES[0], TREES[2]] : TREES) {
      const mid = Math.round(x * cols);
      const conifer = fir || season === "winter";
      for (let i = 0; i < top; i++) {
        let half;
        if (conifer) half = i < 2 || i === top - 1 ? 0 : 1 + ((i - 2) % 3) + (i > 6 ? 1 : 0);
        else half = i >= top - 3 ? 0 : Math.round(3.6 * Math.sin((Math.PI * (i + 0.9)) / (top - 1.6)));
        for (let d = -half; d <= half; d++) {
          const size = d <= 0 ? 3 : conifer ? 1 : 2; // lit from the left
          const col = !conifer && i < top - 3 && hash(mid + d, i + 7) < LOOK.share ? LOOK.leaf : DOT;
          put(mid + d, i - top, size, false, col);
          if (hash(mid + d, i) < 0.75) put(mid + d + (i % 2), top - i + 2, size === 3 ? 2 : 1, true, col);
        }
      }
    }

    // the near shore he walks on; in summer there is only water
    if (!surfing) for (let c = 0; c <= cols; c++) {
      dots.push([c, shore, 2, false, DOT]);
      for (let r = 1; r < 4; r++)
        if (hash(c, r + 90) < 0.5 - r * 0.13) dots.push([c, shore + r, 1, false, DOT]);
    }

    // stars keep clear of the text
    const t = text.getBoundingClientRect(), top = hero.getBoundingClientRect().top;
    box = [t.left - 24, t.right + 24, t.top - top - 24, t.bottom - top + 24];
    // winter: the mountain. It ends below the text
    const run = W * 0.4;
    hill = {
      from: W * 0.4, top: W * 0.8, to: W * 0.99,
      height: Math.min(px * 44, run * 0.34, ground - box[3] - px * 32),
    };
    stars = [];
    for (let i = 0; i < 46; i++) {
      const sx = hash(i, 1) * W, sy = hash(i, 2) * (horizon - pitch * 12);
      if (!behindText(sx, sy)) stars.push([sx, sy, hash(i, 3) < 0.25 ? 2 : 1, hash(i, 4) * 60]);
    }
  }
  const behindText = (a, b) => a > box[0] && a < box[1] && b > box[2] && b < box[3];

  const ease = (u) => u * u * (3 - 2 * u);
  function hillAt(a) {
    if (a <= hill.from || a >= hill.to) return 0;
    return hill.height * ease(a < hill.top
      ? (a - hill.from) / (hill.top - hill.from)
      : (hill.to - a) / (hill.to - hill.top));
  }
  function drawHill() {
    for (let a = snap(hill.from); a < hill.to; a += px) {
      const y = ground - snap(hillAt(a));
      lctx.fillStyle = PAL.E;
      lctx.fillRect(a, y, px, ground - y);
      lctx.fillStyle = "#c9cfd6";
      if (y < ground) lctx.fillRect(a, y, px, px);
    }
    lctx.fillStyle = DOT;
    for (let c = 0; c * pitch < hill.to; c++) for (let q = 0; ground - q * pitch > 0; q++) {
      const deep = hillAt(c * pitch) - q * pitch;
      if (deep < pitch * 0.9) break;
      if (hash(c, q + 200) < (deep < pitch * 2.5 ? 0.75 : 0.3)) dot(lctx, c * pitch, ground - q * pitch, deep < pitch * 2 ? 2 : 1);
    }
  }

  const RADIUS = [0, 0.13, 0.2, 0.28];
  const dot = (k, a, b, size) => {
    k.beginPath();
    k.arc(a, b, pitch * RADIUS[size], 0, 7);
    k.fill();
  };

  function drawLand(f) {
    lctx.clearRect(0, 0, W, H);
    for (const [c, r, size, wet, col] of dots) {
      // water: now and then a dash goes out for a moment
      if (wet && hash((c >> 2) + ((f / 6) | 0), r) < 0.16) continue;
      lctx.fillStyle = col;
      lctx.globalAlpha = wet ? 0.7 : 1;
      dot(lctx, c * pitch, horizon + r * pitch, size);
    }
    lctx.globalAlpha = 1;
    if (season === "winter") drawHill();
    lctx.fillStyle = DOT;
    for (const [sx, sy, size, phase] of stars) {
      lctx.globalAlpha = 0.45 + 0.35 * Math.sin((f + phase) / 6);
      dot(lctx, sx, sy, size);
    }
    // the one bright star breathes: its rays grow and shrink by a dot
    const s = pitch * 0.8, reach = 4 + (((f / 9) | 0) % 2);
    // beside the name if there is room, above it otherwise
    const bx = W * 0.11, by = H * (W < 960 ? 0.07 : 0.17);
    lctx.globalAlpha = 1;
    for (let i = -reach; i <= reach; i++) {
      const size = Math.abs(i) < 3 ? 3 : 1;
      dot(lctx, bx + i * s, by, size);
      if (i) dot(lctx, bx, by + i * s, size);
    }
    for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      dot(lctx, bx + i * s, by + j * s, 3);
      dot(lctx, bx + i * 2 * s, by + j * 2 * s, 1);
    }
  }

  /* ── in the air: snow, petals, leaves; fireflies in summer ── */
  const FALL = { winter: [46, 26, 6], spring: [18, 20, 16], autumn: [20, 34, 34] }[season];
  const flakes = Array.from({ length: surfing ? 16 : FALL[0] }, (_, i) => ({
    u: hash(i, 11), v: hash(i, 12), k: hash(i, 13),
  }));
  function drawAir(now) {
    const t = now / 1000;
    flakes.forEach(({ u, v: w, k }, i) => {
      let a, b;
      if (surfing) {
        a = u * W + Math.sin(t * 0.4 + k * 9) * 30;
        b = horizon - (0.2 + w * 0.8) * pitch * 11 + Math.sin(t * 0.7 + k * 20) * 12;
        ctx.globalAlpha = Math.max(0, Math.sin(t * 1.3 + k * 40));
        ctx.fillStyle = "#f5c542";
      } else {
        const [, fall, drift] = FALL;
        b = (w * ground + t * fall * (0.6 + k * 0.8)) % ground;
        a = (u * W + t * drift + Math.sin(t * (0.6 + k) + i) * 14) % W;
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = LOOK.bits[i % LOOK.bits.length];
      }
      if (!behindText(a, b)) dot(ctx, a, b, k < 0.35 ? 3 : 2);
    });
    ctx.globalAlpha = 1;
  }

  /* ── the dino ── */
  let x = 0, v = 0, lift = 0, vLift = 0, dir = 1;
  let phase = 0;     // walk cycle: one turn is two steps
  let gait = 0;      // 0 standing, 1 full stride
  let air = 0;       // seconds since take-off
  let turning = 0, landing = 0, rest = 0;
  let moving = false, goal = 1, pointer = null, pointerAt = 0;
  let spray = [], breath = [];
  let droop = 0, lean = 0, slump = 0; // head hanging, head pushed forward, sunk into the snow
  const STRIDE = 8;  // cells a foot travels on the ground
  const cell = (a, b, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(a, b, px, px);
  };
  const stamp = (img, a, b) => ctx.drawImage(img, a, b, img.width * px, img.height * px);
  // the ground under a point: the mountain in winter, the wave in summer
  const soil = (a) => ground - snap(season === "winter" ? hillAt(a) : surfing ? waveAt(a) : 0);
  // a cell in his own coordinates: column 0 is his middle, counting forward
  const own = (col) => snap(x) + (dir > 0 ? col : -col - 1) * px;

  function kick(n, from, up = 90) {
    for (let i = 0; i < n; i++) spray.push({
      x: from, y: 0, vx: -dir * (Math.random() * 80 - 10), vy: 30 + Math.random() * up,
      life: 0.6, col: LOOK.bits[(Math.random() * LOOK.bits.length) | 0],
    });
  }

  /* Legs are not sprites: a foot on the ground stays exactly where it is while
     the body moves over it, so he never slides. */
  function foot(offset) {
    const p = (phase + offset) % 1;
    if (p < 0.5) return [STRIDE / 2 - STRIDE * p * 2, 0];
    const q = p * 2 - 1;
    return [-STRIDE / 2 + STRIDE * ease(q), Math.sin(Math.PI * q) * 2.4];
  }
  function leg(hip, home, offset, up, col) {
    const top = hipLine(up);
    let at, bottom;
    if (lift > 0 && !surfing) { at = home; bottom = top + (LEG - 2) * px; }
    else if (surfing) { at = home < 0 ? -6 : 4; bottom = deck(at + 1, up) - px; }
    else {
      const [rel, high] = foot(offset);
      at = Math.round((dir * (snap(x + dir * (home + rel * gait) * px) - snap(x))) / px);
      bottom = soil(own(at + 1)) - (Math.round(high * gait) + 1) * px;
    }
    const rows = Math.max(1, Math.round((bottom - top) / px));
    for (let j = 0; j < rows; j++) {
      const u = j / rows;
      const knee = Math.sin(Math.PI * u) * (surfing ? 1.6 : 0.8);
      const a = Math.round(hip + (at - hip) * u + knee);
      cell(own(a), top + j * px, col);
      cell(own(a + 1), top + j * px, col);
    }
    for (let i = 0; i < 3; i++) cell(own(at + i), bottom, PAL.D);
  }
  const hipLine = (up) => soil(x) - (LEG + (surfing ? BOARD + 1 : 0)) * px - up;

  function drawDino(t) {
    const bob = lift > 0 ? 0
      : surfing ? Math.round(Math.sin(t * 2.2) * 0.7)
      : droop > 0.5 && !moving ? -Math.round(0.5 + 0.5 * Math.sin(t * 3.4)) // heavy breathing
      : Math.round(gait * (0.5 - 0.5 * Math.cos(phase * Math.PI * 4)));
    const up = snap(lift) + (surfing ? bob : bob - (landing > 0 ? 1 : 0) - Math.round(slump * 3)) * px;
    const top = hipLine(up) - BODY * px;
    // a jump is two full turns: side, front, other side, front
    const spin = lift > 0 ? Math.floor(air / 0.092) % 4 : 0;
    const front = spin % 2 === 1 || (turning > 0 && lift === 0);
    const was = dir;
    if (spin === 2) dir = -dir;

    if (front) {
      for (const a of [-3, 1]) {
        const h = Math.max(1, LEG + (surfing ? 1 : lift > 0 ? -1 : up / px));
        ctx.fillStyle = PAL.G;
        ctx.fillRect(snap(x) + a * px, hipLine(up), 2 * px, (h - 1) * px);
        ctx.fillStyle = PAL.D;
        ctx.fillRect(snap(x) + (a - 0.5 + (a > 0 ? 0.5 : -0.5)) * px, hipLine(up) + (h - 1) * px, 3 * px, px);
      }
      stamp(FRONT, snap(x) - 7 * px, top);
    } else {
      ctx.save();
      ctx.translate(snap(x), top);
      ctx.scale(dir, 1);
      if (season === "spring") stamp(SHADOW, (-SW / 2 - 1) * px, -px);
      ctx.restore();
      leg(1, 2, 0.5, up, PAL.F);
      ctx.save();
      ctx.translate(snap(x), top);
      ctx.scale(dir, 1);
      const part = (sx, sy, w, h, dy, dx = 0) =>
        ctx.drawImage(SIDE, sx, sy, w, h, (sx - SW / 2 + dx) * px, (sy + dy) * px, w * px, h * px);
      // the tail tip counter-swings against the steps
      const tail = gait > 0.3 ? (Math.sin(phase * Math.PI * 4 + 1) > 0 ? -1 : 0) : Math.sin(t * 1.6) > 0.5 ? -1 : 0;
      part(5, 11, SW - 5, BODY - 11, 0);
      part(0, 16, 5, BODY - 16, 0);
      part(0, 15, 5, 1, 0);
      part(0, 11, 5, 5, tail);
      const hx = Math.round(droop * 1.6 + lean), hy = Math.round(droop * 3);
      part(0, 0, SW, 11, hy, hx);
      const face = (a, b, col) => {
        ctx.fillStyle = col;
        ctx.fillRect((a + hx) * px, (b + hy) * px, px, px);
      };
      if (droop > 0.5) {
        // eyes shut, and now and then a tear
        face(3, 8, PAL.G);
        for (const a of [2, 3, 4]) face(a, 9, PAL.E);
        const fall = (t % 1.3) * 14;
        if (fall < 9) face(3, 10 + Math.floor(fall), PAL.b);
      } else if (!surfing && t % 3.7 < 0.12) face(3, 8, PAL.G); // blink
      ctx.restore();
      leg(-4, -3, 0, up, PAL.G);
    }
    dir = was;
    return up;
  }

  /* winter: he pushes the ball up the mountain, it grows, and just below the
     flag it slips past him and rolls all the way down. He needs a moment,
     trudges after it and starts again. */
  const LIGHT = 3, HEAVY = 6;
  let toil = "push", since = 0;
  let ball = LIGHT, ballX = 0, ballV = 0, rolled = 0;
  const slope = (a) => (hillAt(a + px * 2) - hillAt(a - px * 2)) / (px * 4);
  const tilt = (a) => Math.sin(Math.atan(slope(a)));
  const restX = () => hill.from - W * 0.14;
  const crestX = () => hill.from + (hill.top - hill.from) * 0.9;
  // how far ahead of him the ball touches the ground
  const hold = () => (7 + ball * (1 + Math.max(0, tilt(ballX)))) * px;
  const enter = (state) => { toil = state; since = 0; };
  function stepWinter(dt, moved) {
    since += dt;
    const before = since - dt;
    const at = (s) => before < s && since >= s;
    let sad = 0, push = 0;
    if (toil === "push") {
      push = 1;
      const way = (x - (restX() - 10 * px)) / (crestX() - restX());
      ball = LIGHT + (HEAVY - LIGHT) * Math.min(1, Math.max(0, way * 1.15));
      ballX = x + hold();
      rolled += moved / (ball * px);
      // sweat
      if (way > 0.4 && Math.floor(since * 1.8) !== Math.floor(before * 1.8)) spray.push({
        x: own(1), y: 20 * px, vx: -dir * (30 + Math.random() * 30), vy: 60, life: 0.7, col: PAL.b,
      });
      if (ballX >= crestX()) enter("teeter");
    } else if (toil === "teeter") {
      push = 1;
      // so close
      ballX = x + hold() + Math.sin(since * 13) * px * 1.3 * Math.min(1, since * 2);
      if (since > 1.1) { ballV = 0; enter("slip"); }
    } else if (toil === "slip") {
      const s = slope(ballX), left = ballX - restX();
      if (s > 0.02) ballV -= s * 620 * dt;
      else ballV += Math.min(-ballV * 6, (ballV * ballV) / (2 * Math.max(left, 1))) * dt;
      if (s <= 0.02 && ballV > -14) ballV = -14;
      const roll = Math.max(ballV * dt, -left);
      ballX += roll;
      rolled += roll / (ball * px);
      const down = Math.min(1, left / (crestX() - restX()));
      ball = LIGHT + (HEAVY - LIGHT) * Math.max(0, down);
      if (Math.abs(ballV) > 60 && Math.random() < dt * 40) spray.push({
        x: ballX, y: 0, vx: 20 + Math.random() * 60, vy: 40 + Math.random() * 90, life: 0.6, col: SNOW,
      });
      if (left < 1 && since > 1.6) enter("sad");
      else if (since > 1) sad = 0.4;
    } else if (toil === "sad") {
      sad = 1;
      if (at(0.5) || at(1.7)) breath.push({ x: own(12), y: soil(x) - 9 * px, dir, age: 0 });
      if (since > 2.9) enter("trudge");
    } else if (toil === "trudge") {
      sad = 0.8;
      if (!moving && since > 0.3 && Math.abs(x - (restX() - 10 * px)) < 2) enter("again");
    } else if (since > 0.9) enter("push"); // "again": deep breath, head up
    droop += (sad - droop) * Math.min(1, dt * 5);
    slump += ((toil === "sad" && since > 0.35 && since < 2.6 ? 1 : 0) - slump) * Math.min(1, dt * 6);
    lean += (push - lean) * Math.min(1, dt * 6);
    for (const b of breath) b.age += dt;
    breath = breath.filter((b) => b.age < 1.1);
  }
  function winterTarget() {
    if (toil === "push") return crestX() + px * 40; // the ball decides when it is over
    if (toil === "trudge") { look = -1; return restX() - 10 * px; }
    if (toil === "again") look = 1;
    if (toil === "sad" || (toil === "slip" && since > 0.45)) look = -1;
    return x;
  }
  function drawFlag(t) {
    const a = snap(hill.top), y = soil(hill.top);
    ctx.fillStyle = DOT;
    ctx.fillRect(a, y - 11 * px, px, 11 * px);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4 - (i >> 1); j++)
      cell(a + (i + 1) * px, y + (j - 11 + Math.round(Math.sin(t * 5 - i * 0.9) * 0.6 * (i > 1))) * px, PAL.O);
  }
  function disc(cx, base, radius, turn) {
    const size = Math.round(radius * 2) / 2, n = Math.floor(size + 0.5);
    if (n < 1) return;
    const mx = snap(cx), my = base - n * px;
    for (let j = -n; j < n; j++) for (let i = -n; i < n; i++) {
      if ((i + 0.5) ** 2 + (j + 0.5) ** 2 > size * size + 0.3) continue;
      cell(mx + i * px, my + j * px, i + j > size * 0.7 ? "#c9cfd6" : SNOW);
    }
    // specks in the snow show that it rolls
    if (turn !== undefined && size > 2) for (const o of [0, 2.1, 4.2]) cell(
      mx + Math.floor(Math.cos(turn + o) * size * 0.6) * px,
      my + Math.floor(Math.sin(turn + o) * size * 0.6) * px, "#a9b4c0");
  }
  function drawBall() {
    // it rests on the slope, so its middle sits square to the ground
    const a = Math.atan(slope(ballX)), size = ball * px;
    disc(ballX - Math.sin(a) * size, snap(ground - hillAt(ballX) - Math.cos(a) * size + size), ball, rolled);
  }

  /* spring: he stops at the next thirsty plant and pours; every drop that
     lands makes it grow. Fully grown ones fade after a while and start over. */
  const RIPE = HEMP.length;
  const REACH = 19; // cells from his middle to where the water lands
  let plants = [], drops = [], pouring = false, pour = 0;
  const height = (stage) => (stage > 0 ? HEMP[stage - 1].height : 0);
  function setStage(p, stage) {
    p.from = height(p.stage);
    p.stage = stage;
    p.since = 0;
  }
  const inReach = (p, d) => {
    const at = p.x - d * REACH * px;
    return at > px * 12 && at < W - px * 12 ? at : null;
  };
  // the plant his can would hit from where he stands
  const thirsty = () =>
    plants.find((p) => p.wet < RIPE && Math.abs(p.x - x - dir * REACH * px) < px * 6);
  function nextPlant() {
    // the closest one ahead; if there is none, turn around
    for (const d of [goal, -goal]) {
      const ahead = plants
        .filter((p) => p.wet < RIPE && inReach(p, d) !== null && d * (inReach(p, d) - x) > -px * 2)
        .sort((a, b) => d * (a.x - b.x));
      if (ahead.length) { goal = d; return ahead[0]; }
    }
    return null;
  }
  function drawPlant(p, t) {
    if (!p.stage) return;
    const img = HEMP[p.stage - 1];
    const u = Math.min(1, p.since / 0.32);
    // overshoots by a cell, then settles
    const shown = p.from + (img.height - p.from) * (1 - (1 - u) ** 3) + (u > 0.55 && u < 1 ? 1 : 0);
    const sunk = Math.round(img.height - shown);
    for (let row = 0; row < img.height - Math.max(0, sunk); row++) {
      const h = (img.height - row) / 18; // the higher, the more it gives
      const wind = Math.sin(t * 1.3 + p.x * 0.02 - h) * 0.75 * h;
      const shake = Math.sin(t * 16) * p.shake * 1.6 * h;
      const at = p.x + (Math.round(wind + shake) - (img.width >> 1)) * px;
      ctx.drawImage(img, 0, row, img.width, 1, at, ground - (img.height - row - sunk) * px, img.width * px, px);
    }
  }
  function stepSpring(dt) {
    pouring = !moving && turning <= 0 && lift === 0 && !!thirsty();
    pour = pouring ? pour + dt : 0;
    if (pour > 0.25) {
      // spout tip, then gravity does the rest
      const n = Math.floor(pour * 30) - Math.floor((pour - dt) * 30);
      for (let i = 0; i < n; i++) drops.push({
        x: own(15) + px / 2, y: 9 * px, vx: dir * px * (11 + Math.random() * 5), vy: -px * 4, splash: false, life: 2,
      });
    }
    for (const d of drops) {
      d.vy -= 130 * px * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.life -= dt;
      if (d.y > 0) continue;
      d.life = 0;
      if (d.splash) continue;
      if (Math.random() < 0.5) drops.push({
        x: d.x, y: 1, vx: (Math.random() - 0.5) * px * 24, vy: px * (12 + Math.random() * 10), splash: true, life: 0.3,
      });
      const p = plants.find((q) => Math.abs(q.x - d.x) < px * 8);
      if (!p || p.wet >= RIPE) continue;
      p.wet = Math.min(RIPE, p.wet + 0.055);
      p.old = 0;
      if (Math.floor(p.wet) > p.stage) setStage(p, Math.floor(p.wet));
    }
    drops = drops.filter((d) => d.life > 0);
    for (const p of plants) {
      p.since += dt;
      const brushed = Math.abs(p.x - x) < px * 9 && Math.abs(v) > 20;
      p.shake += ((brushed ? 1 : 0) - p.shake) * Math.min(1, dt * (brushed ? 8 : 2.5));
      if (p.wet >= RIPE && (p.old += dt) > 50 && p.since > 0.45) {
        if (p.stage > 1) setStage(p, p.stage - 1);
        else p.wet = 1;
      }
    }
  }

  /* summer: a wave rises behind him with his speed, he rides down its face,
     and it sinks before he turns */
  const BOARD = 2; // cells the board is thick
  let swell = 0, waveDir = 1, pitchDown = 0;
  function waveAt(a) {
    const d = (waveDir * (a - x)) / px + 16; // cells from the crest, he is 16 ahead
    return 13 * px * swell * Math.exp(-((d / (d < 0 ? 28 : 19)) ** 2));
  }
  // top of the board under one of his columns
  const deck = (col, up) => soil(x) - BOARD * px - up + Math.round(pitchDown * col) * px;
  function drawWater(t) {
    // still water: one row of dots that rises and falls a little
    ctx.fillStyle = DOT;
    for (let a = 0; a < W + pitch; a += pitch)
      if (waveAt(a) < px) dot(ctx, a, ground + px / 2 + Math.round(Math.sin(a * 0.02 + t * 1.6)) * px * 0.5, 2);
    for (let i = -75; i <= 34; i++) {
      const a = snap(x) + waveDir * i * px, n = Math.round(waveAt(a) / px), d = i + 16;
      if (n < 1) continue;
      const y = ground - n * px;
      ctx.fillStyle = PAL.E;
      ctx.fillRect(a, y, px, n * px + px);
      for (let j = 0; j <= n; j++) {
        // streaks of light climb the face while the water is drawn up
        const streak = (d + j * 2 + Math.floor(t * 12)) % 9 === 0;
        const foam = j === 0 || (Math.abs(d) < 9 && j < 3 - Math.abs(d) / 5 && (i + j + Math.floor(t * 8)) % 3);
        if (foam) cell(a, y + j * px, Math.abs(d) < 14 || n < 2 ? SNOW : PAL.b);
        else if (streak) cell(a, y + j * px, PAL.b);
        else if ((i + j) & 1) cell(a, y + j * px, PAL.B);
      }
    }
    // the lip breaks forward
    if (swell > 0.55) for (let k = 0; k < 6; k++) {
      const a = snap(x) + waveDir * (k - 13) * px, y = ground - snap(13 * px * swell);
      cell(a, y - px + Math.floor((k * k) / 9) * px, SNOW);
      if ((k + Math.floor(t * 9)) % 3 === 0) cell(a, y + (1 + Math.floor((k * k) / 7)) * px, PAL.b);
    }
  }
  function drawBoard(up) {
    for (let col = -13; col <= 12; col++) {
      const nose = col > 10 ? 1 : 0, y = deck(col, up) - nose * px;
      cell(own(col), y, col === 6 || col === 7 ? PAL.W : PAL.O);
      if (col > -12 && col < 11) cell(own(col), y + px, col === 6 || col === 7 ? "#c9cfd6" : PAL.R);
    }
  }

  /* autumn: the kite stands downwind of him, on a spring instead of a stick */
  const kite = { x: 0, y: 0, vx: 0, vy: 0 };
  const kiteGoal = (t) => [
    Math.min(W - px * 10, x + px * 27 + Math.sin(t * 0.9) * px * 5),
    Math.max(box[3], ground - px * 60) - lift * 0.3 + Math.sin(t * 1.7) * px * 3,
  ];
  function drawKite(t, up) {
    const hx = own(6), hy = ground - up - 10 * px;
    const kx = snap(kite.x), ky = snap(kite.y);
    const slack = Math.max(0, 1 - Math.hypot(kx - hx, ky - hy) / (px * 70)) * 14 + 3;
    ctx.fillStyle = "#c9c7be";
    for (let i = 1; i < 60; i++) {
      const u = i / 60, sag = Math.sin(u * Math.PI) * px * slack;
      ctx.fillRect(snap(hx + (kx - hx) * u), snap(hy + (ky - hy) * u + sag), px / 2, px / 2);
    }
    // the tail streams with the wind
    for (let i = 1; i < 11; i++) cell(
      kx + snap((i * 0.45 + Math.sin(t * 5 - i * 0.7) * (0.6 + i * 0.12)) * px), ky + (4 + i) * px,
      i % 3 ? DOT : LOOK.bits[i % LOOK.bits.length]);
    stamp(KITE, kx - 4 * px, ky - 5 * px);
  }

  /* where he wants to be, and which way he should look once he is there */
  let look = 0;
  function target(dt, now) {
    look = 0;
    if (season === "winter") return winterTarget();
    if (pointer !== null && now - pointerAt < 3000) {
      rest = 0;
      // small mouse movements do not make him shuffle
      if (!moving && Math.abs(pointer - x) < px * 10) return x;
      return Math.max(px * 12, Math.min(W - px * 12, pointer));
    }
    if (season === "spring") {
      if (!moving && thirsty()) return x;
      const p = nextPlant();
      if (p) { look = goal; return inReach(p, goal); }
      // nobody is thirsty: he takes a walk
    }
    const margin = Math.min(W * 0.2, 180);
    const end = goal > 0 ? W - margin : margin;
    if (!moving && Math.abs(end - x) < 2) {
      // a short breather at each end
      rest += dt;
      if (rest > (surfing ? 0.15 : 1.1)) { rest = 0; goal = -goal; }
    }
    return end;
  }

  function step(dt, now) {
    const to = target(dt, now), gap = to - x, way = Math.sign(gap);
    const facing = Math.abs(gap) > 1.5 ? way : look;
    const top = surfing ? Math.min(W * 0.28, 300)
      // uphill he only gets forward with each push of the legs
      : toil === "push" && season === "winter" ? Math.min(W * 0.15, 74) * (0.45 + 0.55 * Math.abs(Math.sin(phase * Math.PI * 2 + 0.6)))
      : season === "winter" ? Math.min(W * 0.17, 80)
      : Math.min(W * 0.2, 125);
    const power = surfing ? 230 : 380;

    turning = Math.max(0, turning - dt);
    landing = Math.max(0, landing - dt);
    if (facing && facing !== dir && Math.abs(v) < 12 && lift === 0) {
      dir = facing;
      v = 0;
      phase = 0;
      turning = 0.13;
    }

    // brakes in time to stop exactly on the spot
    const want = turning > 0 ? 0 : way * Math.min(top, Math.sqrt(1.6 * power * Math.abs(gap)));
    v += Math.max(-power * dt, Math.min(power * dt, want - v));
    let moved = v * dt;
    if (Math.abs(gap) < 1.5 && Math.abs(v) < 30) { moved = gap; v = 0; }
    x += moved;
    moving = v !== 0;
    gait += (Math.min(1, Math.abs(v) / 45) - gait) * Math.min(1, dt * 14);

    const before = Math.floor(phase * 2);
    if (lift === 0) phase += (moved * dir) / (2 * STRIDE * px);
    if (phase < 0) phase += 1;
    if (lift === 0 && Math.floor(phase * 2) !== before) {
      if (season === "autumn") kick(2, own(-3), 60);
    }

    if (season === "winter") stepWinter(dt, moved);
    if (season === "spring") stepSpring(dt);
    if (surfing) {
      swell += (Math.min(1, Math.abs(v) / (top * 0.8)) - swell) * Math.min(1, dt * 4);
      if (swell < 0.12) waveDir = dir;
      const steep = lift === 0 && dir === waveDir ? (waveAt(x - dir * 6 * px) - waveAt(x + dir * 6 * px)) / (12 * px) : 0;
      pitchDown += (steep - pitchDown) * Math.min(1, dt * 9);
      if (lift === 0 && swell > 0.4 && Math.random() < dt * 30 * swell) kick(1, own(-11), 110);
    }
    if (season === "autumn") {
      const [kx, ky] = kiteGoal(now / 1000);
      kite.vx += ((kx - kite.x) * 9 - kite.vx * 4.6) * dt;
      kite.vy += ((ky - kite.y) * 12 - kite.vy * 5) * dt;
      kite.x += kite.vx * dt;
      kite.y += kite.vy * dt;
    }

    if (vLift || lift) {
      air += dt;
      vLift -= 900 * dt;
      lift += vLift * dt;
      if (lift <= 0) { lift = 0; vLift = 0; air = 0; landing = 0.13;
        // whatever lies there flies off to both sides
        for (const s of [-1, 1]) for (let i = 0; i < 6; i++) spray.push({
          x: x + s * px * 5, y: 0, vx: s * (20 + Math.random() * 90), vy: 40 + Math.random() * 80,
          life: 0.6, col: LOOK.bits[i % LOOK.bits.length],
        });
      }
    }

    spray = spray.filter((p) => {
      p.x += p.vx * dt;
      p.vy -= 320 * dt;
      p.y = Math.max(0, p.y + p.vy * dt);
      return (p.life -= dt) > 0;
    });
  }

  function draw(now) {
    const t = now / 1000;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(land, 0, 0, W, H);
    ctx.imageSmoothingEnabled = false;
    drawAir(now);
    if (season === "winter") {
      drawFlag(t);
      // on its way down it passes behind him
      if (toil === "slip") drawBall();
    }
    plants.forEach((p) => drawPlant(p, t));
    if (surfing) drawWater(t);
    if (season === "autumn") drawKite(t, snap(lift));

    const up = drawDino(t);
    if (surfing) drawBoard(up);
    if (season === "spring" && !(lift > 0)) {
      ctx.save();
      ctx.translate(snap(x), ground - up);
      ctx.scale(turning > 0 ? 1 : dir, 1);
      if (turning > 0) stamp(CAN, -4 * px, -12 * px);
      else stamp(pouring && pour > 0.12 ? CAN_POUR : CAN, 6 * px, -14 * px);
      ctx.restore();
    }
    for (const d of drops) cell(snap(d.x), ground - snap(d.y) - px, d.splash ? "#a9c6ef" : PAL.b);
    for (const p of spray) {
      ctx.globalAlpha = Math.min(1, p.life * 3);
      cell(snap(p.x), soil(p.x) - snap(p.y) - px, p.col);
    }
    ctx.globalAlpha = 1;
    if (season === "winter" && toil !== "slip") drawBall();
    for (const b of breath) {
      ctx.globalAlpha = 0.8 * (1 - b.age / 1.1);
      ctx.fillStyle = SNOW;
      const s = b.age < 0.35 ? 2 : 3;
      ctx.fillRect(snap(b.x + b.dir * b.age * 7 * px), snap(b.y - b.age * 5 * px), s * px, (s - 1) * px);
    }
    ctx.globalAlpha = 1;
  }

  /* ── loop: only while the hero is on screen ── */
  let raf = 0, last = 0, frame = 0, visible = true;
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    const f = Math.floor(now / 150);
    if (f !== frame) drawLand((frame = f));
    step(dt, now);
    draw(now);
  }
  function run() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (visible && !reduced.matches) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }

  function resize() {
    const old = W;
    layout();
    x = old ? (x / old) * W : W * 0.42;
    toil = "push";
    since = droop = slump = 0;
    breath = [];
    drops = [];
    plants = [];
    v = 0;
    // a few things are already there when the page opens
    if (season === "winter") {
      x = hill.from;
      ballX = x + 12 * px;
      stepWinter(0, 0);
      lean = 1;
    }
    if (season === "spring") {
      const gap = px * 22, n = Math.floor((W - gap) / gap);
      for (let i = 0; i < n; i++) {
        const wet = [RIPE, 4, RIPE, 0, 2, 0, RIPE, 1, 0, 3][i % 10];
        plants.push({ x: snap((W - (n - 1) * gap) / 2 + i * gap), wet, stage: wet, from: 0, since: 9, old: hash(i, 8) * 40, shake: 0 });
      }
    }
    [kite.x, kite.y] = kiteGoal(0);
    kite.vx = kite.vy = 0;
    drawLand(frame);
    draw(performance.now());
  }
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(hero);
  reduced.addEventListener("change", run);

  hero.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    pointer = e.clientX;
    pointerAt = performance.now();
  });
  hero.addEventListener("click", (e) => {
    if (e.target.closest("a, button") || reduced.matches) return;
    pointer = e.clientX;
    pointerAt = performance.now();
    if (lift === 0) vLift = 330;
    // both hands off the ball: there it goes
    if (toil === "push" || toil === "teeter") { ballV = 0; enter("slip"); }
  });
})();
