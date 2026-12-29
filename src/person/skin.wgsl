// HER SKIN in her twenties and thirties (numbers: person.ts; tone, freckles and lips: complexion.ts, painted by paint.ts).
// The engine's skin was measured on one man: his pores, folds, eye bags, patches of shine, each at its own place on the unrolled face. On her face they would be somebody else's.
// So between about 20 and 45 the finished skin is replaced here by a smooth one: her own colour everywhere, only a little of the fine grain, no folds.
/** 1: the skin is hers. */
fn herPay() -> f32 { return smoothstep(0.30, 0.80, dA.agr.y); }
/** What is left of a patch that was placed by hand on his face. */
fn hisPay() -> f32 { return 1.0 - herPay(); }
/** Her tile: melanin and blood of the freckles (natural logarithms), 0, the red of the lips. */
fn herTile(uv: vec2f, gx: vec2f, gy: vec2f) -> vec4f {
  let p = (uv - YAS_BENEK.xy) / YAS_BENEK.zw; if (any(p < vec2f(0.0)) || any(p > vec2f(1.0))) { return vec4f(0.0); } let k = 0.5 / YAS_BENEK.zw;
  let t = 255.0 * textureSampleGrad(dRenk, dOrn, 0.5 * (clamp(p, vec2f(0.006), vec2f(0.994)) + vec2f(1.0, 0.0)), 2, gx * k, gy * k); return vec4f((t.xy - 128.0) / 100.0, 0.0, t.w / 255.0);
}
/** A soft round spot on the unrolled face, mirrored: c, r in mm from the middle line and from the bottom. */
fn herSpot(p: vec2f, c: vec2f, r: vec2f) -> f32 { let d = (vec2f(abs(p.x - 200.0), p.y) - c) / r; return exp(-dot(d, d)); }
/** How dark the inside of the nostril is, 0 to 1. Traced on the front portrait: only a thin crescent under the upper rim is dark, the wall below it catches the light. x: height on the unrolled face, y: how far out the dark reaches there, mm. */
const HER_NOSE = array<vec2f, 12>(vec2f(217.5, 8.0), vec2f(218.0, 9.3), vec2f(218.9, 11.6), vec2f(219.45, 13.2), vec2f(220.1, 15.3), vec2f(220.5, 15.6), vec2f(221.1, 14.4), vec2f(221.8, 12.5), vec2f(223.0, 10.8), vec2f(225.5, 9.0), vec2f(227.5, 6.5), vec2f(230.0, 4.0));
fn herHole(p: vec2f) -> f32 {
  let nx = abs(p.x - 200.0); if (nx > 18.0 || p.y < 216.5 || p.y > 231.0) { return 0.0; }
  var out = 5.0; for (var i = 0u; i < 11u; i++) { let a = HER_NOSE[i]; let b = HER_NOSE[i + 1u]; if (p.y >= a.x) { out = mix(a.y, b.y, saturate((p.y - a.x) / (b.x - a.x))); } }
  return smoothstep(-0.5, 0.7, out - nx) * smoothstep(4.2, 6.0, nx) * smoothstep(216.8, 217.8, p.y) * smoothstep(229.0, 225.5, p.y);
}
/** Small round freckles, too many to list: one at most in every `cell` mm, each with its own place, size and strength. `stretch`: mm on the face for one mm of the unrolled skin, so that they stay round. `share`: how many of the cells have one. */
fn herDots(p: vec2f, stretch: vec2f, cell: f32, share: f32, seed: u32) -> f32 {
  let g = floor(p / cell); var s = 0.0;
  for (var j = -1; j <= 1; j++) { for (var i = -1; i <= 1; i++) {
    let c = g + vec2f(f32(i), f32(j)); var h = (u32(i32(c.x) + 4096) * 1597334677u) ^ (u32(i32(c.y) + 4096) * 3812015801u) ^ (seed * 747796405u); h = (h ^ (h >> 15u)) * 2246822519u; h = (h ^ (h >> 13u)) * 3266489917u; h ^= h >> 16u;
    let a = f32(h & 255u) / 255.0; let b = f32((h >> 8u) & 255u) / 255.0; let r = f32((h >> 16u) & 255u) / 255.0; let k = f32(h >> 24u) / 255.0; if (k > share) { continue; }
    let d = length((p - (c + 0.15 + 0.7 * vec2f(a, b)) * cell) * stretch) / (cell * (0.15 + 0.20 * r * r)); s = max(s, smoothstep(1.55, 0.15, d) * (0.45 + 0.55 * fract(13.0 * r + 7.0 * a)));
  } }
  return s;
}
/** The wet inside of the lids on the unrolled skin (left half, nx), from the middle of the edge inwards; at both corners it begins at the edge itself: lower and upper border, mm. */
const HER_WET = array<vec3f, 11>(vec3f(29.2, 270.2, 271.3), vec3f(31.0, 269.2, 272.4), vec3f(33.0, 268.3, 274.6), vec3f(35.4, 267.3, 275.7), vec3f(38.2, 266.2, 276.1), vec3f(41.7, 264.6, 275.4), vec3f(44.8, 263.7, 274.0), vec3f(47.5, 263.4, 272.8), vec3f(49.6, 263.4, 271.6), vec3f(51.5, 264.2, 269.6), vec3f(52.9, 265.8, 267.4));
fn herWet(nx: f32, y: f32) -> f32 {
  if (nx < 29.2 || nx > 52.9) { return 0.0; } var e = HER_WET[0]; for (var i = 0u; i < 10u; i++) { let a = HER_WET[i]; let b = HER_WET[i + 1u]; if (nx >= a.x) { e = mix(a, b, saturate((nx - a.x) / (b.x - a.x))); } }
  return smoothstep(-0.1, 0.4, min(y - e.y, e.z - y));
}
/** Threads of light, about -0.6 to 1.2, nought on average. The unrolled skin is stretched differently on forehead, cheeks and chin, so each has its own measure (mm on the face). */
fn herNet(p: vec2f, fp: f32) -> f32 {
  let far = smoothstep(0.95, 0.25, fp); if (far <= 0.0) { return 0.0; } let nx = abs(p.x - 200.0);
  let chin = herSpot(p, vec2f(0.0, 171.0), vec2f(20.0, 9.0)); let brow = smoothstep(296.0, 312.0, p.y) * smoothstep(60.0, 35.0, nx); let cheek = herSpot(p, vec2f(48.0, 243.0), vec2f(24.0, 17.0));
  let low = smoothstep(188.0, 172.0, p.y); let q = vec2f(p.x - 200.0, p.y - 171.0) * mix(vec2f(1.0), vec2f(0.64, 2.6), low);
  // threads: rings around the middle of the forehead, the chin and each eye, bent and broken up
  var r = length(q); if (brow > 0.0) { r = length((p - vec2f(203.0, 331.0)) * vec2f(1.05, 1.24)); } else if (low < 0.5) { r = length(vec2f(nx - 41.0, p.y - 272.0)); }
  let mid = max(brow, chin); let core = mid * smoothstep(17.0, 5.0, r); r += mid * 3.2 * gur(q / 8.5, dA.tohum ^ 926u).x; // no target drawn on the middle of the forehead or the chin
  let bend = gur(q / 3.4, dA.tohum ^ 911u); let ring = sin(6.2832 * r / 1.25 + 7.0 * bend.x + 2.4 * gur(q / 1.3, dA.tohum ^ 924u).x); let broken = saturate(0.55 + 1.6 * gur(q / 1.9, dA.tohum ^ 925u).x);
  let cells = 1.25 * gur(q / 0.62, dA.tohum ^ 912u).x + 0.95 * gur(q / 0.33, dA.tohum ^ 916u).x;
  return far * ((smoothstep(0.05, 0.95, ring) - 0.33) * broken * max(max(chin, 0.9 * brow) * (1.0 - core), 0.8 * cheek) + cells * mix(0.8, 1.0, cheek));
}
/** o0: the engine's skin; broad, fine: slopes of its folds and of its cells (mm per mm); A: stretch of the unrolled skin; gx, gy: one pixel. */
fn herSkin(o0: Deri, uv: vec2f, broad: vec2f, fine: vec2f, A: vec3f, gx: vec2f, gy: vec2f, fp: f32) -> Deri {
  let w = herPay(); if (w <= 0.0) { return o0; }
  let t = herTile(uv, gx, gy); let p = uv * 400.0; var lip = t.w;
  // The red of the lips reaches over the ridge that borders the lower one, and its edge is frayed: fine upright fibres, no drawn line.
  if (abs(p.y - 190.0) < 16.0 && abs(p.x - 200.0) < 34.0) { let l = herTile(vec2f(uv.x, (191.0 + (p.y - 191.0) * select(1.0, 0.955, p.y < 191.0)) / 400.0), gx, gy).w; lip = saturate(l + smoothstep(1.4, 0.4, fp) * 1.5 * l * (1.0 - l) * (gur(vec2f(p.x / 0.42, p.y / 1.5), dA.tohum ^ 920u).x + 0.5 * gur(vec2f(p.x / 0.2, p.y / 0.8), dA.tohum ^ 921u).x)); }
   let base = dYasTaban(uv); var o = o0;
  // Colour: her tone, freckles, and a very faint unevenness of the blood.
  let even = mix(0.15, 1.0, smoothstep(62.0, 118.0, p.y)); /* neck and chest are plain: there the unrolled skin is squeezed and every grain becomes a streak */ let far = smoothstep(1.6, 0.5, fp); let uneven = even * far * (0.17 * gur(p / 3.1, dA.tohum ^ 901u).x + 0.22 * gur(p / 1.4, dA.tohum ^ 902u).x);
  // The finest freckles are too many to list: a sprinkle where the listed ones are dense, on the nose and the cheeks, thinner on the forehead.
  let where_ = max(1.5 * max(herSpot(p, vec2f(0.0, 252.0), vec2f(17.0, 26.0)), herSpot(p, vec2f(44.0, 240.0), vec2f(30.0, 20.0))), max(0.9 * herSpot(p, vec2f(0.0, 330.0), vec2f(48.0, 24.0)), max(0.55 * smoothstep(69.0, 60.0, p.y), 0.42 * herSpot(p, vec2f(26.0, 205.0), vec2f(34.0, 26.0))))); let real = clamp(vec2f(length(A.xy), length(A.yz)), vec2f(0.4), vec2f(2.5)); let bend = p + 0.16 * gur(p / 0.9, dA.tohum ^ 905u).yz; let speck = max(herDots(bend, real, 1.45, min(0.85, 0.09 + 0.50 * where_), 5u), 0.8 * herDots(bend + 0.7, real, 0.95, min(0.8, 0.05 + 0.44 * where_), 9u)) * smoothstep(1.4, 0.4, fp);
  // Her shine is not a smooth patch: it sits on the ridges between the fine lines of the skin, short bright threads that run in arcs around the bright spots.
  let net = herNet(p, fp);
  let grooves = clamp(-dot(broad, broad) * 2.0, -0.12, 0.0); let inner = smoothstep(4.5, 0.0, abs(p.y - 191.0)) * smoothstep(30.0, 10.0, abs(p.x - 200.0));
  let lowL = smoothstep(192.0, 188.5, p.y); let side = smoothstep(9.0, 19.0, abs(p.x - 200.0)); let ends = smoothstep(14.0, 23.0, abs(p.x - 200.0)); let line = smoothstep(0.30, 0.62, abs(gur(vec2f((p.x + 0.4 * gur(p / 2.2, dA.tohum ^ 917u).x) / 1.5, p.y / 9.0), dA.tohum ^ 918u).x)) * smoothstep(19.0, 13.0, abs(p.x - 200.0)); /* upright creases; near the corners the unrolled skin is stretched and one crease became a band */ let bow = 4.0 * lip * (1.0 - lip) * (1.0 - lowL) * smoothstep(17.0, 9.0, abs(p.x - 200.0)); /* the pale edge of her cupid's bow */ let right = smoothstep(5.0, 14.0, p.x - 200.0); let lipM = HER_LIP.x - 0.38 + 0.10 * inner + lowL * (-0.10 + 0.42 * side + 0.58 * ends + 0.16 * right) - 0.55 * bow + (1.0 - lowL) * (0.16 + 0.34 * ends + 0.10 * side) + (0.36 + 0.22 * side * lowL) * line; let lipK = HER_LIP.y + 1.16 + 0.26 * inner + - 0.45 * bow + lowL * (0.08 + 0.20 * side + 0.28 * right + 0.10 * ends + 0.20 * herSpot(p, vec2f(0.0, 188.5), vec2f(10.0, 3.5))) + (0.10 + 0.25 * side * lowL) * line + (1.0 - lowL) * (0.25 * smoothstep(9.0, 3.0, abs(p.x - 200.0)) + 0.02) + 0.20 * gur(vec2f((p.x + 0.55 * gur(p / vec2f(2.6, 1.7), dA.tohum ^ 914u).x) / 0.8, p.y / 2.8), dA.tohum ^ 903u).x;
  // Inside the nostrils hardly any light gets back out: a narrow dark crescent right under the upper rim, gone a millimetre lower.
  let nx = abs(p.x - 200.0); let hole = herHole(p);
  // The lashes stand close together: a dark line along the upper lid, widest towards the outer corner. The skin under the eye is thin and a little darker.
  let up = max(kpPay, 0.0); let lw = smoothstep(0.003, 0.018, -kpPay); let band = mix(0.50, 1.45, smoothstep(-8.0, 6.0, kpYer.x)) + 0.65 * smoothstep(5.0, 11.0, kpYer.x); let ld = max(kpYer.y - mix(1.35, 0.35, smoothstep(3.0, 11.0, kpYer.x)), 0.0) / band;
  let liner = up * smoothstep(-13.0, -7.0, kpYer.x) * smoothstep(17.5, 14.5, kpYer.x) * exp(-ld * ld); let under = max(lw * (0.75 * smoothstep(0.3, 1.6, kpYer.y) * smoothstep(9.0, 3.0, kpYer.y) ), 0.9 * herSpot(p, vec2f(43.0, 260.3), vec2f(14.0, 3.6))); let pd = (p.y - 280.0 + 0.22 * (nx - 38.0)) / 3.4; let platform = exp(-pd * pd) * smoothstep(23.0, 30.0, nx) * smoothstep(54.0, 48.0, nx); // the lid under its fold
  // The fold above the lid, traced on the photograph: a thin dark line, and the lid between it and the lashes in its shade.
  let foldY = 283.3 + 4.5 * exp(-(nx - 25.8) * (nx - 25.8) / 27.0) - 1.2 * smoothstep(42.0, 52.0, nx); let fd = p.y - foldY; let fw = select(1.5, 0.55, fd > 0.0); let fold = exp(-fd * fd / (fw * fw)) * smoothstep(20.0, 23.0, nx) * smoothstep(55.0, 47.0, nx);
  let lilac = herSpot(p, vec2f(31.0, 258.5), vec2f(8.5, 4.2)); /* thin skin below the inner corner */ let lash = herSpot(p, vec2f(50.0, 262.0), vec2f(9.0, 3.0)); let gold = herSpot(p, vec2f(25.0, 268.0), vec2f(4.5, 4.5)); let rim = smoothstep(262.2, 263.4, p.y) * smoothstep(268.8, 267.2, p.y) * smoothstep(33.0, 36.0, nx) * smoothstep(56.5, 53.0, nx); let wet = herWet(nx, p.y); let tear = herSpot(p, vec2f(31.6, 268.5), vec2f(2.4, 3.4)); // the wet edge of the lower lid is pale; so is the skin at the inner corner
  // Read off the difference between her front picture and this drawing: fairer under the brow, below the eye and between the brows; redder on the outer cheeks.
  let fair = 0.42 * herSpot(p, vec2f(0.0, 249.5), vec2f(8.0, 4.6)) + 0.42 * herSpot(p, vec2f(47.0, 291.0), vec2f(15.0, 7.0)) + 0.34 * herSpot(p, vec2f(40.0, 255.0), vec2f(17.0, 7.0)) + 0.20 * herSpot(p, vec2f(0.0, 306.0), vec2f(24.0, 14.0)) + 0.16 * herSpot(p, vec2f(12.0, 262.0), vec2f(7.0, 16.0)); let bone = p.y - 67.0 + 7.0 * exp(-nx * nx / 260.0) + 1.6 * gur(p / 7.0, dA.tohum ^ 931u).x; let chest = smoothstep(14.0, -16.0, bone) * smoothstep(110.0, 60.0, nx); let throat = 0.14 * smoothstep(64.0, 70.0, p.y) * smoothstep(120.0, 96.0, p.y) * smoothstep(80.0, 50.0, nx) + 0.16 * herSpot(p, vec2f(0.0, 98.0), vec2f(30.0, 24.0)) - 0.30 * herSpot(p, vec2f(84.0, 156.0), vec2f(26.0, 12.0)); /* shade under the edge of the jaw */ // her neck is as fair as in the pictures; the sun has reached the skin below the collarbones, not the throat
  // Where the wing of the nose meets the cheek and the lip runs a thin dark line, and a soft groove parts the wing from the tip; both traced on the unrolled photograph.
  let wr = pow(pow(nx / 32.0, 2.6) + pow(max(240.0 - p.y, 0.0) / 26.5, 2.6), 0.3846); let seam = exp(-pow((wr - 0.955) / select(0.085, 0.030, wr > 0.955), 2.0)) * smoothstep(243.0, 224.0, p.y) * smoothstep(8.0, 14.0, nx) * (1.0 - lip); let groove = herSpot(p, vec2f(13.0, 246.5), vec2f(1.7, 5.5)) + 0.7 * herSpot(p, vec2f(18.0, 240.5), vec2f(2.6, 4.5)); let wing = herSpot(p, vec2f(22.0, 231.0), vec2f(8.0, 8.0));
  // Between nose and lip: a little shade in the groove, paler skin on its two ridges and along the rim of the red.
  let ph = saturate((213.0 - p.y) / 10.0); let phW = smoothstep(214.5, 210.5, p.y) * smoothstep(201.0, 203.0, p.y); let phG = phW * exp(-pow(nx / (2.0 + 1.0 * ph), 2.0)); let phR = phW * exp(-pow((nx - (4.0 + 2.4 * ph)) / 1.7, 2.0));
  let flush = 0.34 * herSpot(p, vec2f(56.0, 240.0), vec2f(17.0, 13.0)) - 0.12 * herSpot(p, vec2f(47.0, 291.0), vec2f(15.0, 7.0));
  o.melanin = exp(mix(-3.2 * wet + base.x + 1.12 * t.x + 0.6 * uneven + 0.56 * speck - 0.05 * net + 0.7 * hole + 2.6 * liner + 0.13 * under + 0.10 * lash + 0.24 * platform + 0.34 * fold - 0.12 * lilac - 0.10 * gold + 0.50 * rim - 0.35 * tear - fair + 0.24 * seam + 0.20 * groove + 0.06 * wing + 0.07 * chest - throat + 0.16 * phG - 0.20 * phR, lipM, lip)); o.kan = exp(mix(0.45 * wet + base.y + 0.46 * t.y + uneven + 0.46 * speck - 0.11 * net + 1.2 * hole + 0.22 * under + 0.12 * lash + 0.12 * platform + 0.30 * fold + 0.10 * lilac - 0.30 * gold - 0.30 * rim - 0.25 * tear + 1.6 * liner + flush + 0.26 * seam + 0.24 * groove + 0.16 * wing + 0.10 * chest - throat + 0.16 * phG - 0.16 * phR, lipK, lip)); o.oksijen = mix(min(base.z + 0.16 * saturate(1.6 * t.x + speck), 0.95), HER_LIP.z, lip); o.sakal = 0.0;
  // Shape of the surface: smooth, with some grain close up.
  let lx = p.x + 0.55 * gur(p / vec2f(2.6, 1.7), dA.tohum ^ 914u).x; let crease = (1.2 * gur(vec2f(lx / 1.35, p.y / 3.0), dA.tohum ^ 907u) + 0.45 * gur(vec2f(lx / 0.50, p.y / 0.62), dA.tohum ^ 908u)) * (0.55 + 0.9 * gur(p / 3.1, dA.tohum ^ 913u).x); // upright lines on the lips
  let gl = vec2f((abs(lx - 200.4) - 5.4) / 4.4, (p.y - 183.4 - 0.006 * (lx - 200.0) * (lx - 200.0)) / 2.3); let blob = exp(-dot(gl, gl)) * lip * lowL; 
  let pore = 0.040 * gur(p / 0.62, dA.tohum ^ 909u).yz + 0.026 * gur(p / 0.30, dA.tohum ^ 910u).yz; // the fine cells that break up her shine
  let e = mix(HER_SKIN.x, 0.05, lip) * broad + even * mix(HER_SKIN.y, 0.30, lip) * fine + lip * smoothstep(1.4, 0.4, fp) * (1.0 - 0.45 * blob) * (1.0 + 0.6 * (1.0 - lowL) + 0.5 * side * lowL) * (vec2f(crease.y * 0.24, crease.z * 0.15) + 0.11 * gur(p / 0.34, dA.tohum ^ 915u).yz) - vec2f(0.0, 0.20 * blob) /* turned a little up to the lamp */ + (1.0 - lip) * (1.0 - hole) * even * HER_SKIN.y * smoothstep(0.9, 0.25, fp) * pore; o.egim = olc(A, e) / max(vec2f(length(A.xy), length(A.yz)), vec2f(0.2));
  o.yukseklik = o0.yukseklik * HER_SKIN.x; o.oyuk = mix(1.0, o0.oyuk, mix(0.12, 0.05, lip) * (1.0 - wet)) * (1.0 - 0.62 * hole) * (1.0 - 0.95 * liner) * (1.0 - 0.30 * fold) * (1.0 - 0.12 * seam);
  // Shine: forehead, bridge and tip of the nose, tops of the cheeks, chin; lips are moist.
  let shine = max(max(max(0.75 * herSpot(p, vec2f(0.0, 332.0), vec2f(34.0, 22.0)), 1.45 * herSpot(p, vec2f(0.0, 331.0), vec2f(17.0, 15.0))), 1.55 * herSpot(p, vec2f(0.0, 275.0), vec2f(5.5, 20.0))), max(0.8 * herSpot(p, vec2f(62.0, 246.0), vec2f(20.0, 12.0)), max(0.55 * herSpot(p, vec2f(0.0, 170.6), vec2f(14.0, 6.0)), 2.2 * herSpot(p, vec2f(0.0, 244.0), vec2f(6.5, 5.5)))));
  // Skin is never polished: across her shine run fine short wrinkles, and only their crests catch the light. The thin skin from the inner corner of the eye outward has the same silky sheen.
  let nose = max(herSpot(p, vec2f(0.0, 275.0), vec2f(9.0, 24.0)), herSpot(p, vec2f(0.0, 244.0), vec2f(12.0, 9.0))); /* a little less smooth here: otherwise the straight edge of the lamp shows in it as a line down the nose */
  let matte = herSpot(p, vec2f(62.0, 252.0), vec2f(14.0, 13.0)); /* the outer cheekbone does not shine: the side lamp only found specks there */
  let silkAt = vec2f(nx - 31.0, p.y - 259.0); let silk = exp(-pow((silkAt.x * 0.55 + silkAt.y * 0.835) / 2.4, 2.0) - pow((silkAt.x * 0.835 - silkAt.y * 0.55) / 7.5, 2.0)); let bent = p + 0.7 * gur(p / 2.3, dA.tohum ^ 941u).yz; let crest = gur(vec2f(bent.x / 1.25, bent.y / 0.55), dA.tohum ^ 942u).x + 0.6 * gur(bent / vec2f(0.62, 0.34), dA.tohum ^ 943u).x;
  let glint = max(1.0 + (0.55 * min(shine, 1.4) + 0.9 * silk) * 1.9 * crest * (1.0 - 0.85 * matte), 0.12) * (1.0 + 1.1 * silk) * (1.0 + 0.25 * nose) * (1.0 - 0.38 * saturate(1.4 * t.x + speck)); /* freckles stay brown in the shine */
  // On the lips the light breaks into short bright curls between the upright lines.
  let wetL = mix(0.62 + 2.6 * bow, (0.20 + 0.45 * side * (1.0 - ends)) * (1.0 - 0.6 * right) + (3.3 + 1.1 * smoothstep(-3.0, 3.0, lx - 200.0)) * blob, lowL); // the wet light gathers in a band over the fullest part of the lower lip; the upper one is nearly matt
  let split = wetL * mix(1.0, 0.25 + 0.30 * blob + (1.9 - 0.5 * blob) * smoothstep(-0.05, 0.45, gur(vec2f(lx / 0.80, p.y / 0.70), dA.tohum ^ 922u).x + 0.6 * gur(p / 0.33, dA.tohum ^ 923u).x), smoothstep(1.2, 0.35, fp));
  let a = mix(HER_SKIN.z - 0.15 * shine + 0.24 * nose + 0.14 * matte, 0.125 + 0.13 * blob, lip); o.puruz = vec3f(a, a, 0.0); o.yag = mix(0.25 + HER_SKIN.w * shine, HER_LIP.w, lip); o.parlak = mix((0.95 + 0.5 * HER_SKIN.w * shine) * max(1.0 + (0.90 + 0.35 * min(shine, 1.0)) * net, 0.2) * glint * (1.0 + 0.25 * herSpot(p, vec2f(0.0, 171.2), vec2f(13.0, 6.0)) + 0.8 * herSpot(p, vec2f(43.0, 242.0), vec2f(19.0, 13.0))), split, lip) * (1.0 - 0.7 * liner) * (1.0 - 0.8 * hole) * (1.0 - 0.62 * matte); o.film = mix(0.10 + 0.25 * HER_SKIN.w * shine, 0.45, lip); o.islak = vec3f(1.0, 0.0, 1.0);
  if (w >= 1.0) { return o; }
  return Deri(mix(o0.egim, o.egim, w), mix(o0.yukseklik, o.yukseklik, w), mix(o0.oyuk, o.oyuk, w), mix(o0.puruz, o.puruz, w), mix(o0.yag, o.yag, w), exp(mix(log(max(o0.melanin, 1e-5)), log(o.melanin), w)), exp(mix(log(max(o0.kan, 1e-5)), log(o.kan), w)), mix(o0.oksijen, o.oksijen, w), mix(o0.sakal, 0.0, w), mix(o0.parlak, o.parlak, w), mix(o0.film, o.film, w), mix(o0.islak, o.islak, w), o0.sacil);
}
