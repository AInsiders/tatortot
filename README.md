# TatorTot · The Crunch Lab

TatorTot is a fictional research institute for sentient tater tots. The site includes ten interactive specimens, a physics chamber, and a Tot Factory that exports custom 1536 × 1536 JPEG portraits.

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

The browser suite exercises the 50-word schedule with a controlled clock, portrait and landscape layouts, pointer and touch physics, navigation, persisted preferences, JPEG export, and automated accessibility checks across all four pages. To test the production build locally, set `PAGES_BASE_PATH=/tatortot` before building and set `TATORTOT_PREVIEW=1` when running `npm test`. To test a deployed site, set `TATORTOT_TEST_URL` to its base URL with a trailing slash.

## Tot Factory

Choose a family with the main controls, then open **Fine-tune variants** to slide through styles or enter a number from 1 to 1,024. Each expression, accessory, and factory bay has its own 1,024 variants. Crispiness has 1,024 fine-tune levels. **Randomize** rolls a new recipe and **Undo shuffle** restores your last one. A recipe survives a refresh in the same tab when session storage is available. **Download JPEG** exports a square portrait of the centered tot on the inspection stage in your chosen factory bay. The export uses the recipe selected when you tap.

## The Tot Files

The site has three directly addressable reading pages with sources in each article. [How to make tots](https://ainsiders.github.io/tatortot/recipe/), [a short history](https://ainsiders.github.io/tatortot/history/), and [crunch science](https://ainsiders.github.io/tatortot/science/).

## GitHub Pages

The workflow in [`.github/workflows/pages.yml`](.github/workflows/pages.yml) builds the site with the Pages-reported repository base path, runs the browser suite on the resulting production build, and deploys those same files. The repository's Pages source is GitHub Actions. Links are ordinary section anchors, so URLs such as [Tot Factory](https://ainsiders.github.io/tatortot/#generator) work on refresh.

## Design and assets

Vite builds a plain HTML, CSS, and JavaScript site. Canvas draws the animated potato faces, physics chamber, particles, and generator portraits. The factory artwork loads as people approach Tot Factory. Phones use smaller previews and fetch the detailed assets when exporting a portrait. Sound effects are synthesized in the browser and start disabled. Animation follows the system preference by default. The header settings control animation and transparency.

The self-hosted fonts use the SIL Open Font License. [Inter](public/licenses/inter.txt), [Space Grotesk](public/licenses/space-grotesk.txt), [IBM Plex Mono](public/licenses/ibm-plex-mono.txt).

The [specimen body](public/tot-body.webp) and [phone-size version](public/tot-body-mobile.webp) use original artwork from the built-in ImageGen tool. Its alpha was preserved when cropping and encoding it as WebP. The faces, accessories, marks, lighting diagrams, and animations were drawn for this site.

<details>
<summary>Specimen art generation prompt</summary>

Use case: product-mockup. Generate an original, photoreal cutout of ONE real American tater tot for a premium cinematic website character rig. A squat vertically upright short rounded cylinder of discrete fried shredded potato bits, flat gently rounded top and bottom, about 1.28 times taller than wide. Slight three-quarter view from just above so a distinct elliptical top face and a broad front-facing cylindrical side are visible. Position vertically straight in the center, fill most of the frame with generous clear margins, uncropped, no perspective tilt. Very detailed, irregular interleaved crunchy golden-brown potato shreds with tiny deep gaps and crisp edges, golden amber highlights, darker roasted sides, subtly purple rim lighting on upper right and warm theatrical light from upper left. Sharp crunchy material, natural proportions. Entire object isolated on genuine transparent alpha. No floor, shadow beneath, crumbs outside silhouette, other objects, plate, limbs, face, eyes, mouth, accessories, text, packaging, or watermark. Leave the whole surface textured, the face will be independently animated in the frontend.

</details>

The [factory bay](public/factory-bay.webp) and its [phone-size version](public/factory-bay-mobile.webp) use built-in ImageGen artwork. Canvas sets the stage lighting, positioning, and shadows for the preview and JPEG.

<details>
<summary>Factory backdrop generation prompt</summary>

Use case: stylized-concept. Asset: square cinematic background plate for a portrait booth inside a premium futuristic TatorTot food factory. Render a real industrial snack production floor as cinematic photorealistic 3D concept art: a centered round brushed-metal inspection platform near the foreground with its elliptical standing surface centered horizontally at 50% and vertically at 80% of the square. The whole top of the platform is visible, its outer ring softly illuminated, with clean floor margins beneath. Strong symmetrical vanishing point and clear open negative space through the middle to insert a centered golden tater-tot character later. At the sides and in the background, clearly recognizable stainless-steel conveyor belts with parallel rollers, factory safety rails, compact robotic assembly arms parked out of the middle, ribbed industrial walls, grates and overhead light channels, hygienic modern food plant. Rich deep charcoal, graphite, subdued violet ambient light, small warm amber and crimson practical details. Midtone visibility to read the manufacturing machinery and architecture, controlled lens softness in the distance, fine material detail, restrained atmosphere, balanced cinematic lighting. Nearly neutral light on the empty central platform so the renderer can tint it later. Keep the central platform empty and unobstructed. Eye-level centered camera with a very small downward pitch to see the platform and conveyor geometry. Full-bleed square composition; important elements well inside borders so it still reads in a square print. No character, food, tater tot, people, text, typography, logos, labels, watermark, smoke covering the conveyors, overexposed flares, or objects standing on the center platform.

</details>

The [recipe artwork](public/tots-recipe.webp) and its [phone-size version](public/tots-recipe-mobile.webp) use built-in ImageGen artwork.

<details>
<summary>Recipe artwork generation prompt</summary>

Use case: photorealistic-natural. Asset: editorial food photograph for a practical homemade baked tater tot recipe. A generous shallow black ceramic plate with 14 golden-brown American tater tots, clearly short rounded cylinders with flat ends and rough, distinct oven-crisped shredded potato bits along the sides. Several on their side, a few upright, one naturally broken open to show pale shredded potato. Small dark ramekin of ketchup partly visible near the far edge and a few optional green chive flecks. The photo is on a dark charcoal countertop, premium editorial setting, soft sidelight warm gold on the food and faint violet and crimson reflections behind, simple tight composition. Three-quarter view near the tabletop with sharp appetizing crisp texture on foreground food, shallow but practical focus. Landscape near 4:3 composition with generous crop margins. No faces on the tater tots, limbs, fried hash brown patties, whole potatoes, fries, people, clutter, words, typography, logos or watermark.

</details>

Floating controls and solid content surfaces follow [Apple’s materials guidance](https://developer.apple.com/design/human-interface-guidelines/materials) and [its Liquid Glass adoption guidance](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass).
