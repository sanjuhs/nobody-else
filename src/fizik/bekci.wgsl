// EMNİYET bekçisi: etin ve çizim derisinin sonlu olmayan ya da yerinden kaçmış köşeleri (`kur.ts` saglik; 0,2 sn'de bir).
struct Durum { y: vec4f, bagU: vec4f, kalan: array<vec4f, 6> }
@group(0) @binding(0) var<storage, read> U: array<vec4f>;
@group(0) @binding(1) var<storage, read> Ut: array<vec4f>;
@group(0) @binding(2) var<storage, read> S: array<Durum>;
@group(0) @binding(3) var<storage, read_write> R: array<atomic<u32>, 4>; // [bozuk düğüm, en uzak düğüm (µm), baştan beri yerine konan, bozuk çizim köşesi]
@group(0) @binding(4) var<storage, read> P: array<f32>;
override UZAK = 0.08;
fn sonlu(a: vec3f) -> bool { return all((bitcast<vec3u>(a) & vec3u(0x7f800000u)) != vec3u(0x7f800000u)); }
@compute @workgroup_size(64) fn et(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= arrayLength(&U)) { return; } let e = U[i].xyz - S[i].bagU.xyz; let l = length(e); if (!sonlu(e) || l > UZAK) { atomicAdd(&R[0], 1u); } else { atomicMax(&R[1], u32(l * 1e6)); } let w = Ut[i].w; if (w > 0.0 && w < 1e6) { atomicAdd(&R[2], u32(w)); }
}
@compute @workgroup_size(256) fn deri(@builtin(global_invocation_id) id: vec3u) { let o = 3u * (id.x + 65536u * id.y); if (o + 2u >= arrayLength(&P)) { return; } let p = vec3f(P[o], P[o + 1u], P[o + 2u]); if (!sonlu(p) || dot(p, p) > 0.25) { atomicAdd(&R[3], 1u); } }
