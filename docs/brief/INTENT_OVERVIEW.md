# Intent overview

Independent reading of `ORIGINAL_REQUEST.md`, made from the request text only.

## 1. What the owner wants and why

The owner wants the whole Daymark project inventoried, put under Git, documented and evaluated, then rebuilt around one locked design system (brand, tokens, components, interactions, motion, UX rules) that every screen comes from. The reason is that the product should feel like one fast, familiar, consistent app instead of separately designed pieces. With the design settled, they want the demo, its demo database and the architecture planned, plus a prioritized and ordered list of what is left to do.

## 2. Every distinct ask

### Inventory, records and Git

| ID | Quote | Meaning | Deliverable | Acceptance check |
|---|---|---|---|---|
| R01 | "inventory this entire project" | List everything that exists | Project inventory | Every file, page, component and asset is listed or covered by a stated exclusion |
| R02 | "make a bunch of readmes" | Document the project and its parts | READMEs at root and main folders | Each main folder has a README that matches its contents |
| R03 | "the dev logs" | Keep a record of development work | Dev log | Dated entries say what was done and why |
| R04 | "change logs" | Keep a record of changes | Changelog | Every change made has an entry |
| R05 | "set up Git on this" | Put the project under version control | Initialized repository with ignore rules | `git log` works; no build output, dependencies or secrets tracked |
| R06 | "start tracking out your progress as you go" | Record progress during the work, not only at the end | Progress tracker and incremental commits | History and tracker show steps as they happened |
| R07 | "don't add yourself as a contributor" | No AI authorship or co-author credit | Commits under the owner's identity only | No commit has an AI author, committer or `Co-Authored-By` trailer |

### Product surface and design system

| ID | Quote | Meaning | Deliverable | Acceptance check |
|---|---|---|---|---|
| R08 | "build up the entire product surface" | Map and fill out all screens, states and flows of the product | Surface map, then the missing screens and states | Every navigation item and action leads to a designed screen or state |
| R09 | "make a full design sheet" | One complete design reference | Design sheet | Covers tokens, components, layouts and interactions |
| R10 | "make your brand assets" | Create the visual brand files | Logo, wordmark, icons, colors, type | Asset files exist and the product uses them |
| R11 | "your brand design sheet" | A sheet that shows the brand and its usage rules | Brand sheet | Shows each asset with do and don't rules |
| R12 | "what is our component catalog?" | List every UI component | Component catalog | Every component in code appears with variants and states |
| R13 | "How are we gonna build this?" | Plan the implementation of the system | Build plan for tokens and components | Plan says where each piece lives and in what order it is built |
| R14 | "de-specify components and generalize them" | Turn one-off components into reusable ones | Generalized components with variants; consolidation list | Components that share a shape share one base; page-specific copies are removed or justified |
| R15 | "a full list of markups and designs" | List all mockups, markup patterns and designs | Mockup/design register | Each entry has a name, location and status |
| R16 | "see what we're actually dealing with" | Audit the current state honestly | Current-state audit | Lists inconsistencies and duplicates with file locations |
| R17 | "See if there are any PNGs ... reference photos" | Find the real design reference images | Reference image list, or a statement that none exist | Whole project searched; each image found is named and used or explained |
| R18 | "make a whole component list on our designs" | List the components the designs need, not only those in code | Design-to-component list | Every element in each design maps to a catalog component |
| R19 | "a full unified brand design ... no component is designed on its own" | One visual language governing all components | Unified brand design rules | Each component is built only from shared tokens and rules |
| R20 | "If we have a certain car design, we have to make variations on car designs" | Card types come from one family | Base card plus variants | All cards share radius, padding, type and elevation from one definition |

### Interaction and motion

| ID | Quote | Meaning | Deliverable | Acceptance check |
|---|---|---|---|---|
| R21 | "how we're going to add more transitions" | Plan and add motion | Motion spec and new transitions | Each transition is listed with trigger, duration and easing |
| R22 | "How does each user interaction work" | Define the behavior of every interaction | Interaction spec | Every interactive element has a trigger and result |
| R23 | "Does the click cause a pop-up? ... an animation? ... change on?" | Say what each click does: opens something, animates, or changes state | Click behavior matrix | No clickable element has an undefined or dead result |
| R24 | "Do we have right clicks?" | Decide on context menus | Right-click decision and spec | Each surface states its right-click behavior, including "browser default" |
| R25 | "We have scrolls" | Define scroll behavior | Scroll spec | Sticky areas, scroll containers, overflow and position restore are specified |
| R26 | "How does the entire web page, how the user interacts with this" | Define page-level interaction as a whole | Interaction model: navigation, keyboard, focus, hover, touch | A user can complete each main flow as described |

### Templates, specs and lock-in

| ID | Quote | Meaning | Deliverable | Acceptance check |
|---|---|---|---|---|
| R27 | "make as much UI templates as possible" | Many reusable layouts | Page and pattern templates | Each screen type has a template built from catalog components |
| R28 | "exact spec sheets, like what is our rounding" | Exact numbers, not descriptions | UI spec sheets | Radius, spacing, size, shadow and type values are given and match the code |
| R29 | "what is the design specification for our page" | Page-level layout rules | Page spec: grid, widths, regions, breakpoints | Each page follows it |
| R30 | "what is our design language" | State the look, tone and principles | Design language document | A new screen can be judged against it |
| R31 | "open source UI templates, like from Mobbin possibly" | Research existing patterns | Reference research with sources and licences | Each borrowed pattern has a source; nothing unlicensed is copied in |
| R32 | "craft a skill file of our entire design and how we work around it" | An agent skill encoding the system and working rules | `SKILL.md` | An agent following it builds a new screen without new tokens or one-off components |
| R33 | "lock our design system into that, not one-off screens" | The system is binding for future work | Enforced tokens and rules, ideally an automated check | A hard-coded or off-system value is caught |
| R34 | "Spacing, fonts, colors, padding, we need proper consistency" | One scale for each | Tokens applied across the code | No stray values outside the token files |

### Feel and UX rules

| ID | Quote | Meaning | Deliverable | Acceptance check |
|---|---|---|---|---|
| R35 | "It has to feel fast" | Perceived and real speed | Performance budget | Budget is measured and met |
| R36 | "Every tab has to answer instantly" | Tabs respond at once | Instant tab feedback | Selected state and panel or skeleton appear within 100 ms |
| R37 | "Every transition moves the same way" | One motion language | Motion tokens | No transition uses a non-token duration or easing |
| R38 | "Nothing jumps" | No layout shift | Reserved space and stable layouts | Layout shift is about zero on load, tab change and data arrival |
| R39 | "Don't innovate on the basics" | Use conventional patterns | Convention rule in the design language | Basic controls behave as users expect |
| R40 | "Copy the top apps in our category. How they navigate ... lay out ... buttons go" | Benchmark navigation, layout and button placement | Comparison of leading apps and adopted patterns | Each of the three is decided with a named precedent |
| R41 | "add label illusions" | Show the work being done during a wait (read as "labor illusion") | Progress messaging for slow actions | Waits name the step under way, without false claims |
| R42 | "10-second rule" | Keep waits and first understanding within 10 seconds | Time limit rule | See section 3 |
| R43 | "Remove uncertain wait" | The user always knows something is happening and how far along | Progress and status states | No wait lacks an indicator |
| R44 | "skeleton screens" | Placeholders shaped like the content | Skeleton variants | Each loading view matches its final layout |
| R45 | "Inline validation" | Check fields where they are | Field validation behavior | Errors show next to the field before submit |
| R46 | "Postle's law" | Accept flexible input, produce consistent output | Input parsing rules | Common formats are accepted and normalized |
| R47 | "Default effect" | Preselect sensible choices | Defaults list | Forms open with safe, likely values |
| R48 | "Progressive disclosure" | Show detail when needed | Disclosure pattern | Advanced options are hidden until requested |
| R49 | "Recognition over recall" | Show options instead of asking users to remember | Menus, recents, visible labels | No task depends on remembering a value from another screen |

### Demo, architecture, process and evaluation

| ID | Quote | Meaning | Deliverable | Acceptance check |
|---|---|---|---|---|
| R50 | "how we're going to show the demo" | Plan the demonstration, after design | Demo plan and script | Says where it runs and what the viewer walks through |
| R51 | "how we're going to have our demo database inside" | Plan demo data within the product | Demo data design | Says storage, seed data and reset behavior |
| R52 | "We have to plan our architecture" | Technical architecture | Architecture document | Covers front end, data, hosting and boundaries |
| R53 | "have Sonnet bots to do that" | Delegate the architecture work to Sonnet agents | Sonnet subagent output | Architecture work was run by Sonnet agents |
| R54 | "do everything in parallel" | Run workstreams concurrently | Parallel agents | Independent tasks ran at the same time |
| R55 | "note down everything I've said" | Preserve the request | Verbatim record | File matches the input |
| R56 | "put it into a Sonnet bot so it can give you an overview" | Independent reading of the exact input | This overview | Produced by a Sonnet agent from the raw text |
| R57 | "compare that against what your understanding is" | Reconcile the two readings | Comparison with differences and decisions | Each difference is resolved or flagged |
| R58 | "make a full web orders list" | List all work to be done (read as "work orders") | Work order list | Every ask and gap has an item |
| R59 | "categorize according to priority" | Rank the items | Priority levels | Every item has one, with a stated meaning |
| R60 | "how our exact order is needed" | Sequence the items | Ordered plan with dependencies | No item comes before something it depends on |
| R61 | "evaluate this entire product as a whole. ... Everything should be evaluated" | Overall assessment | Product evaluation | Covers every area, with strengths, problems and actions |
| R62 | "What is needed?" | Identify requirements not yet met | Gap list | Each gap links to a work order |
| R63 | "What products are missing?" | Identify missing features or product pieces | Missing features list | Compared against leading apps in the category |
| R64 | "How is our landing page?" | Assess the landing page | Landing page review | Findings and fixes, or a statement that there is none |
| R65 | "How is our file system designed?" | Assess file and folder structure | Structure review | Problems and proposed layout are given |
| R66 | "How is our code organized?" | Assess code organization | Code review of structure | Duplication, boundaries and naming are addressed |

## 3. Principles and testable rules

| Principle | Rule for this dashboard |
|---|---|
| Feels fast | Every input shows visible feedback within 100 ms. |
| Instant tabs | A clicked tab is shown selected, with content or skeleton, within 100 ms. |
| Uniform transitions | All transitions use the shared duration and easing tokens. |
| Nothing jumps | Cumulative Layout Shift is 0.1 at most, target 0, and no control moves as data arrives. |
| Don't innovate on the basics | Navigation, forms, dialogs and buttons follow a named common precedent. |
| Consistency (design system) | No color, spacing, radius or font value appears outside the tokens. |
| Labor illusion | A wait over 1 s names the real step under way; no invented delays or steps. |
| 10-second rule | No operation leaves the user past 10 s without progress and a way to cancel or leave; a first-time viewer grasps a screen's purpose within 10 s. |
| No uncertain wait | Every async action shows pending, success and failure states, with progress when it is measurable. |
| Skeleton screens | Content loads over 300 ms show a skeleton with the final dimensions. |
| Inline validation | A field is validated on blur, the message sits beside it, and it clears once fixed. |
| Postel's law | Inputs accept reasonable variants (spaces, case, date formats) and save one normalized form. |
| Default effect | Each choice field has a safe, most-likely default preselected. |
| Progressive disclosure | Primary actions are visible; secondary options appear on request. |
| Recognition over recall | Choices and current context are visible; users pick rather than type from memory. |

## 4. Ambiguous or mis-transcribed phrases

| Phrase | Most likely reading | Confidence |
|---|---|---|
| "label illusions" | Labor illusion | High |
| "Postle's law" | Postel's law | Very high |
| "car design" | Card design | Very high |
| "web orders list" | Work orders list (a task backlog); less likely a list of web tasks | Medium |
| "how our exact order is needed" | The exact order the work must be done in | Medium-high |
| "de-generalize ... de-specify and generalize" | Generalize; "de-generalize" was a slip they corrected | High |
| "markups and designs" | Mockups and designs, possibly including HTML markup | Medium-high |
| "Does the click change on?" | Does the click change something on screen (state, view or toggle) | Medium |
| "10-second rule" | The 10-second attention limit for waits; could also be a 10-second comprehension test | Medium-low |
| "Allowing skeleton screens" | Add skeleton screens | High |
| "What products are missing?" | Missing features or product pieces, not separate products | Medium |
| "entire product surface" | All screens, states and flows | Medium-high |
| "build up" the product surface | Actually build it, not only describe it | Medium |
| "readmes on the dev logs, change logs" | READMEs, plus dev logs, plus changelogs | Medium-high |
| "top apps in our category" | Leading studio or workspace management and dashboard apps; no names given | Medium on category |
| "Sonnet bots" | Claude Sonnet subagents | Very high |

## 5. Contradictions and tensions

1. **No contributor credit vs. tool defaults.** Agent tooling often adds a `Co-Authored-By` line, which makes the AI appear as a contributor. The owner's instruction should win: add none.
2. **More transitions vs. feel fast and nothing jumps.** Motion must be short, interruptible and must not move layout.
3. **Instant tabs vs. labor illusion.** The illusion can invite deliberate delay. Use it only on waits that are real.
4. **Skeletons and labor illusion vs. a demo with local data.** If data is instant, there may be little to show; faking waits would work against speed.
5. **Copy the top apps vs. a unified brand of its own.** Reading: copy structure and behavior, keep brand, visuals and assets original.
6. **As many templates as possible vs. no one-off screens.** Templates should be many only as combinations of the same parts.
7. **Generalize components vs. make variations.** Both hold if variations are variants of one base, not separate components.
8. **Do everything in parallel vs. "after we get our design down".** Audit, research and documents can run in parallel; demo and demo data decisions follow the design. Architecture planning is mentioned in the same sentence and its timing is less clear.
9. **Mobbin as an "open source" source.** Mobbin is, to my knowledge, a commercial screenshot reference and not open source. Use it for patterns only, and only with access the owner has.
10. **Scope vs. priority.** "Everything and anything" is open-ended; the priority list is what bounds it.

## 6. Implied order of work

1. Record the request verbatim, get the independent overview, compare readings (R55 to R57).
2. Set up Git and start the progress, dev and change logs, with no AI contributor credit (R03 to R07).
3. Inventory and audit the project, including the PNG search, code, files and landing page (R01, R02, R12, R15 to R17, R64 to R66).
4. Research category leaders and UI references (R31, R40).
5. Evaluate the product and find gaps (R61 to R63).
6. Define the brand, design language, tokens, specs, interactions, motion and UX rules (R09 to R11, R19 to R30, R34 to R49).
7. Generalize components, build templates, and lock the system in a skill file (R13, R14, R18, R32, R33).
8. Plan architecture, demo and demo database (R50 to R53).
9. Write the prioritized, ordered work orders (R58 to R60), then build out the product surface (R08).

Parallel work (R54) applies within these steps wherever nothing depends on another result. Progress tracking runs throughout.
