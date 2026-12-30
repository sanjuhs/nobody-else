![Her from the front, smiling half turned, and from the side: auburn hair combed up into a ponytail, green eyes, freckles, two turquoise butterfly clips, gold hoops, green shirt.](docs/her.jpg)

# Nobody else

A woman who does not exist, drawn live by your graphics card. There are no image files and no libraries in the page (the webcam's face and hand finders are the one exception, and they only load when you ask for them): her face is a table of small numbers, and her skin, her eyes and all 65,000 long hairs are computed while it opens. Pull her cheek, make her laugh, throw water at her, turn on the hair dryer and watch her ponytail swing, or switch on your webcam and move her face with yours.

**This is built on [Nobody](https://github.com/EddizEge/nobody) by [Ediz Ege Mercan](https://github.com/EddizEge).** Skin, light, eyes, water, soft tissue: everything that makes a face believable in a browser comes from that engine. We took it under its MIT license and used it to make someone else. If you like what you see, [meet the man first](https://lab.edizegemercan.com/play/nobody/).

![Twelve expressions: rest, smile, laugh, grin, surprise, frown, sad, pucker, squint, lips pressed, brows up, curious.](docs/expressions.jpg)

## Run it

You need Node 20.19 or newer in the 20 line, or 22.12 and up.

```sh
npm ci
npm run dev      # http://127.0.0.1:5510
npm run build    # writes dist/index.html, one file of about 4 MB (2.9 MB gzipped), and dist/camera.js and dist/hands.js for the webcam
```

You also need a browser with WebGPU and `Float16Array`: Chrome or Edge 135 or newer. We built and tested her in Chrome on an Apple M4 Pro. There her face appears after about 3 seconds, everything is ready after about 10, and she runs at 30 frames per second at 1440 × 900. We have not tested Windows or phones.

Put the built file on any server that uses https, because browsers keep WebGPU closed on plain http addresses. Opening it from your disk works too.

## Move her face and hands with yours

![Twice from the front, smiling: one hand raised, then both, palms to you, in long green sleeves.](docs/hands.jpg)

Press the camera button next to the sound button, look at her, and relax your face for a second. From then on she follows you like a mirror: head, eyes, blinks and winks, brows, and above all your mouth while you talk. Hold up a hand and she holds up hers, finger by finger, while the camera takes a step back. Click the small picture of yourself to teach her your relaxed face again, and press the button once more to stop.

- **Your picture stays on your computer.** The finders, Google's [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) and [Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker), run in two workers in your own browser. Nothing is uploaded, nothing is recorded, and no camera is opened before you press the button.
- **Her mouth** follows 77 points on your lips and around them. A mouth has many muscles that pull the same skin, and asked one by one they fight each other; so the camera moves only ten things, such as the jaw, a smile on each side, or wide against round, and what cannot happen together is one thing with two ends ([`moves.ts`](src/webcam/moves.ts)). We set her face to 427 mixtures of the ten, read the same points on her each time, and stored the rule between the two (`liptable.ts`). The finder takes the middle of her full lower lip for its edge, five millimetres too low, so she used to open her mouth too little; we read the true edge from the pictures and corrected the rule. [`src/webcam/lips.ts`](src/webcam/lips.ts) runs that rule backwards about thirty times a second: which of the ten put her lips where yours are? A wide mouth and a small one are measured each in its own size. How far the jaw is open the finder cannot say, because it knows nothing of teeth; [`rows.ts`](src/webcam/rows.ts) looks between your lips and measures the gap between the two rows, so EE through closed teeth and EH through open ones are no longer the same. When the rows are hidden, your chin has to do. When a hand hides your mouth she keeps the last shape and lets it fade.
- **Her brows, lids and eyes** follow the points and the finder's named movements together, each side for itself, so she can wink, narrow one eye, or raise one brow and lower the other ([`solve.ts`](src/webcam/solve.ts)). Her eyes hold on to what they look at while her head turns. Everything ends in her own muscles, so her skin, her breathing and the weight of her cheeks go on as usual.
- **Her hands** take the joints of yours. Your face is the ruler that tells how far away they are ([`handsolve.ts`](src/webcam/handsolve.ts)). Fingers bend like hinges, the elbow hangs from her shoulder, and a hand never goes through her chest. While no hand is in the picture she looks for one only six times a second, which leaves the processor to your face.
- It needs `camera.js` (9 MB) and, for the hands, `hands.js` (11 MB) next to `index.html`. Without them everything else still works.

## What is ours

Everything that makes her *her* is in one folder, [`src/person`](src/person), in English:

| File | What it decides |
|---|---|
| [`person.ts`](src/person/person.ts) | Who she is, in numbers: pigments of skin and hair, freckles, eyes, shirt, the age she opens at |
| [`face.ts`](src/person/face.ts), [`shape.ts`](src/person/shape.ts) | Her head: how far each corner of the cage moves to become her, and how much of the original man stays (almost nothing) |
| [`movement.ts`](src/person/movement.ts), [`expressions.ts`](src/person/expressions.ts) | How her face moves: for each muscle, where the skin goes, from Google's GNM |
| [`smile.ts`](src/person/smile.ts) | Her closed smile, open smile and laugh, each fitted to a picture of her |
| [`mouth.ts`](src/person/mouth.ts), [`teeth.ts`](src/person/teeth.ts), [`cheeks.ts`](src/person/cheeks.ts) | The bow and the cleft of the upper lip, a young even row of teeth, the fullness of the cheeks |
| [`neck.ts`](src/person/neck.ts), [`shirt.ts`](src/person/shirt.ts) | A smooth neck, the upper body, and how the shirt falls over it |
| [`puppet.ts`](src/person/puppet.ts) | The layer through which someone else, such as the webcam, may lead her face |
| [`hands/shape.ts`](src/person/hands/shape.ts), [`arm.ts`](src/person/hands/arm.ts), [`hands.wgsl`](src/person/hands/hands.wgsl) | Her hands and sleeves: one formula for the shape, turned into triangles when the webcam starts; how the arm follows; skin, nails and cloth |
| [`complexion.ts`](src/person/complexion.ts), [`paint.ts`](src/person/paint.ts), [`skin.wgsl`](src/person/skin.wgsl) | Skin tone, freckles, lips, the shine of the skin |
| [`brows.ts`](src/person/brows.ts), [`lash.wgsl`](src/person/lash.wgsl) | How many brow hairs grow at each place, and how her lashes bend |
| [`hair/groom.ts`](src/person/hair/groom.ts) | Long hair: about 1,150 guide curves, and the rule by which 65,000 strands follow them |
| [`hair/flow.ts`](src/person/hair/flow.ts), [`fuzz.ts`](src/person/hair/fuzz.ts) | Which way the hair is combed, and the short soft hair at its edges |
| [`hair/long.wgsl`](src/person/hair/long.wgsl), [`strand.wgsl`](src/person/hair/strand.wgsl) | The strands on the graphics card: wave, frizz, colour, light |
| [`hair/sway.ts`](src/person/hair/sway.ts), [`shadow.ts`](src/person/hair/shadow.ts) | The motion of the ponytail, and the shadow her hair throws |
| [`jewelry.ts`](src/person/jewelry.ts) | Two butterfly clips and two hoop earrings |

Outside that folder we changed the engine only where it knew one man: no beard and no beard shadow, his moles, the shine and colour around his mouth, the opening of the eyes. Search the source for `HER` to find the places.

## Make your own person

That is what this repository is for. Start with `person.ts` and reload the page after each change:

1. **Colours.** `skin.melanin` and `skin.blood` move her skin from pale to deep. `hair.eumelanin` and `hair.pheomelanin` go from blonde to black and from ash to red. These are pigments, not screen colours, so they stay right in any light.
2. **Shape.** `face.ts` was written by a fitting program (see below). For small changes by hand, `shape.ts` is the place. After changing the shape, run `node tools/fit-skull.mjs` once.
3. **Hair.** `LINE` in `groom.ts` is the hairline, `TIE` is where the ponytail is held, `TAIL` and `INNER` are curves it hangs along.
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

She is in her twenties, and that is the age we worked on. `?ages=1` brings back the engine's age slider; at other ages she is much less finished. `?lang=en`, `tr`, `es`, `zh` or `ja` sets the language. `?hafif=1` is a lighter version.

![Her eye from close up: green and amber fibres around the pupil, lashes, and the pores and fine creases of the skin.](docs/eye.jpg)

## How it works

**Skin colour is blood and melanin.** Every spot of skin holds an amount of melanin, blood and oxygen. A two-layer model over 31 wavelengths turns that into a colour. Freckles are simply more melanin, and a blush is more blood.

**A face you can pull.** Under the skin are 51,855 small tetrahedra, soft for fat and stiff for cartilage, solved 480 times per second. The same tissue moves when any of her 23 muscles pulls. Where the skin goes when she smiles or frowns comes from GNM, Google's model of the human head, which learned it from real faces; the soft tissue adds weight, contact and swing.

**Hair without triangles.** Nobody combs 65,000 hairs. About a thousand guide curves are laid from the hairline over the skull to the hair tie, and each strand follows a mix of three of them with its own small wave. Compute shaders draw the strands one by one and work out how much of a pixel each one covers.

**Hair that moves.** Only the 199 loose curves are simulated. Each point swings like a pendulum as long as the hair above it. Neighbours rub against each other, the tips lie on her shoulder and stay there when she nods, and nothing goes through her neck or chest. The strands follow for free.

**Eyes, water, light.** The cornea bends every view ray before it meets the iris. A full glass is 34,800 particles. Three studio lamps cast soft shadows, and light that bounces from skin to skin is ray traced.

The original README explains the engine in much more depth: [EddizEge/nobody](https://github.com/EddizEge/nobody#how-it-works).

![Four pictures: lit by the flashlight in a dark room, water poured over her head, hair dryer, and cold in the snow with wet shoulders.](docs/tools.jpg)

## What was measured

"Drawn from code" does not mean everything is a formula. The engine carries tables of numbers that its author measured from portraits that Gemini generated of a man who does not exist: creases, spots, small grids of colour and relief, and the way lips and lids move. They make up about a third of the source by size. She still uses many of them, underneath her own shape, complexion, brows and hair. The original README lists [exactly what was measured](https://github.com/EddizEge/nobody#what-was-measured).

## How her face was measured

She is an invented woman. The starting point was a sheet of AI-generated pictures of her: front, both three-quarter views, both sides, from below. None of them is in this repository. We used them the way a sculptor uses reference photos, only with a program:

1. **Line up.** For each picture, find the camera that took it, so that a point on the 3D head lands on the right pixel.
2. **Start from a real head.** Her structure comes from [GNM Head](https://github.com/google/GNM), Google's model of how human heads differ. A solver looks for the one head in it whose landmarks and outlines lie on those in all pictures at once: how wide the jaw is, how high the bridge of the nose, how deep the cheeks. Lids, lips and nostrils are then set to their place in the front picture, and the chin and the corners of the mouth are sculpted by hand.
3. **Carry it over.** The result is stored as small movements of the engine's own cage (`face.ts`), so touch, muscles and water keep working.
4. **Colour.** Skin tone, freckles, lip line, brow density and the direction of the combed hair are read off the same pictures and stored as tables.
5. **Light and smiles.** The three studio lamps were solved from the light on her skin in the front picture. Each smile was fitted the same way as the head: a program changed the pulls of her muscles until the points that a face finder reads in the render moved as they do in the picture, to about a millimetre at the lips.
6. **Compare.** Render her with the same cameras, lay her outline over the picture, measure the gap, correct, repeat.

At rest and from the front, the landmarks of her face lie on average less than one millimetre from those in the picture; in the other views it is 1.2 to 1.6.

## What could be better

- Her hair moves but does not get wet or drip, and her hands pass through it.
- Her tongue does not follow yours.
- In front of her chest her hands hang up to six centimetres lower than yours, so that her elbow stays out of the picture.
- Her fingers do not press into each other or into her skin when they touch.
- The physics is solved on the face at 58 and carried over to the other ages, as in the original.
- Outside her twenties she is unfinished: that is why the age slider is hidden.
- Her ponytail falls in finer, straighter strands than the thick waves in the pictures.
- The hairs along her forehead are more even than real ones.

## Reading the source

`src/person` and `src/webcam` are in English. The engine was written in Turkish, so its comments and most names are Turkish. Start with [`src/sayfa/sahne_isci.ts`](src/sayfa/sahne_isci.ts), the worker that runs everything, and [`src/cizici/cizici.ts`](src/cizici/cizici.ts), which draws a frame.

| Folder | Word | What is in it |
|---|---|---|
| [`src/person`](src/person) | person | Everything that makes her someone else |
| [`src/webcam`](src/webcam) | webcam | The camera button, the face and hand finders, and your face and hands turned into hers |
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

Nobody, the engine, was directed by Ediz Ege Mercan and written by Claude Opus 5.6 in Claude Code on 23 to 27 December 2026. Nobody else was directed by [sanjuhs](https://github.com/sanjuhs) and written by Claude Opus 5.6 in Claude Code from 28 to 30 December 2026. `npm run count` counts the lines of code.

## Credits

**Ediz Ege Mercan**, for Nobody.

**Google**, for [GNM Head](https://github.com/google/GNM) (Stylianos Ploumpis and others, *GNM Head: A Generative aNthropometric Model of the human head*, [arXiv 2607.23687](https://arxiv.org/abs/2607.23687), 2026): the structure of her face, and the muscle shapes it moves with.

**USC Institute for Creative Technologies**, for [ICT-FaceKit](https://github.com/ICT-VGL/ICT-FaceKit) (Ruilong Li and others, *Learning Formation of Physically-Based Face Attributes*, CVPR 2020): her first version was fitted from it, and fine shapes around her lids, lips and ears still go back to it.

**Google**, for [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) and [Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker): they find your face and hands when you use the webcam (`camera.js`, `hands.js`), and the first one found the landmarks while she was measured.

Used while measuring, not part of the page: **DAViD** (Microsoft) for surface directions.

The list below comes from the engine's own README.

Apart from the webcam's finders there are no libraries in the page, but the code stands on published work.

Code taken from, or closely following, published code. Their notices are in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md), next to those of GNM and ICT-FaceKit:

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
