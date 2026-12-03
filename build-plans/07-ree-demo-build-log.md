# Build log: REE bioseparation demo

Built 2026-09-27 from `prompts/Modular-REE-Bioseparation-Platform…Build-Spec.prompt.md`.

## Where it lives

- Entry: Our Holdings, Details view, the **Rare Earth Biomining** card opens its focus card
  (`/holdings/rare-earth-biomining`), which carries a **View Demo** button to `/demo/ree-bioseparation`.
- `src/lib/flags.ts` `HOLDINGS_CLICKABLE_EXAMPLE_IDS` makes that one card clickable while
  `HOLDINGS_EXAMPLES_CLICKABLE` stays off. The pointer-cursor exception in `holdings.css` names the id too.
- Code: `src/demos/ree/` (spec file layout, `.ts` for the imperative scene). `src/demos/links.ts` maps
  node id to demo path. The route is lazy; `vite.config.ts` puts `src/demos/` in the private chunk set,
  so the demo and its scene are served only behind the investor gate.

## Deviations from the spec stack (called out per spec section 11)

| Spec | Built | Why |
| --- | --- | --- |
| React 18, Vite 5 | React 19, Vite 8 | Already the site's versions; one bundle, no second toolchain. |
| `@react-three/fiber` + `drei` | Plain three.js (r183) driven from the store | No new dependencies (house rule); the site already ships three.js. |
| Tailwind for chrome | Plain CSS scoped to `.ree-demo` (`demo.css`) | The site has no Tailwind. The demo keeps its own palette tokens there. |
| SMAA pass | Renderer antialias on Full, none on Reduced | Avoids pulling in the postprocessing stack. |
| `PCFSoftShadowMap` | `PCFShadowMap` | r183 deprecates the soft map and aliases it. |
| Cutaway from back face | Sweeps front face to mid-depth | From the back it clips the whole housing away. |
| Viewport glass stays | Glass hides in drill-down, frame stays | The transmissive glass hid the internals. |

No new npm dependencies.

## Builder choices the spec did not fix (flag for the author)

- **Scenario slider defaults**: leach 62%, capture 84%, desorption 84% (range midpoints). Target cut
  purity 99% (range 90 to 99.9), so the mid-fraction recycle shows in the default run.
  Sizing slider ranges: 10 to 500 g/h, 1 to 12 h, 1 to 20 mg/mL.
- **Mass balance** is on 100 relative units: residue = unleached, product = leached × captured ×
  desorbed (+ one second pass on what capture missed), raffinate = the rest.
- **Glossary definitions** (`content/glossary.ts`): the spec asks for them but supplies none. Plain
  textbook glosses, no numbers. Please review.
- **Comparison strips**: qualitative bar lengths restating each module's own card direction.
- **Part callouts** use the content pack's animation or "does" clause for that part; parts the pack says
  nothing about show the name only (logged as a spec gap).
- **Node copy**: the Rare Earth Biomining tagline and blurb in `content/product-nodes.json` were empty;
  added a two-sentence description drawn from the spec's system model. Edit freely.
- M05 stringency and M08 aggressiveness are sliders; M05's slider also sets the stringency variant.

## Spec conflicts, resolved

- One verbatim card (M06, F10) is 157 characters against the 140 limit. Kept verbatim; the length
  check warns instead of failing.
- The copy rules ban "breakthrough", but the spec's own timeline and readouts use it as the
  chromatography term. Kept only in that technical sense.
- A missing value renders as an em dash (spec rule 2), the site's one allowed placeholder glyph
  (as in the admin tables). No em dash appears in prose.

## Spec gaps (render a dash and log `[SPEC-GAP]`)

Feedstock compositions (so the composition bars and the contract-mismatch advisory never fire:
the machinery is wired and tested, it has nothing to compare), cassette pH windows, and readouts
with no sourced or derivable value: pH, residence time, differential pressure, turbidity,
conductivity, rare earth lost to wash, capacity retained, cycles remaining, reagent and water
recovered, solids loading.

## Open items for the author (spec section 13, left at defaults)

1. Solubilization opens with bioleach running (not bypassed).
2. Default feedstock is the first entry, magnet swarf.
3. Top bar title is generic: "Modular rare-earth bioseparation".
4. No contact or follow-up affordance.

## Verification

- `src/demos/ree/ree.test.ts`: scrub determinism, stage and event timings (64 / 56 / 53 / 81.5 s,
  breakthrough at Load + 11.5 s, cuts at 3.5, 7, 10.5, 14 s), loops, ledger closure to 0.01 over the
  slider grid, the honesty gate (type-level, plus a runtime throw naming the module), roadmap cassettes
  never load, no JSX text in component files, view machine and swap commit or cancel.
- Headless Chrome: overview, exploded, M04 focus mid-run, drawer with roadmap preview, mobile
  bottom sheet, no-WebGL schematic with the stepper, and the holdings click-through.
- Measured: about 46k triangles and 117 draw calls idle (shadow pass included), under the budgets.
