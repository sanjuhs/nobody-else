// GÖRÜNEN ÜÇGEN: yalnız derinlik ve numara. Üçgenler 3–6 piksel: doğrudan boyansa her piksel 2–3 kez hesaplanırdı (dörtlü taşması + arkada kalanlar); renk cizim.wgsl'de piksel başına tam bir kez.
struct No { @builtin(position) y: vec4f, @location(0) @interpolate(flat, either) no: u32 }
/** KAPAK YAMASI (yama.wgsl): yakında sık örgünün örttüğü kaba üçgenler çizilmez (kadraj dışında tek noktaya iner). */
struct YamaAy { s: vec4u, e: vec4f }
@bag var<uniform> yamaA: YamaAy;
@bag var<storage, read> yamaS: array<u32>;
@vertex fn noVs(@builtin(vertex_index) i: u32) -> No { let t = i / 3u; if (yamaA.e.y > 0.5 && t < yamaA.s.w && ((yamaS[t >> 5u] >> (t & 31u)) & 1u) == 1u) { return No(vec4f(2.0, 2.0, 0.5, 1.0), 0u); }
  /* Kapağın katı açılırken arkası dönük üçgen araya kızıl kıymık olarak giriyordu: kenardan 3,5 mm'den ötede çizilmez, altındaki kapak derisi görünür. */ if (yamaA.e.y > 0.5 && (kose[ucgen[i]]._c > 3.5 || kose[ucgen[i]]._b < -15.0)) { let o = 3u * t; let A = kose[ucgen[o]]; let B = kose[ucgen[o + 1u]]; let C = kose[ucgen[o + 2u]]; if ((min(A._c, min(B._c, C._c)) > 3.5 || max(A._b, max(B._b, C._b)) < -15.0) && dot(cross(B.p - A.p, C.p - A.p), S.goz - A.p) < 0.0 && dot(A.n + B.n + C.n, S.goz - A.p) < 0.0) { return No(vec4f(2.0, 2.0, 0.5, 1.0), 0u); } } return No(S.vp * vec4f(kose[ucgen[i]].p, 1.0), i / 3u + 1u); }
@fragment fn noFs(v: No) -> @location(0) u32 { return v.no; }
struct Kose { p: vec3f, _a: f32, n: vec3f, _b: f32, tu: vec3f, _c: f32, tv: vec3f, _d: f32 }
@bag var<storage, read> kose: array<Kose>;
@bag var<storage, read> ucgen: array<u32>;
/** Göz küresinin örttüğü deri boyanmaz (göz eki üstüne çizecek): 0,4 mm içe çekik küre, derinlik yazmadan yalnız numarayı siler. */
@vertex fn gozVs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { let k = kose[ucgen[i]]; return S.vp * vec4f(k.p - 4e-4 * k.n, 1.0); }
@fragment fn gozFs() -> @location(0) u32 { return 0u; }
