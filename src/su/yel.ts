/** `islakYaz`ın gördüğü hava (m/sn): kutunun hücresinde. Fönsüz metinde 0. */
export const islakYelKod = (hava: string | null | undefined): string => hava ? `${hava}\nfn islakYel(c: vec3u) -> f32 { if (havaU.acik <= 0.0) { return 0.0; } return length(textureLoad(havaH, vec3i(c), 0).xyz); }\n` : 'fn islakYel(c: vec3u) -> f32 { return 0.0; }\n';
