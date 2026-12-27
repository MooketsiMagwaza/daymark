# Landing page: what award winners do, and what we took

Looked at on 2026-12-27. Awwwards' own pages were read directly. Winners were opened in Chromium at 1440 × 900 and measured while scrolling.

## How Awwwards scores

| Part | Weight |
| --- | --- |
| Design | 40% |
| Usability | 30% |
| Creativity | 20% |
| Content | 10% |

At least 18 jurors score a site, and the three scores furthest from the average are dropped. A 6.5 earns an honorable mention. ([Awwwards](https://www.awwwards.com/about-evaluation/)) So usability counts for more than originality.

## What the winners do

| Site | Award | Largest type | Page | What it does |
| --- | --- | --- | --- | --- |
| [Lando Norris](https://landonorris.com/) | Site of the Year | 98 px | 13,600 px | Lines from his helmet run through every section. A sans and a serif share one sentence. The whole screen changes color between chapters |
| [Shopify Editions, Winter 2026](https://www.shopify.com/editions/winter2026) | Site of the Month | 194 px | 54,100 px | One idea, Renaissance painting, carries 150 product updates. A chapter list stays on screen |
| [Mana Yerba Mate](https://en.manayerbamate.com/) | Site of the Year | 334 px | 13,200 px | One can falls out of the first screen, opens, and shows its facts |

Two product sites close to ours, neither chosen for an award: [Linear](https://linear.app/) (72 px, 8,800 px) and [Obsidian](https://obsidian.md/) (60 px, 6,700 px). Both show the real app early. Both are dark, quiet, and look alike.

Not seen: Opal Tadpole, a product page that won, has been replaced by a different page. Floema, Mindmarket, and Pangram Pangram did not load. Awwwards stopped answering before its pictures of winners could be compared.

## What the old page got wrong

Its largest type was 86 px and most of it was under 16 px. Every section was the same size on the same blue. The app never appeared. It listed features and told no story.

## What we took

| From them | Here |
| --- | --- |
| One world, from the brand's own story | A daymark is a landmark seen by daylight, so the page is one day. It opens in the morning and ends on the same hills at night. The clock in the header keeps time as you scroll |
| One thing the scroll carries | One task goes from "in your head" to done |
| Type as the picture | Up to 208 px. The sans states, the serif italic answers |
| Color between chapters | Sky, night, paper, green when the task is done, then one color for each project |
| Few words | One sentence for each step |
| The real thing | A film of one whole project, and photographs of the app. Both are made from the real screens |

## What we left out

- **Loading screens.** Lando Norris and Shopify still showed theirs after 9 seconds on the machine used here.
- **3D libraries, smooth-scroll scripts, and custom pointers.** The scroll stays the browser's own. The movement is CSS, and `landing-motion.js` only reports how far the page has scrolled.
- **Praise and numbers we do not have.** No customer logos, quotes, or user counts.

## Rules for changing it

- The giant type, evening colors, and 700 ms scene changes are for this page only.
- Each section makes one point. To add one, remove one.
- Everything can be read without motion, without artwork, and at 390 px.
