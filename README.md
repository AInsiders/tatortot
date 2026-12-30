# TatorTot · The Crunch Lab

TatorTot is a fictional research institute for sentient tater tots. The site includes ten interactive specimens, a physics chamber, and a generator that exports custom 768 × 768 PNG portraits.

[Visit the Crunch Lab](https://ainsiders.github.io/tatortot/)

## Development

Use Node.js 22 or later.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. For a production preview, run `npm run build` and then `npm run preview`. Vite writes the static site to `dist/`.

```sh
npx playwright install chromium
npm test
```

The browser suite exercises the 50-word schedule with a controlled clock, responsive layouts, pointer and touch physics, navigation, persisted preferences, PNG export, and automated accessibility checks. To run the same suite against a deployed site, set `TATORTOT_TEST_URL` to its base URL with a trailing slash.

## GitHub Pages

The workflow in [`.github/workflows/pages.yml`](.github/workflows/pages.yml) runs the browser suite, builds the site with the Pages-reported repository base path, and deploys the result. The repository's Pages source is GitHub Actions. Links are ordinary section anchors, so URLs such as [the generator](https://ainsiders.github.io/tatortot/#generator) work on refresh.

## Design and assets

Vite builds a plain HTML, CSS, and JavaScript site. Canvas draws the animated potato faces, physics chamber, particles, and generator portraits. Fonts and artwork are hosted with the site. Sound effects are synthesized in the browser and start disabled. Animation follows the system preference by default. The header settings control animation and transparency.

The [specimen body](public/tot-body.webp) uses original artwork from the built-in ImageGen tool. Its alpha was preserved when cropping and encoding it as WebP. The faces, accessories, marks, lighting diagrams, and animations were drawn for this site.

<details>
<summary>Specimen art generation prompt</summary>

Use case: product-mockup. Generate an original, photoreal cutout of ONE real American tater tot for a premium cinematic website character rig. A squat vertically upright short rounded cylinder of discrete fried shredded potato bits, flat gently rounded top and bottom, about 1.28 times taller than wide. Slight three-quarter view from just above so a distinct elliptical top face and a broad front-facing cylindrical side are visible. Position vertically straight in the center, fill most of the frame with generous clear margins, uncropped, no perspective tilt. Very detailed, irregular interleaved crunchy golden-brown potato shreds with tiny deep gaps and crisp edges, golden amber highlights, darker roasted sides, subtly purple rim lighting on upper right and warm theatrical light from upper left. Sharp crunchy material, natural proportions. Entire object isolated on genuine transparent alpha. No floor, shadow beneath, crumbs outside silhouette, other objects, plate, limbs, face, eyes, mouth, accessories, text, packaging, or watermark. Leave the whole surface textured, the face will be independently animated in the frontend.

</details>

Floating controls and solid content surfaces follow [Apple’s materials guidance](https://developer.apple.com/design/human-interface-guidelines/materials) and [its Liquid Glass adoption guidance](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass).
