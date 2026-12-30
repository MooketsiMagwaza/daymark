# Artwork prompts

Used with Codex image generation. Text exactly as sent.

**Hills** (`daylight-hills.webp`)

> Wide panoramic hero background artwork for an airy sky-blue productivity dashboard. Ultra-wide 3:1 panoramic landscape, use case photorealistic-natural. Classic rolling green grass hills on a sunny morning, with small delicate textured blades, warm lime highlights and deeper olive-green in the folds. One hill rises gently from near the bottom left to just under one-third up from the bottom on left-middle; valley in middle; a broad rolling hill lightly rises on the right. The grass and horizon must remain entirely within the bottom 32 percent of the composition across the whole image. Above the ridgeline the top 68 percent is an uninterrupted smooth airy pastel blue sky (#cbe9fa to #d2edfc), with just a few very faint thin misty whites close to the horizon. Luxurious modern editorial landscape photograph, clean simple shape and soft atmospheric moisture. Broad scope, quiet morning, distinct dimensional carefully lit hills. No sun disk, flowers, buildings, trees, paths, rocks, people, text, or graphics. Unframed edge-to-edge picture.

**First project objects, replaced on 2026-12-30** (`project-*.webp`, transparent background; in git before that)

> Make a single wide, three-column, equal-width transparent contact sheet of three isolated photorealistic industrial design studio objects for premium editorial web product cards. Each object wholly within its own third, wide empty gutters, no overlap; same sculptural photographic treatment. Left third: one bold glossy cobalt-blue compact open laptop, floating in diagonal three-quarter perspective, the screen dark and blank with a subtle bright blue reflection, view from above, strong deep blue silhouette. Middle third: one black and coral-red professional drawing tablet and a short coral stylus lying on it, diagonal three-quarter view facing the viewer, monochromatic coral detailing. Right third: one dark forest-green precision desktop timer with a circular analog face and a brushed green housing, three-quarter view, physical dial, sculptural modern object. Similar relative scale in each third, individually isolated with REAL ALPHA transparency all around, very crisp silhouettes suitable for compositing. High-end design catalog photography, softly lit but clear contrast, detail, forward diagonal perspective, no typography, no grid lines, no brand, no watermark, no surface or base, no background.

**Portraits** (`team-portraits.webp`)

> Generate a perfectly edge-to-edge 2x2 contact sheet of four separate, original contemporary design studio staff avatar photos. Precisely equal square quadrants split at exact horizontal and vertical center, no gaps or frames. Each quadrant is a tight professional head-and-neck photo with face in the exact center of its own square for cropping to a small circular avatar. Top left: short dark curly-haired brown-skinned person against muted golden yellow. Top right: young East Asian man with neat hair against teal. Bottom left: a woman with dark swept-back hair and tan skin against warm pink. Bottom right: a man with medium brown skin, shaved hair and subtle eyeglasses against mint. Straight at camera view, natural facial expressions, casual studio clothing, rich editorial lighting and realistic true photographic color. All faces similarly sized and clear at tiny scale. No type, other people, numbers, margins, circular frames or logos.

**First landscape, replaced after step 3** (`focus-landscape.webp`, removed in 0.5.0; in git before that)

> Create a wide cinematic landscape photograph for an editorial productivity dashboard hero, an original magical-realism landscape. Soft rolling hills of dense short grass from foreground left to a smoothly curving rising ridge on the right, lit in dark eggplant, amethyst and lavender. Very fine real grass texture and visible film grain. Atmospheric violet dusk sky fading to warm rose peach along the distant horizon, distant layers of smooth darker hills. One large softly glowing pale peach full sun, at about 74% from left and 44% from top, directly above the far ridge. The left third is naturally dark violet and low contrast, clear for overlaid white interface text. Middle and right, especially the sun, are bright and beautiful. Important features all fit in central horizontal half of image height, for cropping to a wide panoramic banner. Straight on expansive view, elegant high-end cinematic color grading, vibrant saturated lavender but no neon, matte dusk, sense of calm focus. Fill the entire image with the landscape. No text, people, buildings, interfaces, frames or watermarks.

What makes these work: say where things sit in percentages, give the exact background colours, ask for several objects in one image so they share light and style, and list what must not appear.

## Added on 2026-12-27, for the product home and build docs

Each was one request to Codex with a picture attached.

**Night** (attached: the landscape)

> Edit the attached image. Keep the exact same hills, camera, horizon and composition. Change only the time to a clear late night: deep violet-navy sky with a few small sharp stars and no moon, cool moonlight from the upper right grazing the grass tips, dark blue-green grass with visible blades and soft shadows in the dips. Photographic, calm, no people, no buildings, no text.

**Sunset** (attached: the landscape)

> Edit the attached image. Keep the exact same hills, camera, horizon and composition. Change only the time to the last minutes of sunset: smooth peach-to-coral sky, soft mauve at the top, no clouds with hard edges, no visible sun, warm low light raking across the grass, long soft shadows. Photographic, calm, no people, no buildings, no text.

**Toolbox, replaced on 2026-12-30** (attached: the three project objects, for style only)

> Matte, saturated, soft studio light, clean 3D product render. Make one new object in exactly that style: an open wooden-and-bright-yellow toolbox seen from a three-quarter view, holding a folding ruler, a coral screwdriver, a mint tape measure, a cobalt pencil and a rolled paper plan. Neat, believable, a little playful. Truly transparent background, no floor, no text, no logos.

What worked: ask for one change, name what must stay the same, and attach the picture it should match.

## Added on 2026-12-30: the glass objects

`project-launch`, `project-design`, `project-ops`, and `toolbox`, cut from one sheet so they share light and material. A second style, satin plastic, was made from the same words and not used: its coral and yellow parts were lost on coral and yellow cards.

> Use your image generation tool once to make ONE image, then save it in the current directory as sheet.png and stop. Do not draw it with code. The image: a perfectly square 2x2 contact sheet, each of four objects alone in the exact centre of its own quadrant, filling about 75 percent of it, wide empty space between them, nothing overlapping or touching another quadrant. REAL ALPHA transparency everywhere around the objects, no floor, no cast shadow on a ground, no background. Top left: a friendly floating web browser window, chubby with very rounded corners, three small round buttons in its top bar, inside it one big picture tile with a simple sun and hill and two small rounded tiles, and a big plump arrow cursor standing in front of its lower right corner. Top right: a chubby open sketchbook with thick rounded pages and a fat short pencil standing diagonally over it, with one curly line drawn on the page. Bottom left: a chubby round kitchen-style stopwatch with a big button on top, a clean white face, few thick tick marks and one thick hand. Bottom right: a playful stack of chubby building pieces, a cube, a cylinder, a half ball and a star, balanced on each other. All four seen from the same slight three-quarter angle, same light from the upper left, same material. No text, letters, numbers, logos, or watermarks.  Style: premium 3D icons that mix glossy coloured glass with soft white ceramic, translucent edges that glow, light refraction, delicate highlights, crisp clean silhouette, modern and elegant, the quality of a top design studio. Colours, clean and luminous: violet #a259ff, coral #ff7262, green #0acf83, blue #1abcfe, yellow #ffcd29, and white. Each object uses white plus three of these colours, so that it stands out on a coloured card.
