/**
 * Kaynak sözlüklerini hızlı tutar. V8, `k[ad] = …` ve `Object.assign` ile 12'den çok yeni ad eklenen nesneyi sözlük hâline düşürür; öyle bir nesnenin `{ ...k }` kopyası 0,1–1,5 yerine ~12 µs sürer.
 * Karede onlarca kopya var: aletlerin dokunulmamış kuklaları bile karenin işlemci payına ~0,5 ms ekliyordu. Bir nesne kalıp (`prototype`) olup ondan okununca V8 onu yeniden hızlı hâle getirir. Yalnız hız: içerik ve kimlik aynı kalır, öbür tarayıcılarda etkisizdir.
 */
export function hizla(o: object): void { const F = function () {} as unknown as { new (): Record<string, unknown>; prototype: object }; F.prototype = o; void new F().yok; }
