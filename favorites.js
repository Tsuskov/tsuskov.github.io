/* Favorites — tiny animated visualizers in the language of the lake scene:
   the world is made of dots, whatever moves in it is made of pixels.
   24×24 cells at 4 px each, the pixel size of the dino. Blue is the actor,
   orange marks the one moment that matters. Steps at ~7 fps. */
(() => {
  const N = 24;
  const P = {
    faint: "#5c5b56", dot: "#8f8d86", snow: "#faf9f5", night: "#141414",
    blue: "#6f9fe0", deep: "#2f5597", orange: "#ff8205", signal: "#f5c542",
  };

  const px = (c, x, y, col) => {
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), 1, 1);
  };
  const block = (c, x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  };
  // a dot centred on (x, y); r in cells
  const dot = (c, x, y, r, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  };
  const at = (a, b, u) => a + (b - a) * u;
  const dotted = (c, x0, y0, x1, y1, col = P.faint) => {
    const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 2);
    for (let i = 0; i <= n; i++) dot(c, at(x0, x1, i / n), at(y0, y1, i / n), 0.32, col);
  };
  // a node: 3×3 pixels centred on the cell (x, y)
  const node = (c, x, y, col) => block(c, x - 1, y - 1, 3, 3, col);
  const bitmap = (c, rows, x, y, col, s = 1) =>
    rows.forEach((row, j) => [...row].forEach((v, i) => {
      if (v === "#") block(c, x + i * s, y + j * s, s, s, col);
    }));

  /* 5×7 letters, same cut as the name at the top of the page */
  const BIG = {
    "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
    "7": ["#####", "....#", "...#.", "...#.", "..#..", "..#..", "..#.."],
    H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  };

  /* ── backprop: the signal runs forward, the gradient comes back orange ── */
  const LAYERS = [[3, [4, 12, 20]], [12, [8, 16]], [20, [12]]];
  const EDGES = [];
  LAYERS.slice(0, -1).forEach(([x0, a], i) => {
    const [x1, b] = LAYERS[i + 1];
    a.forEach((y0) => b.forEach((y1) => EDGES.push([x0, y0, x1, y1])));
  });
  function backprop(c, f) {
    const t = f % 34;
    let x = null, col = P.snow;
    if (t < 12) { x = at(3, 20, t / 11); col = P.blue; }
    else if (t >= 16 && t < 28) { x = at(20, 3, (t - 16) / 11); col = P.orange; }
    EDGES.forEach(([x0, y0, x1, y1]) => dotted(c, x0 + 0.5, y0 + 0.5, x1 + 0.5, y1 + 0.5));
    if (x !== null) EDGES.forEach(([x0, y0, x1, y1]) => {
      if (x > x0 && x < x1) px(c, x, at(y0, y1, (x - x0) / (x1 - x0)), col);
    });
    LAYERS.forEach(([lx, ys]) => ys.forEach((y) =>
      node(c, lx, y, x !== null && Math.abs(x - lx) < 2 ? col : P.snow)));
  }

  /* ── A*: the search leans toward the goal, then the path lights up ── */
  const AS = (() => {
    const M = 12;
    // one wall from below, one from above: no direct way, so it has to search
    const wall = (x, y) => (x === 4 && y >= 4) || (x === 7 && y <= 7);
    const start = 10 * M + 1, goal = 1 * M + 10;
    const h = (i) => Math.abs((i % M) - 10) + Math.abs(((i / M) | 0) - 1);
    const g = new Array(M * M).fill(Infinity), prev = new Array(M * M).fill(-1);
    const open = [start], closed = [];
    g[start] = 0;
    while (open.length) {
      open.sort((a, b) => g[a] + h(a) - g[b] - h(b) || h(a) - h(b));
      const cur = open.shift();
      closed.push(cur);
      if (cur === goal) break;
      const x = cur % M, y = (cur / M) | 0;
      [[1, 0], [0, -1], [-1, 0], [0, 1]].forEach(([dx, dy]) => {
        const nx = x + dx, ny = y + dy, ni = ny * M + nx;
        if (nx < 0 || ny < 0 || nx >= M || ny >= M || wall(nx, ny) || g[ni] <= g[cur] + 1) return;
        g[ni] = g[cur] + 1;
        prev[ni] = cur;
        if (!open.includes(ni)) open.push(ni);
      });
    }
    const path = [];
    for (let i = goal; i >= 0; i = prev[i]) path.unshift(i);
    return { M, wall, start, goal, closed, path };
  })();
  function astar(c, f) {
    const searchT = Math.ceil(AS.closed.length / 3);
    const t = f % (searchT + AS.path.length + 12);
    const seen = new Set(AS.closed.slice(0, t * 3));
    const path = new Set(AS.path.slice(0, Math.max(0, t - searchT)));
    for (let i = 0; i < AS.M * AS.M; i++) {
      const x = i % AS.M, y = (i / AS.M) | 0, cx = x * 2 + 1, cy = y * 2 + 1;
      if (AS.wall(x, y)) block(c, cx - 1, cy - 1, 2, 2, P.dot);
      else if (path.has(i)) dot(c, cx, cy, 0.8, P.snow);
      else if (seen.has(i)) dot(c, cx, cy, 0.6, P.blue);
      else dot(c, cx, cy, 0.3, P.faint);
    }
    block(c, (AS.start % AS.M) * 2, ((AS.start / AS.M) | 0) * 2, 2, 2, P.snow);
    block(c, (AS.goal % AS.M) * 2, ((AS.goal / AS.M) | 0) * 2, 2, 2, P.orange);
  }

  /* ── graph: a token walks the edges ── */
  const GN = [[4, 4], [18, 3], [12, 11], [3, 16], [20, 14], [12, 21]];
  const GE = [[0, 1], [0, 2], [1, 2], [2, 4], [4, 5], [5, 3], [3, 0], [1, 4], [2, 3]];
  const GW = [0, 2, 1, 4, 5, 3];
  function graph(c, f) {
    const leg = Math.floor(f / 7) % GW.length, u = (f % 7) / 7;
    const from = GW[leg], to = GW[(leg + 1) % GW.length];
    GE.forEach(([a, b]) =>
      dotted(c, GN[a][0] + 0.5, GN[a][1] + 0.5, GN[b][0] + 0.5, GN[b][1] + 0.5));
    GN.forEach(([x, y], i) => node(c, x, y, i === from && u < 0.4 ? P.blue : P.snow));
    const x = Math.round(at(GN[from][0], GN[to][0], u)), y = Math.round(at(GN[from][1], GN[to][1], u));
    if (u > 0.2) block(c, x, y, 2, 2, P.blue);
  }

  /* ── higgs: two beams collide, rings of dots fly out, the H remains ── */
  function higgs(c, f) {
    const t = f % 40;
    if (t < 10) {
      for (let x = 1; x < N; x += 2) dot(c, x, 12, 0.3, P.faint);
      for (let k = 0; k < 4; k++) {
        const x = t + 1 - k;
        if (x < 0) continue;
        const col = k ? P.deep : P.blue;
        block(c, x, 11, 1, 2, col);
        block(c, N - 1 - x, 11, 1, 2, col);
      }
      return;
    }
    const r = (t - 10) * 1.5;
    [0, 3, 6].forEach((lag, k) => {
      const q = r - lag;
      if (q < 1 || q > 12) return;
      const n = 8 + k * 4;
      for (let i = 0; i < n; i++) {
        const a = ((i + k / 2) / n) * Math.PI * 2;
        dot(c, 12 + Math.cos(a) * q, 12 + Math.sin(a) * q, at(0.75, 0.25, q / 12), k ? P.dot : P.orange);
      }
    });
    if (t === 10) block(c, 10, 10, 4, 4, P.snow);
    if (t > 13 && t < 38) bitmap(c, BIG.H, 7, 5, P.snow, 2);
  }

  /* ── gluon: two quarks trade colour charge over a wobbling spring ── */
  function gluon(c, f) {
    const t = f % 40, swapped = t >= 20, u = Math.min(1, (t % 20) / 14);
    const [a, b] = swapped ? [P.orange, P.blue] : [P.blue, P.orange];
    // confinement: they drift apart and get pulled back
    const pull = Math.round(Math.sin((f / 20) * Math.PI) ** 2 * 2);
    const l = 2 - pull, r = 18 + pull;
    const from = l + 4, to = r - 1, g = Math.round(at(from, to, u));
    for (let x = from; x <= to; x++) {
      const y = 12 + Math.round(Math.sin((x + f) * 0.8) * 2);
      const mine = Math.abs(x - g) < 2, other = Math.abs(from + to - x - g) < 2;
      px(c, x, y, u < 1 && mine ? a : u < 1 && other ? b : P.dot);
    }
    // the charge has arrived: both quarks change colour
    [[l, u < 1 ? a : b], [r, u < 1 ? b : a]].forEach(([x, col]) => {
      block(c, x, 10, 4, 4, col);
      px(c, x + 1, 11, P.snow);
    });
  }

  /* ── neutrino: sails through the lattice, which never notices ── */
  function neutrino(c, f) {
    for (let x = 3; x < N; x += 3)
      for (let y = 3; y < N; y += 3) dot(c, x, y, 0.42, P.faint);
    const t = f % 30, flavor = [P.blue, P.snow, P.orange][Math.floor(t / 8) % 3];
    for (let k = 7; k >= 0; k--) {
      const s = t - k, y = N - 2 - s;
      if (s < 0 || y < 0) continue;
      if (k) { if (k % 2 === 0) px(c, s, y + 1, k < 5 ? P.dot : P.faint); }
      else block(c, s, y, 2, 2, flavor);
    }
  }

  /* ── titanium: its tile in the periodic table, a glint along the frame ── */
  const FRAME = [];
  for (let i = 1; i < 23; i += 2) FRAME.push([i, 1]);
  for (let i = 1; i < 23; i += 2) FRAME.push([23, i]);
  for (let i = 23; i > 1; i -= 2) FRAME.push([i, 23]);
  for (let i = 23; i > 1; i -= 2) FRAME.push([1, i]);
  function titanium(c, f) {
    const glint = f % (FRAME.length + 16);
    FRAME.forEach(([x, y], i) => {
      const lag = glint - i;
      if (lag >= 0 && lag < 5) dot(c, x, y, 0.8 - lag * 0.08, lag < 2 ? P.snow : P.blue);
      else dot(c, x, y, 0.45, P.faint);
    });
    const two = ["###", "..#", "###", "#..", "###"];
    bitmap(c, two, 4, 4, P.blue);
    bitmap(c, two, 8, 4, P.blue);
    block(c, 5, 11, 8, 2, P.snow);
    block(c, 8, 11, 2, 9, P.snow);
    block(c, 15, 11, 2, 2, P.snow);
    block(c, 15, 14, 2, 6, P.snow);
  }

  /* ── planck: down the energy ladder, one photon per jump ── */
  const LV = [5, 9, 14, 21];
  // small gap: long orange wave, big gap: short blue one
  const PHOTON = [[P.orange, 0.7], [P.snow, 1], [P.blue, 1.6]];
  function planck(c, f) {
    const t = f % 46, stage = Math.min(3, Math.floor(t / 13)), s = t - stage * 13;
    LV.forEach((y) => { for (let x = 2; x <= 14; x += 2) dot(c, x, y + 0.5, 0.5, P.faint); });
    const jumped = stage < 3 && s >= 4;
    const y = LV[stage + (jumped ? 1 : 0)];
    if (jumped && s === 4) for (let q = LV[stage]; q < y - 2; q += 2) dot(c, 8.5, q, 0.4, P.blue);
    block(c, 7, y - 3, 3, 3, P.blue);
    if (!jumped) return;
    const [col, k] = PHOTON[stage];
    for (let q = 0; q < 7; q++) {
      const x = 11 + (s - 4) * 2 - q;
      if (x >= 12 && x < N) px(c, x, y - 2 + Math.round(Math.sin(x * k) * 1.4), col);
    }
  }

  /* ── 73 & 37: mirror primes, wiped into each other; binary underneath ── */
  const pair = (a, b) => {
    const grid = document.createElement("canvas");
    grid.width = grid.height = N;
    const g = grid.getContext("2d");
    bitmap(g, BIG[a], 1, 2, P.snow, 2);
    bitmap(g, BIG[b], 13, 2, P.snow, 2);
    return grid;
  };
  const P73 = pair("7", "3"), P37 = pair("3", "7");
  function emirp(c, f) {
    const t = f % 48, now = t < 24 ? P73 : P37, old = t < 24 ? P37 : P73;
    const cut = Math.min(N, (t % 24) * 4);
    if (cut) c.drawImage(now, 0, 0, cut, N, 0, 0, cut, N);
    if (cut < N) {
      c.drawImage(old, cut, 0, N - cut, N, cut, 0, N - cut, N);
      block(c, cut, 1, 1, 16, P.blue);
    }
    const bits = t < 24 ? "1001001" : "100101";
    const x0 = 12 - (bits.length - 1) * 1.5;
    [...bits].forEach((b, i) =>
      dot(c, x0 + i * 3, 21, b === "1" ? 0.95 : 0.4, b === "1" ? P.blue : P.dot));
  }

  /* ── euler: e^iθ orbits the unit circle; at θ = π it lands on −1 ── */
  const TURN = 32;
  const onCircle = (i) => {
    const a = (i / TURN) * Math.PI * 2;
    return [12 + 9.5 * Math.cos(a), 12 - 9.5 * Math.sin(a)];
  };
  function euler(c, f) {
    // hold for a moment at π
    const t = f % (TURN + 10), i = t <= 16 ? t : Math.max(16, t - 10);
    const landed = i === 16;
    for (let q = 1; q < N; q += 2) { dot(c, q, 12, 0.26, P.faint); dot(c, 12, q, 0.26, P.faint); }
    for (let q = 0; q < TURN; q++) {
      const lag = (i - q + TURN) % TURN;
      dot(c, ...onCircle(q), lag < 9 ? 0.75 - lag * 0.03 : 0.45, lag < 9 ? P.blue : P.dot);
    }
    const [x, y] = onCircle(i);
    dotted(c, 12, 12, x, y, landed ? P.orange : P.snow);
    block(c, Math.round(x - 1.5), Math.round(y - 1.5), 3, 3, landed ? P.orange : P.snow);
  }

  /* ── gauss: samples fall like snow and pile up into the bell ── */
  const GA = (() => {
    const target = Array.from({ length: 12 }, (_, x) =>
      Math.round(9.5 * Math.exp(-((x - 5.5) ** 2) / (2 * 2.2 ** 2))));
    const rem = target.slice(), h = new Array(12).fill(0), drops = [];
    let seed = 7;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    const total = target.reduce((a, b) => a + b);
    while (drops.length < total) {
      const x = (rnd() * 12) | 0;
      if (rem[x]) { rem[x]--; drops.push([x, 11 - h[x]++]); }
    }
    return { target, drops };
  })();
  function gauss(c, f) {
    const t = f % (GA.drops.length + 30), full = t > GA.drops.length + 6;
    for (let x = 0; x < 12; x++) dot(c, x * 2 + 1, 23, 0.3, P.faint);
    GA.drops.forEach(([x, row], i) => {
      const y = (t - i) * 2;
      if (y < 0) return;
      const top = full && row === 12 - GA.target[x];
      if (y < row) dot(c, x * 2 + 1, y * 2 + 1, 0.6, P.snow);
      else dot(c, x * 2 + 1, row * 2 + 1, 0.78, top ? P.orange : P.blue);
    });
  }

  /* ── batman: the signal over a sleeping city ── */
  const BAT = [
    ".......#...#.......",
    "...#...#####...#...",
    ".###...#####...###.",
    "###################",
    "###################",
    "###################",
    ".#################.",
    "..###.#######.###..",
    "...#...#####...#...",
    ".........#.........",
  ];
  const CITY = [2, 3, 3, 1, 2, 2, 1, 1, 3, 1, 2, 2];
  function batman(c, f) {
    const off = f % 44 === 0 || f % 44 === 2; // the lamp stutters
    CITY.forEach((h, i) => {
      for (let r = 0; r < h; r++) {
        const lit = (i * 7 + r * 5 + Math.floor(f / 20)) % 11 === 0;
        dot(c, i * 2 + 1, 23 - r * 2, lit ? 0.6 : 0.4, lit ? P.signal : P.faint);
      }
    });
    for (let y = 0; y < 17; y++) for (let x = 0; x < N; x++)
      if (((x - 11.5) / 12) ** 2 + ((y - 8) / 8.2) ** 2 <= 1) px(c, x, y, off ? P.faint : P.signal);
    // 19 wide in 24: sits half a cell left, so draw it on the half
    c.save();
    c.translate(0.5, 0);
    bitmap(c, BAT, 2, 3, P.night);
    c.restore();
  }

  /* ── bootstrap ── */
  const R = {
    backprop, astar, graph, higgs, gluon, neutrino,
    titanium, euler, gauss, batman, emirp, planck,
  };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tiles = [...document.querySelectorAll(".fav-tile")];
  // 12 device pixels per cell: round dots and crisp pixels up to 3× screens
  const views = tiles.map((t) => {
    const canvas = t.querySelector(".fav-viz");
    canvas.width = canvas.height = N * 12;
    const c = canvas.getContext("2d");
    c.scale(12, 12);
    c.imageSmoothingEnabled = false;
    return { c, fn: R[t.dataset.viz] };
  });
  const draw = (v, f) => {
    v.c.clearRect(0, 0, N, N);
    v.fn(v.c, f);
  };
  /* Always animate: these are tiny 7 fps pixel tiles, and iOS "Reduce
     Motion" would otherwise freeze them to a single frame. */
  let f = 0;
  views.forEach((v) => draw(v, f));
  setInterval(() => { f++; views.forEach((v) => draw(v, f)); }, 150);

  /* museum placard: hover (mouse) or tap selects a specimen */
  const placard = document.getElementById("fav-placard");
  const pk = document.getElementById("fav-p-kicker");
  const pn = document.getElementById("fav-p-name");
  const pd = document.getElementById("fav-p-desc");
  let selected = null, swapTimer = null;
  function select(tile) {
    if (tile === selected) return;
    if (selected) {
      selected.classList.remove("selected");
      selected.setAttribute("aria-pressed", "false");
    }
    selected = tile;
    tile.classList.add("selected");
    tile.setAttribute("aria-pressed", "true");
    const apply = () => {
      const de = document.documentElement.lang === "de";
      pk.textContent = (de && tile.dataset.kickerDe) || tile.dataset.kicker;
      pn.textContent = (de && tile.dataset.nameDe) || tile.dataset.name;
      pd.innerHTML = " — " + ((de && tile.dataset.descDe) || tile.dataset.desc);
      placard.classList.remove("swap");
    };
    clearTimeout(swapTimer);
    if (reduced) apply();
    else {
      placard.classList.add("swap");
      swapTimer = setTimeout(apply, 110);
    }
  }
  tiles.forEach(t => {
    t.addEventListener("click", () => select(t));
    t.addEventListener("pointerenter", e => {
      if (e.pointerType === "mouse") select(t);
    });
  });
  if (tiles.length) select(tiles[0]);

  // re-render the placard in the new language
  document.addEventListener("langchange", () => {
    if (!selected) return;
    const tile = selected;
    selected = null;
    select(tile);
  });
})();
