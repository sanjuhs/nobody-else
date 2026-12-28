![The same woman at 8, 26, 58 and 90, side by side: auburn ponytail, two turquoise butterfly clips, green T-shirt. At 90 her hair is white.](docs/ages.jpg)

# Nobody else

A woman who does not exist, drawn live by your graphics card. Her face, her skin and all 56,000 long hairs are computed from code while the page opens. There are no image files, no 3D scans and no libraries. Pull her cheek, throw water at her, turn on the hair dryer and watch her ponytail swing, or drag one slider and see her at any age from 8 to 90.

**This is built on [Nobody](https://github.com/EddizEge/nobody) by [Ediz Ege Mercan](https://github.com/EddizEge).** Skin, light, eyes, water, soft tissue: everything that makes a face believable in a browser comes from that engine. We took it under its MIT license and used it to make someone else. If you like what you see, [meet the man first](https://lab.edizegemercan.com/play/nobody/).

![Her face from the left, in studio light.](docs/her.jpg)

## Run it

You need Node 20.19 or newer in the 20 line, or 22.12 and up.

```sh
npm ci
npm run dev      # http://127.0.0.1:5510
npm run build    # writes dist/index.html, one file of about 3.4 MB (2.5 MB gzipped)
```

You also need a browser with WebGPU and `Float16Array`: Chrome or Edge 135 or newer. We built and tested her in Chrome on an Apple M4 Pro. There she takes about 12 seconds to open the first time and runs at 30 frames per second at 1440 × 900. We have not tested Windows or phones.

Put the built file on any server that uses https, because browsers keep WebGPU closed on plain http addresses. Opening it from your disk works too.

## What is ours

Everything that makes her *her* is in one folder, [`src/person`](src/person), about 700 lines, in English:

| File | What it decides |
|---|---|
| [`person.ts`](src/person/person.ts) | Who she is, in numbers: pigments of skin and hair, freckles, eyes, shirt, the age she opens at |
| [`shape.ts`](src/person/shape.ts) | The strokes that turn the engine's head into hers: jaw, brow ridge, nose, lips, neck |
| [`paint.ts`](src/person/paint.ts) | Her complexion: an even skin painted over the measured one, then colour where blood comes close to the surface |
| [`brows.ts`](src/person/brows.ts) | Her brows, drawn with three curves |
| [`hair/groom.ts`](src/person/hair/groom.ts) | Long hair: 805 guide curves, and the rule by which 56,000 strands follow them |
| [`hair/long.wgsl`](src/person/hair/long.wgsl), [`strand.wgsl`](src/person/hair/strand.wgsl) | The strands on the graphics card: wave, frizz, colour, light |
| [`hair/sway.ts`](src/person/hair/sway.ts) | The motion: 147 loose curves hang like pendulums, follow her head and catch the dryer's wind |
| [`hair/shadow.ts`](src/person/hair/shadow.ts) | The shadow her hair throws on her face |
| [`jewelry.ts`](src/person/jewelry.ts) | Two butterfly clips and two hoop earrings |
| [`skull.ts`](src/person/skull.ts) | How the skull grows with age, so hair and clips stay on. Written by [`tools/fit-skull.mjs`](tools/fit-skull.mjs) |

Outside that folder we changed the engine only where it knew one man: no beard and no beard shadow, his moles, the shine and colour around his mouth, the opening of the eyes. Search the source for `HER` to find the places.

## Make your own person

That is what this repository is for. Start with `person.ts` and reload the page after each change:

1. **Colours.** `skin.melanin` and `skin.blood` move her skin from pale to deep. `hair.eumelanin` and `hair.pheomelanin` go from blonde to black and from ash to red. These are pigments, not screen colours, so they stay right in any light.
2. **Shape.** Each stroke in `shape.ts` is a place on the head, a reach and a depth in millimetres. After changing it, run `node tools/fit-skull.mjs` once.
3. **Hair.** `LINE` in `groom.ts` is the hairline, `TIE` is where the ponytail is held, `TAIL_LEFT` and `LOCKS` are the curves it hangs along.
4. **Same person every time.** `seed` decides where every hair and pore goes.

Please make people who do not exist. If you want to make someone who does, ask them first.

## Controls

| Input | What it does |
|---|---|
| Left button on her face | Take hold of it and pull, or use the tool in your hand |
| Left button beside her | Turn around her |
| Right or middle button | Turn around her. Close up, move over her face |
| Wheel, or `+` `-` | Closer, further away |
| Arrow keys | Turn around her. Close up, move over her face |
| `Home` or `0` | Back to the first view |
| `1` `2` `3`, or the icons on the right | Flashlight, water, hair dryer |
| Slider on the left | How cold or hot the room is |
| Slider at the bottom | Her age |

`?yas=40` opens the page at that age. `?lang=en`, `tr`, `es`, `zh` or `ja` sets the language. `?hafif=1` is a lighter version.

![Her eye from close up: green and amber fibres around the pupil, lashes, and the pores and fine creases of the skin.](docs/eye.jpg)

## How it works

**Skin colour is blood and melanin.** Every spot of skin holds an amount of melanin, blood and oxygen. A two-layer model over 31 wavelengths turns that into a colour. Freckles are simply more melanin, and a blush is more blood.

**A face you can pull.** Under the skin are 51,855 small tetrahedra, soft for fat and stiff for cartilage, solved 480 times per second. The same tissue moves when any of her 23 muscles pulls.

**Hair without triangles.** Nobody combs 56,000 hairs. A few hundred guide curves are laid from the hairline over the skull to the hair tie, and each strand follows a mix of three of them with its own small wave. Compute shaders draw the strands one by one and work out how much of a pixel each one covers.

**Hair that moves.** Only the 147 loose curves are simulated. Each point swings like a pendulum as long as the hair above it, which costs about half a millisecond per frame. The strands follow for free.

**Eyes, water, light.** The cornea bends every view ray before it meets the iris. A full glass is 34,800 particles. Three studio lamps cast soft shadows, and light that bounces from skin to skin is ray traced.

The original README explains the engine in much more depth: [EddizEge/nobody](https://github.com/EddizEge/nobody#how-it-works).

![Four pictures: laughing, soaked with water, lit by a flashlight, and cold in the snow with a red nose.](docs/tools.jpg)

## What was measured

"Drawn from code" does not mean everything is a formula. The engine carries tables of numbers that its author measured from portraits that Gemini generated of a man who does not exist: creases, spots, small grids of colour and relief, and the way lips and lids move. They make up about a third of the source by size. She still uses many of them, underneath her own shape, complexion, brows and hair. The original README lists [exactly what was measured](https://github.com/EddizEge/nobody#what-was-measured).

What we added has no measurements in it. Her face was shaped by eye and is not meant to be a likeness of anyone. Her ponytail, butterfly clips, hoops and green shirt follow a reference picture.

## What could be better

- Her hair moves but does not get wet or drip, and it does not collide with her shoulders.
- The physics is solved on the face at 58 and carried over to the other ages, as in the original.
- At 58 and 90 the bones of the original man still show through.

## Reading the source

`src/person` is in English. The engine was written in Turkish, so its comments and most names are Turkish. Start with [`src/sayfa/sahne_isci.ts`](src/sayfa/sahne_isci.ts), the worker that runs everything, and [`src/cizici/cizici.ts`](src/cizici/cizici.ts), which draws a frame.

| Folder | Word | What is in it |
|---|---|---|
| [`src/person`](src/person) | person | Everything that makes her someone else |
| [`src/sayfa`](src/sayfa) | page | Start-up, workers, input, camera, interface, quality levels |
| [`src/cizici`](src/cizici) | drawer | The renderer: lights, shadows, skin shading, anti-aliasing, lens and film look |
| [`src/yontu`](src/yontu) | sculpture | The first head, a signed distance field shaped like clay |
| [`src/kafes`](src/kafes) | cage | The control mesh and its subdivision |
| [`src/doku`](src/doku) | texture | Pores, creases, spots, veins, colour and shine |
| [`src/hucre`](src/hucre) | cell | The finest skin relief, close up |
| [`src/fizik`](src/fizik) | physics | Soft tissue, muscles, jaw, contact, blood |
| [`src/kil`](src/kil) | hair | Scalp, beard, brows, lashes, fuzz |
| [`src/goz`](src/goz) | eye | Eyeballs, lids, tears, gaze |
| [`src/agiz`](src/agiz) | mouth | Teeth, gums, tongue, lips |
| [`src/giysi`](src/giysi) | garment | The T-shirt: pattern, cloth, knit |
| [`src/su`](src/su) | water | The glass, the splash, drops on the skin |
| [`src/alet`](src/alet) | tool | Flashlight, dryer, sweat, snow, breath |
| [`src/yas`](src/yas) | age | Blending the four ages |
| [`src/huy`](src/huy) | temper | What she does when nothing happens, and how she reacts |
| [`src/ses`](src/ses) | sound | Sound synthesis |
| [`src/ortak`](src/ortak), [`src/sozlesme`](src/sozlesme) | shared, contract | WebGPU plumbing, shared types |

A few words you will meet often: `kare` frame, `ciz` draw, `kur` build, `adim` step, `isik` light, `golge` shadow, `deri` skin, `yuz` face, `kas` muscle, `kapak` eyelid, `dudak` lip, `cene` jaw, `olcu` measure, `tablo` table, `isci` worker, `usul` gently, `hafif` light (not heavy).

## How it was made

Nobody, the engine, was directed by Ediz Ege Mercan and written by Claude Opus 5.6 in Claude Code on 23 to 27 December 2026. Nobody else was directed by [sanjuhs](https://github.com/sanjuhs) and written by Claude Opus 5.6 in Claude Code on 28 December 2026. `npm run count` counts the lines of code.

## Credits

**Ediz Ege Mercan**, for Nobody. The list below comes from the engine's own README.

There are no libraries in the page, but the code stands on published work.

Code taken from, or closely following, published code. Their notices are in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md):

- **Eric Heitz, Jonathan Dupuy, Stephen Hill and David Neubelt**, *Real-Time Polygonal-Light Shading with Linearly Transformed Cosines* (SIGGRAPH 2016): the highlights of the studio lamps.
- **Mark Jarzynski and Marc Olano**, `pcg3d`, from *Hash Functions for GPU Rendering* (JCGT 2020).
- **Inigo Quilez**, noise with analytic derivatives and smooth minimum.

Small published functions and data:

- **Scott Prahl and Steven Jacques** (OMLC), the absorption of blood and melanin, from data by **W. B. Gratzer** and **N. Kollias**. **CIE**, the standard observer and daylight.
- **Tommy Ettinger**, `mulberry32` random numbers. **Melissa O'Neill**, the PCG hash. **Chris Wellons**, integer hashes.
- **Tom Duff and others**, *Building an Orthonormal Basis, Revisited* (JCGT 2017). **Christer Ericson**, the closest point on a triangle.
- **Paul Kellet**, the pink noise filter. **Andrew Simper**, the state variable filter.

Techniques:

- **Anka He Chen and others**, vertex block descent. **Huamin Wang**, Chebyshev acceleration. **Breannan Smith and others**, stable neo-Hookean flesh. **Paul Ekman and Wallace Friesen**, the Facial Action Coding System.
- **Paul Kubelka and Franz Munk**, the colour of layered materials. **Matt Jen-Yuan Chiang and others**, and **Eugene d'Eon and others**, light in hair, with a look at `pbrt`. **Alejandro Conty Estevez and Christopher Kulla**, the sheen of cloth.
- **Miles Macklin and Matthias Müller**, position based fluids. **Nadir Akinci and others**, surface tension. **Jihun Yu and Greg Turk**, stretched particles. **Nghia Truong and Cem Yuksel**, the narrow-range filter. **Morgan McGuire and others**, motion blur.
- **Edwin Catmull and Jim Clark**, subdivision surfaces. **Alex Vlachos and others**, curved triangles. **Thibault Tricard and others**, phasor noise. **G. A. V. Leaf and A. Glaskin**, the shape of a knitted loop.
- **Christian Sigg and Markus Hadwiger**, fast cubic filtering. **Jorge Jimenez**, the bloom and the sharp history filter. **Marco Salvi** and **Brian Karis**, temporal anti-aliasing. **Tomas Möller and Ben Trumbore**, rays against triangles.
- **Andrew Watson and John Yellott**, the size of the pupil. **Marcel Minnaert** and **Kees van den Doel**, the sound of bubbles.

## License

[MIT](LICENSE). The engine is copyright Ediz Ege Mercan, the changes are copyright sanjuhs. Keep both lines, and [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md), when you build on this.
