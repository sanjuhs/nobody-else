// odak.wgsl ve onplan.wgsl'nin ortak başı. Karışıklık dairesi (piksel; < 0 odaktan yakın) `ham`ın alfasında: deride TAA'nın, kıl / su düşen pikselde kiltaa'nın yazdığı.
@bag var ham: texture_2d<f32>; @bag var yaz: texture_storage_2d<rgba16float, write>;
/** Ön katmana giren pay: dairesi 3 pikselden geniş, odaktan yakın. */
fn onde(s: f32) -> f32 { return select(0.0, smoothstep(2.5, 4.5, -s), ONDE); }
