# TatorTot · The Crunch Lab

TatorTot is a fictional research institute for sentient tater tots. The site includes ten interactive specimens and a Tot Factory that exports custom 1536 × 1536 JPEG portraits.

[Visit the Crunch Lab](https://tatortot-crunch-lab.jackfrost01.chatgpt.site/)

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

The browser suite exercises the 50-word schedule with a controlled clock, portrait and landscape layouts, navigation, persisted preferences, JPEG export, and automated accessibility checks across all eight pages. To test the production build locally, set `PAGES_BASE_PATH=/tatortot` before building and set `TATORTOT_PREVIEW=1` when running `npm test`. To test a deployed site, set `TATORTOT_TEST_URL` to its base URL with a trailing slash.

## Tot Factory

Open the editor at `/factory/`. Choose eyes, eyebrows, and a mouth separately under **Face**. Each section contains its own style previews, color, size, and placement controls. **Gear** holds accessories and their color and size. **Finish** holds shape, seasoning and crispiness, and **Print** holds framing and paper format. The thumbnail library includes 13,312 accessory variants, 25,600 facial-feature presets, and 1,024 crispiness levels. The centered JPEG uses the same violet studio backdrop as the preview and is available in a square format or 4 × 6 in either orientation. Changes survive a refresh in the same tab.

## The Tot Files

The site has three directly addressable reading pages with sources in each article. [How to make tots](https://ainsiders.github.io/tatortot/recipe/), [a short history](https://ainsiders.github.io/tatortot/history/), and [crunch science](https://ainsiders.github.io/tatortot/science/).

## GitHub Pages

The workflow in [`.github/workflows/pages.yml`](.github/workflows/pages.yml) builds the site with the Pages-reported repository base path, runs the browser suite on the resulting production build, and deploys those same files. The repository's Pages source is GitHub Actions. The project uses separate static pages, including `/factory/`, `/tots/`, `/files/` and `/about/`.

## Design and assets

Vite builds a plain HTML, CSS, and JavaScript site. Canvas draws the animated tot faces, particles, and portraits. Phones load smaller preview artwork and fetch the detailed image when exporting. Sound effects are synthesized in the browser and start disabled. Animation follows the system preference by default. The header settings control animation and transparency.

The self-hosted fonts use the SIL Open Font License. [Inter](public/licenses/inter.txt), [Space Grotesk](public/licenses/space-grotesk.txt), [IBM Plex Mono](public/licenses/ibm-plex-mono.txt).

### Spudnik's 3D scene

The homepage loads a Blender-built Spudnik after the title reveal on supported devices. A small WebGL canvas turns the character toward the pointer, tracks its gaze, blinks, and swings the antenna. Visitors using reduced motion or a limited connection can use the lightweight portrait. Offscreen animation pauses.

- [Editable Blender scene](art/spudnik.blend) includes the original crust mesh, lighting and a six-second hover and blink loop.
- [Animated FBX for Spline](art/spudnik-spline.fbx) includes the model and baked transforms. Import it with **Open / Import** in Spline. [Spline import guide](https://docs.spline.design/importing-content/how-to-import-content)
- [Blender build script](scripts/build-spudnik.py) regenerates the model using the original site texture. The browser loads the Meshopt and WebP optimized [GLB](public/spudnik.glb). The playable site does not need a Spline account.

```sh
blender --background --python scripts/build-spudnik.py -- --glb spudnik-source.glb --blend art/spudnik.blend --fbx art/spudnik-spline.fbx
npx @gltf-transform/cli webp spudnik-source.glb spudnik-textured.glb --quality 85
npx @gltf-transform/cli meshopt spudnik-textured.glb public/spudnik.glb --level medium
```

The [specimen body](public/tot-body.webp) and [phone-size version](public/tot-body-mobile.webp) use original artwork from the built-in ImageGen tool. Its alpha was preserved when cropping and encoding it as WebP. The faces, accessories, marks, lighting diagrams, and animations were drawn for this site.

<details>
<summary>Specimen art generation prompt</summary>

Use case: product-mockup. Generate an original, photoreal cutout of ONE real American tater tot for a premium cinematic website character rig. A squat vertically upright short rounded cylinder of discrete fried shredded potato bits, flat gently rounded top and bottom, about 1.28 times taller than wide. Slight three-quarter view from just above so a distinct elliptical top face and a broad front-facing cylindrical side are visible. Position vertically straight in the center, fill most of the frame with generous clear margins, uncropped, no perspective tilt. Very detailed, irregular interleaved crunchy golden-brown potato shreds with tiny deep gaps and crisp edges, golden amber highlights, darker roasted sides, subtly purple rim lighting on upper right and warm theatrical light from upper left. Sharp crunchy material, natural proportions. Entire object isolated on genuine transparent alpha. No floor, shadow beneath, crumbs outside silhouette, other objects, plate, limbs, face, eyes, mouth, accessories, text, packaging, or watermark. Leave the whole surface textured, the face will be independently animated in the frontend.

</details>

The [recipe artwork](public/tots-recipe.webp) and its [phone-size version](public/tots-recipe-mobile.webp) use built-in ImageGen artwork.

<details>
<summary>Recipe artwork generation prompt</summary>

Use case: photorealistic-natural. Asset: editorial food photograph for a practical homemade baked tater tot recipe. A generous shallow black ceramic plate with 14 golden-brown American tater tots, clearly short rounded cylinders with flat ends and rough, distinct oven-crisped shredded potato bits along the sides. Several on their side, a few upright, one naturally broken open to show pale shredded potato. Small dark ramekin of ketchup partly visible near the far edge and a few optional green chive flecks. The photo is on a dark charcoal countertop, premium editorial setting, soft sidelight warm gold on the food and faint violet and crimson reflections behind, simple tight composition. Three-quarter view near the tabletop with sharp appetizing crisp texture on foreground food, shallow but practical focus. Landscape near 4:3 composition with generous crop margins. No faces on the tater tots, limbs, fried hash brown patties, whole potatoes, fries, people, clutter, words, typography, logos or watermark.

</details>

Floating controls and solid content surfaces follow [Apple’s materials guidance](https://developer.apple.com/design/human-interface-guidelines/materials) and [its Liquid Glass adoption guidance](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass).
