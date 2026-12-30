# Third-party notices

Nobody else is built on Nobody by Ediz Ege Mercan (https://github.com/EddizEge/nobody, MIT, see LICENSE). It has no runtime dependencies apart from the webcam's face finder, listed below, which is only loaded when someone presses the camera button. The shape and the movements of her face were derived from GNM and, before that, from ICT-FaceKit, and a few small functions in the source are taken from, or closely follow,
published code whose licence asks for its notice to be kept. They are listed here with those notices.

## GNM Head, by Google

`src/person/face.ts` holds a head that was solved inside the identity shapes of GNM Head and then changed: resized, moved onto the cage of this engine, and sculpted.
`src/person/expressions.ts` holds its named muscle shapes, carried over to the same cage and rescaled. No file of GNM is included.
Source: https://github.com/google/GNM
Licence: Apache License, Version 2.0. The full text is in [`licenses/Apache-2.0.txt`](licenses/Apache-2.0.txt).

## MediaPipe Tasks Vision and the Face and Hand Landmarker models, by Google

`src/webcam/mediapipe/` holds five unmodified files: `vision_bundle.mjs`, `vision_wasm_internal.js` and `vision_wasm_internal.wasm` from the package `@mediapipe/tasks-vision`, and the models `face_landmarker.task` and `hand_landmarker.task`.
(`vision_bundle.d.mts` was written here.) The build packs them into `dist/camera.js` and `dist/hands.js`, which turn the webcam picture into movements of her face and hands, on the visitor's own computer.
Copyright 2023 The MediaPipe Authors. Source: https://github.com/google-ai-edge/mediapipe
Licence: Apache License, Version 2.0. The full text is in [`licenses/Apache-2.0.txt`](licenses/Apache-2.0.txt).

## ICT-FaceKit, by the USC Institute for Creative Technologies

The first version of `src/person/face.ts` was fitted from the mean face and identity shapes of ICT-FaceKit. That head was then moved onto the one from GNM, so fine shapes
around the lids, lips and ears still go back to it. No file of ICT-FaceKit is included.
Source: https://github.com/ICT-VGL/ICT-FaceKit

    MIT License

    Copyright (c) 2020 USC Institute for Creative Technologies

    Permission is hereby granted, free of charge, to any person obtaining a copy
    of this software and associated documentation files (the "Software"), to deal
    in the Software without restriction, including without limitation the rights
    to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
    copies of the Software, and to permit persons to whom the Software is
    furnished to do so, subject to the following conditions:

    The above copyright notice and this permission notice shall be included in all
    copies or substantial portions of the Software.

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
    FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
    AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
    LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
    OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
    SOFTWARE.

## Linearly transformed cosines, by Eric Heitz, Jonathan Dupuy, Stephen Hill and David Neubelt

`kenarK` and `kenarN` in `src/cizici/temel.wgsl` follow `IntegrateEdgeVec` of the reference shader. The fitting program in `src/cizici/ltc.ts`
follows the steps of `fitLTC.cpp`, rewritten in TypeScript. The table in `src/cizici/ltc_tablo.ts` is the output of that program, not the published table.
Source: https://github.com/selfshadow/ltc_code

    Copyright (c) 2017, Eric Heitz, Jonathan Dupuy, Stephen Hill and David Neubelt.
    All rights reserved.

    Redistribution and use in source and binary forms, with or without
    modification, are permitted provided that the following conditions are met:

    * If you use (or adapt) the source code in your own work, please include a
      reference to the paper:

      Real-Time Polygonal-Light Shading with Linearly Transformed Cosines.
      Eric Heitz, Jonathan Dupuy, Stephen Hill and David Neubelt.
      ACM Transactions on Graphics (Proceedings of ACM SIGGRAPH 2016) 35(4), 2016.
      Project page: https://eheitzresearch.wordpress.com/415-2/

    * Redistributions of source code must retain the above copyright notice, this
      list of conditions and the following disclaimer.

    * Redistributions in binary form must reproduce the above copyright notice,
      this list of conditions and the following disclaimer in the documentation
      and/or other materials provided with the distribution.

    THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
    AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
    IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
    DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
    FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
    DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
    SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
    CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
    OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
    OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

## pcg3d, by Mark Jarzynski and Marc Olano

The integer hash with the factor `1664525u` in `src/doku/ortak.wgsl`, and its variants in `src/hucre/kubbe.wgsl`,
`src/goz/goz.wgsl` and `src/fizik/cikis.wgsl`.
From "Hash Functions for GPU Rendering" (JCGT 2020). Source: https://github.com/markjarzynski/PCG3D

    Copyright 2020 Mark Jarzynski & Marc Olano

MIT License, text below.

## Noise with analytic derivatives, by Inigo Quilez

The value noise gradient in `src/agiz/agiz.wgsl`, the gradient noise in `src/doku/ortak.wgsl` and `src/doku/gurkisa.wgsl`, the shorter forms in
`src/cizici/deri_yer.wgsl`, `src/giysi/giysi.wgsl` and `src/hucre/kubbe.wgsl`, the polynomial smooth minimum in `src/goz/goz.wgsl`, `src/goz/olcu.ts`,
`src/doku/yuz90.wgsl` and `src/yontu/sdf.ts`, and the ellipsoid bound in `src/yontu/sdf.ts`.
Source: https://iquilezles.org/articles/morenoise/, https://iquilezles.org/articles/gradientnoise/ and https://iquilezles.org/articles/smin/.
The code snippets of his articles are published under the MIT License.

    Copyright (c) Inigo Quilez

MIT License, text below.

## MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
