// HER HAIR IN THE LAMPS' SHADOW MAPS. A few thousand strands stand in for all of them, each as a thin line; the soft lamps blur the rest.
struct Tel { ucgen: u32, agirlik: u32, yon: u32, aci: u32, boy: u32, egri: u32, pigment: u32, tur: u32, ilk: u32, alan: u32, sira: u32, kume: u32 }
@group(0) @binding(0) var<storage, read> teller: array<Tel>;
@group(0) @binding(1) var<storage, read> chosen: array<u32>;
@group(0) @binding(2) var<uniform> pose: mat4x4f;
@group(0) @binding(3) var<storage, read_write> points: array<vec4f>;
const STEPS = 17u;
@compute @workgroup_size(64) fn place(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= arrayLength(&chosen)) { return; } let row = chosen[g.x]; let h = longRead(teller[row], row); for (var j = 0u; j < STEPS; j++) { points[g.x * STEPS + j] = pose * vec4f(longPoint(h, f32(j) / f32(STEPS - 1u)), 1.0); }
}
