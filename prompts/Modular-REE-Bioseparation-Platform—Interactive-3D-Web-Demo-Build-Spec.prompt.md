# Modular REE Bioseparation Platform — Interactive 3D Web Demo Build Spec

Sep 27, 2026 · @Hunter

## Purpose and standing instructions

Build a single-page interactive 3D demo of a modular rare-earth bioseparation platform, from this spec alone. Every domain fact the demo needs is fixed as a constant in this document. The builder is a code-generating model; no chemistry or biology judgement is required or permitted.

**Standing instructions for the builder**

1. Treat all scientific content as supplied data. Sections 2, 8 and 9 contain every number, claim and label the UI displays. Copy them verbatim into the content layer.
2. Never invent, estimate or extrapolate a number. If a value is needed and not present here, render an em dash and emit `console.warn('[SPEC-GAP] <field>')`. Do not substitute a plausible figure.
3. Do not research the subject matter. No web lookups, no supplementing from prior knowledge. This spec is the closed world.
4. Every numeric claim in the UI carries a provenance tag rendered as a footnote marker. Provenance strings are given in section 8.
5. Build as one deployable artifact: a self-contained HTML file plus assets. No backend, no auth, no network calls at runtime.

**Who this is for**

Three audiences, in priority order. NSF and CMC reviewers who need to grasp the architecture in about ninety seconds. Prospective feedstock partners who need to see where their material enters and what comes out. Technical collaborators who want to open a module and see the internals.

**Non-goals**

This is a comprehension aid, not a process simulator. It does not model kinetics, thermodynamics, mass transfer or fluid dynamics. The run animation is a scripted narrative on a fixed timeline, not a solver. No claim of predictive accuracy appears anywhere in the UI, and the footer carries a permanent illustrative-model notice.

## Locked domain facts

These are the only scientific facts the demo may display. Each carries an ID; section 8 references them by ID for footnote provenance. Copy them as constants into `src/content/facts.ts`. Do not paraphrase in ways that change a number, and do not add facts.

| ID | Locked fact | Source |
| --- | --- | --- |
| F1 | Lanmodulin selects rare earths over non-rare-earth metals by roughly 100-million-fold, measured against calcium | [LLNL IPO](https://ipo.llnl.gov/portfolios/life-sciences-biotech-healthcare/maximizing-rare-earth-element-separation-lanmodulin) |
| F2 | Each lanmodulin molecule coordinates about three rare-earth ions, across four EF-hand motifs | [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC13135379/) |
| F3 | Lanmodulin stays stable to about 95 °C and down to pH 2.5 | [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC13135379/) |
| F4 | Lanmodulin is fixed to porous supports by thiol-maleimide chemistry, keeping low-pH binding and stability across many adsorption and desorption cycles | [ACS Central Science](https://pubs.acs.org/doi/abs/10.1021/acscentsci.1c00724) |
| F5 | A leachate containing 0.043 mol% rare earths was split into separate heavy and light fractions at 88 mol% purity in a single column run, using about 90% of column capacity | [ACS Central Science](https://pubs.acs.org/doi/abs/10.1021/acscentsci.1c00724) |
| F6 | Adsorbed rare earths were desorbed at better than 90% efficiency | [ACS Central Science](https://pubs.acs.org/doi/abs/10.1021/acscentsci.1c00724) |
| F7 | Immobilized Hans-LanM(R100K) separated a 95:5 Nd/Dy mixture to better than 98% individual purity in one column stage | [Nature, 2023](https://pubmed.ncbi.nlm.nih.gov/37259003) |
| F8 | That desorption used three stepped malonate concentrations followed by pH 1.5 hydrochloric acid | [Nature, 2023](https://pubmed.ncbi.nlm.nih.gov/37259003) |
| F9 | Hans-LanM binds Nd about 30-fold more tightly than Dy; Mex-LanM reached only 50% Dy purity in a first stage | [Ames CMI](https://www.ameslab.gov/cmi/research-highlights/harnessing-a-new-protein-for-enhanced-ree-separation) |
| F10 | An LLNL desorption method took an equimolar Sm-Gd-Dy-Y mixture and separated 87% of the feed into individual elements at 96% purity or better, in one adsorption-desorption cycle | [LLNL IPO](https://ipo.llnl.gov/portfolios/life-sciences-biotech-healthcare/maximizing-rare-earth-element-separation-lanmodulin) |
| F11 | Per element in that run: Y 98.3% purity at 96.8% yield; Dy 98.6% at 76.1%; Gd 98.8% at 80.1%; Sm 99.6% at 94.5% | [LLNL IPO](https://ipo.llnl.gov/portfolios/life-sciences-biotech-healthcare/maximizing-rare-earth-element-separation-lanmodulin) |
| F12 | A 2026 screen of 621 lanmodulin orthologs against 15 rare earths found eight distinct selectivity profiles | [Nature Chemical Biology](https://www.nature.com/articles/s41589-026-02176-3) |
| F13 | One ortholog achieved a single-stage La/Pr separation at better than 99.9 mol% purity with 83% yield | [OSTI](https://www.osti.gov/pages/biblio/3031094-family-portrait-lanmodulin-selectivity-enhanced-rare-earth-separations) |
| F14 | Mex-LanM has similar affinity from Ce through Eu, which limits resolution across the light rare earths | [Nature Chemical Biology](https://www.nature.com/articles/s41589-026-02176-3) |
| F15 | Published column work currently runs at up to about 100 mL of resin | [LLNL S&TR](https://str.llnl.gov/past-issues/aprilmay-2024/advancing-rare-earth-biomining-secure-supply) |
| F16 | Economic feasibility requires the resin to be reusable for thousands of cycles | [LLNL S&TR](https://str.llnl.gov/past-issues/aprilmay-2024/advancing-rare-earth-biomining-secure-supply) |
| F17 | Freeze-dried E. coli displaying lanmodulin on its surface needs no protein purification or immobilization chemistry; that material held up over ten bind-and-release cycles | [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC13135379/) |
| F18 | Known limits of immobilized-protein columns are diffusion and surface-access constraints on scale, and fouling plus chemical regeneration demands on reuse | [bioRxiv](https://www.biorxiv.org/content/10.64898/2025.12.22.696036.full.pdf) |
| F19 | Optimized Gluconobacter oxydans bioleaching of spent fluid catalytic cracking catalyst reached 56% efficiency in batch and 51% continuous | [ACS Sustainable Chem. Eng.](https://pubs.acs.org/doi/10.1021/acssuschemeng.7b02771) |
| F20 | Glucose was 44% of total bioleach process cost, and the modelled plant was profitable on a small margin | [ACS Sustainable Chem. Eng.](https://pubs.acs.org/doi/10.1021/acssuschemeng.7b02771) |
| F21 | Deleting the pstS gene yields a more acidic biolixiviant and raises bioleaching by up to 30% | [Communications Biology](https://www.nature.com/articles/s42003-025-08109-5) |
| F22 | A genome-scale screen found 89 genes important for rare-earth bioleaching; eight validated strains improved extraction by up to 111% | [Communications Biology](https://www.nature.com/articles/s42003-025-08061-4) |

### Derived sizing relationship

The demo shows this live in the sizing panel. It is arithmetic, not chemistry, and the builder may compute it from user-set sliders.

```latex
V_{bed} = \frac{\dot{m} \times t_{cycle}}{q}
```

Where `V_bed` is required bed volume, `ṁ` is target production rate, `t_cycle` is full cycle time including load, wash, elute and regenerate, and `q` is binding capacity per unit bed volume. Slider defaults: `ṁ` = 115 g/h, `t_cycle` = 4 h, `q` = 5 mg/mL. Label the output **approximate, illustrative** in the panel. These defaults are derived for the demo and are not sourced values.

### Claims the demo must never make

The builder must not render any of the following, in copy, tooltips, alt text or generated strings.

- Any cost per kilogram, CAPEX, OPEX, payback period or price figure for this platform.
- Any throughput, recovery or purity figure attributed to this platform rather than to the cited source.
- Any statement that the platform has been built, piloted, operated, qualified or permitted.
- Any named customer, offtaker, feedstock supplier or commercial partner.
- The 5x to 10x improvement target stated as achieved. It is a program objective.
- Published third-party results presented as this platform's results. Every fact in the table above is other groups' benchtop work and must be attributed on screen.

## System model

The machine is ten modules on a shared chassis, and one abstraction holds it together: every cassette declares a **selectivity contract**, and the control plane routes the run from that declaration. This is the extensibility hinge the demo exists to show.

&#91;embedded content: cassette selectivity contract · two routes, one machine\]

A group-capture cassette hands a mixed bound pool to the fractionation module, which resolves it into element cuts. A single-target cassette resolves the element at capture, so fractionation is skipped and the run is shorter. The rest of the machine does not change.

### The ten modules

| ID | Module | Role | User-selectable variants |
| --- | --- | --- | --- |
| M01 | Intake and prep | Receive feedstock, size, slurry, sample | Solids hopper, liquid tote, drum |
| M02 | Solubilization | Take solids into solution | Bioleach, organic acid, mineral acid, bypass |
| M03 | Clarify and guard | Solid-liquid split, polish filter, pH and redox trim, sacrificial guard bed | Filter press, centrifuge, crossflow |
| M04 | Cassette bay | Capture rare earths on an immobilized biomolecule; four hot-swap slots | Bead resin, membrane, monolith, whole-cell |
| M05 | Wash | Displace weakly bound non-rare-earth ions | Three stringency levels |
| M06 | Fractionation | Programmable gradient, sensor-triggered fraction cuts | Stepped malonate, linear citrate, pH step |
| M07 | Product finish | Precipitate and calcine, or ship purified solution | Oxalate, carbonate, solution bypass |
| M08 | Regeneration and CIP | Strip residual metals, restore capacity, log cycle count | In-place, cassette exchange |
| M09 | Raffinate loop | Assay depleted stream, route to second pass or exit; recover reagent and water | Nanofiltration, electrodialysis, none |
| M10 | Control plane | Feed profiling, inline sensing, recipe generation, mass balance, cassette registry | Not a physical bay; renders as an overlay |

### The selectivity contract

Every cassette in the catalogue carries a manifest. The control plane reads it and configures the run without the user choosing a process route by hand. The manifest fields are specified in section 10; the behavioural rules are these.

1. `resolution: 'group'` routes the run through M06 with the cassette's declared cut plan. The demo's default cassettes all sit here.
2. `resolution: 'element'` marks M06 as bypassed. The module stays in the scene, greys out, and its bay label reads **bypassed by cassette contract**.
3. A cassette declares `targets`, the elements it acts on, and `passthrough`, what it ignores. M09 routes passthrough to the raffinate loop.
4. Contract mismatch is a first-class state. If the selected feedstock contains a target the cassette cannot resolve, the control plane raises an advisory in the HUD and offers a compatible cassette. It does not block the run.

### Why this matters for the demo's argument

The machine is built so that new binders become new cassettes, not new machines. As selective proteins and peptides are discovered, a cassette is added to the catalogue and the same chassis gets better. The demo must make that legible: the cassette drawer is the feature, and section 9 specifies a roadmap shelf for binders that do not exist yet.

## Scene and geometry

Every object in the scene is generated procedurally from Three.js primitives. No GLTF, OBJ, FBX or texture files are imported. Realism comes from material response, lighting and detail density, not from mesh authoring, because the builder cannot produce binary assets.

### World and units

One world unit equals one metre. Y is up. The skid's long axis runs along X with flow moving in the +X direction. World origin sits at deck level, centred on the skid footprint.

The skid is a 40-foot container footprint: 12.0 m long, 2.4 m deep, 2.6 m to the top of the tallest module. Nine physical module bays sit in a single line, 1.2 m pitch, bay `i` centred at `x = -4.8 + i * 1.2` for `i` in 0 to 8. A single line is deliberate: the machine must read as an assembly line.

Bay envelope is 1.0 m wide, 1.4 m deep, 1.8 m tall. A module's housing fills roughly 90% of the envelope, leaving visible gaps at the bay rails.

### Chassis, built once and reused

- Welded box-section frame, 120 mm members, with cross-braces every 1.2 m at bay boundaries.
- Deck of tread plate, modelled as a plane with a normal derived from a procedural noise function written in the shader, not a texture file.
- Eight levelling feet with visible adjuster threads, instanced.
- A process manifold running the full length at `y = 0.35`, 100 mm outside diameter, with a tee and a pair of quick-connect couplings at each bay.
- A cable tray at `y = 1.95` carrying instrument runs to every bay and terminating at the control cabinet.
- Guard rail along the back edge, and a control cabinet at `x = +5.4` that anchors the M10 overlay.

### Module construction pattern

Every module is the same object graph, which keeps the code small and the swap animation uniform.

1. `housing` — the outer shell, a rounded box with a chamfered top edge, a hinged access panel and a recessed handle.
2. `viewport` — a transmissive panel on the front face. When a module is drilled into, the housing fades to 12% opacity and the viewport frame stays solid.
3. `internals` — the working assembly, specified per module in section 8. Hidden at `visible = false` until drill-down, so the idle scene stays cheap.
4. `ports` — inlet and outlet quick-connects on the underside, plus a drain. These are the parts that animate during a swap.
5. `idPlate` — an engraved plate carrying the module ID and, for M04, the loaded cassette's designation. Rendered as a canvas texture generated at runtime.
6. `statusLamp` — an emissive puck, colour-coded by module state, visible from the default camera.

### Materials

Use `MeshStandardMaterial` unless noted. These values are the spec; do not substitute.

| Surface | Colour | Metalness | Roughness | Notes |
| --- | --- | --- | --- | --- |
| Stainless housing | `#c9ced3` | 0.85 | 0.32 | Primary module shell |
| Brushed frame steel | `#7d848b` | 0.9 | 0.5 | Chassis members |
| Painted accent panel | `#2e4a5c` | 0.15 | 0.6 | Bay end caps, cabinet |
| Tread plate deck | `#5a6169` | 0.8 | 0.62 | Shader-perturbed normal |
| Process piping | `#b8bec4` | 0.95 | 0.22 | Manifold and jumpers |
| Viewport glass | `#dfeef5` | 0.0 | 0.05 | `MeshPhysicalMaterial`, transmission 0.92, thickness 0.02 |
| Gasket and seal | `#26292c` | 0.0 | 0.9 | Port faces |
| Cassette body | `#e8e4d9` | 0.1 | 0.55 | Distinct from housings on purpose |
| Resin bed | `#c6a86b` | 0.0 | 0.85 | Packed bed inside cassettes |

### Lighting and rendering

- Environment from `RoomEnvironment` through `PMREMGenerator`. This gives believable metal response with no downloaded HDR file.
- One `DirectionalLight` at intensity 1.6 from `(6, 9, 5)`, casting shadows, 2048 map, `PCFSoftShadowMap`.
- One `HemisphereLight` at 0.35 for fill.
- Two small `RectAreaLight` panels above the cassette bay so M04 reads as the focal object.
- `ACESFilmicToneMapping`, exposure 1.0, `SRGBColorSpace` output.
- A shadow-catcher ground plane, 40 m, `ShadowMaterial` at opacity 0.22, over a flat backdrop colour. No infinite grid; it reads as a diagram, not a machine.
- No SSAO, no bloom, no depth of field in the default path. A single optional `SMAA` pass only.

### Detail budget

Total scene under 300,000 triangles with all internals hidden, and under 500,000 with one module opened. Instance every repeated part: bolts, couplings, feet, tray brackets, rail segments. Bolts are 8-sided cylinders, not 32. Curved pipe elbows use 12 radial segments. The builder should measure and log the triangle count to console on first frame.

## Camera and interaction

The application is one explicit finite state machine. Every camera move, panel open and animation is a transition in it. Implement it as a single reducer; no ad-hoc camera calls anywhere else in the codebase.

&#91;embedded content: camera and interaction states · 7 states\]

The `Run` state is orthogonal in one respect: a run started from `Overview` keeps playing if the user then enters `Module focus`, and the module's internals animate in sync. Every other pair is exclusive.

### Camera rig

Use `OrbitControls` with damping at 0.08. Camera is a 45-degree perspective, near 0.1, far 200.

| State | Target | Position | Notes |
| --- | --- | --- | --- |
| Overview | `(0, 1.0, 0)` | `(9.5, 6.5, 11)` | Whole skid in frame, slight three-quarter |
| Exploded | `(0, 1.4, 0)` | `(7.0, 7.5, 13)` | Pulled back and up as modules separate |
| Module focus | bay centre | 2.6 m out on the bay normal, 1.4 m up | Framed so internals fill 60% of viewport height |
| Swap | bay centre offset `+z 0.8` | 3.4 m out | Wider, so the drawer and the bay are both visible |
| Cinematic | `(0, 1.2, 0)` | orbiting radius 13 | 0.04 rad/s, no user input consumed |

All transitions are eased with a cubic in-out over 900 ms, camera position and target tweened together. Never cut. During any transition, pointer events on the 3D canvas are suppressed.

### Controls

- Left drag orbits. Right drag pans. Scroll zooms, clamped to 4 m and 26 m.
- Single click on a module enters `Module focus` for it. Click on empty space in `Module focus` returns to `Overview`.
- Hover raises a module 40 mm and shows its name in a floating chip. Use a single raycast per frame against bay bounding boxes only, not against internals.
- Touch: one finger orbits, two fingers pinch-zoom and pan, tap selects. Long-press opens the module panel directly.

### Keyboard map

Mirror the reference site's economy. Show this map in a `?` overlay.

| Key | Action |
| --- | --- |
| `1` to `9` | Jump to module M01 through M09 |
| `X` | Toggle assembled and exploded |
| `Space` | Start or pause the run |
| `.` | Step the run one stage |
| `S` | Open the swap drawer for the focused module |
| `Esc` or `R` | Return to overview and reset the camera |
| `C` | Cinematic idle |
| `/` | Hide or show the interface |
| `?` | Keyboard help overlay |

### Exploded view

On `X`, every module translates along +Z by `0.35 + i * 0.05` metres and lifts by `0.15 m`, over 700 ms with a slight overshoot. Port jumpers stretch as visible flexible links rather than disappearing. Each bay shows a leader line to a label carrying the module ID, name and current variant. The manifold stays put, so the reader sees what the modules plug into.

### Swap animation

Six beats, 2.4 s total, driven by one timeline so it can be scrubbed.

1. Status lamp goes amber; the bay's inlet and outlet valves rotate closed, 300 ms.
2. Quick-connect collars retract with a short travel, 250 ms.
3. The module lifts 80 mm off its rails, 200 ms.
4. It slides out along +Z by 1.2 m and fades to 30% opacity, 500 ms.
5. The replacement fades in at the same offset and slides into the bay, 700 ms.
6. Collars engage, valves open, lamp returns to green, 450 ms.

Cancelling mid-swap reverses the timeline from the current position rather than jumping.

## Module drill-down

Entering `Module focus` does four things at once, over the same 900 ms as the camera move: the housing fades to 12% opacity, the internals become visible, a clipping plane sweeps through the module to expose the cutaway, and the side panel slides in from the right.

### Cutaway behaviour

- One `THREE.Plane` per module, normal `(0, 0, 1)`, animated from the module's back face to its mid-depth. Assign it as a local clipping plane on the housing material only, never on the internals.
- Non-focused modules dim to 35% and desaturate. They stay in frame so the user never loses the assembly line.
- Internals carry part names. Hovering a part shows a callout with a leader line to the part and a one-line description from the content pack.
- A small orbit ring under the module lets the user spin the module alone without moving the world camera.

### The advantage panel

This panel is the point of the demo. Fixed width 380 px on desktop, a bottom sheet at 70% height on mobile. Structure is identical for every module so the user learns it once.

1. **Header** — module ID, name, and a variant dropdown that triggers the swap animation.
2. **What it does** — two sentences, plain language, no jargon without a hover definition.
3. **What it replaces** — the named incumbent process, one line. Never vague. If a module has no incumbent because it is genuinely new, the field says so explicitly.
4. **Advantage cards** — one to four per module, specified in section 8.
5. **Trade-off** — exactly one per module, mandatory, never collapsible and never hidden behind an expander. A module with no honest trade-off has not been thought about.
6. **Controls** — the module's own interactive control, listed per module in section 8.
7. **Live readouts** — values that change during a run, blank and greyed when no run is active.

### Advantage card schema and the honesty gate

Every card has an `axis` and a `strength`. The renderer enforces the pairing; this is a hard rule, not a style preference.

| Field | Values | Rendering |
| --- | --- | --- |
| `axis` | `cleaner`, `faster`, `cheaper`, `better` | Icon and accent colour per axis |
| `strength` | `demonstrated` | Solid badge. **Requires** a `factId` from section 2. The renderer throws at build time if absent. |
| `strength` | `design-intent` | Outlined badge reading *design intent*. No source. Copy must be phrased as an aim, not a result. |
| `strength` | `open-question` | Dashed badge reading *open question*. Renders in the trade-off colour. Deliberately included. |
| `claim` | string, under 140 chars | Card body |
| `factId` | `F1` to `F22`, or null | Renders as a footnote marker linking to a sources drawer |

The honesty gate exists because a reviewer will check. A card marked `demonstrated` without a fact ID must fail the build, loudly, with the module ID in the error. Do not add a fallback that renders it anyway.

### Comparison strip

Under the advantage cards, each module shows a two-row strip: **conventional** on top, **this module** below, as short labelled bars on a shared qualitative scale. The scale has no numbers and no axis ticks, and it is labelled *relative, illustrative*. This is the one place qualitative comparison is allowed, precisely because it makes no numeric claim.

### Sources drawer

A footnote marker opens a right-edge drawer listing the facts cited on the current panel: fact ID, the sentence from section 2, and the source link. The drawer is also reachable from a permanent **Sources** button in the top bar, where it lists all 22 facts. Every source link opens in a new tab.

## Run simulation

The run is a scripted timeline, not a solver. One clock drives the stage sequence, the particle streams, the module internals and the HUD. Scrubbing the clock backwards must produce exactly the frame it produced going forwards, so no state may accumulate outside the timeline.

### Stage timeline

A full group-capture cycle runs 64 seconds at 1x. Durations are in seconds at 1x.

| # | Stage | Module | Duration | Key event |
| --- | --- | --- | --- | --- |
| 1 | Profile | M10 | 3 | Feed composition bars fill; recipe is generated and shown |
| 2 | Leach | M02 | 8 | Skipped entirely if the solubilization variant is `bypass` |
| 3 | Clarify | M03 | 5 | Solids settle; guard bed darkens progressively |
| 4 | Load | M04 | 14 | Breakthrough fires at t+11.5; lead and lag columns switch |
| 5 | Wash | M05 | 6 | Grey impurity particles exit to raffinate |
| 6 | Elute | M06 | 15 | Four fraction cuts at t+3.5, t+7, t+10.5, t+14 |
| 7 | Finish | M07 | 5 | Precipitation haze, then calcine glow, then oxide |
| 8 | Regenerate | M08 | 4 | Cassette cycle counter increments |
| 9 | Raffinate | M09 | 4 | Second-pass decision presented; user may accept or decline |

A single-target cassette run collapses stage 6 to 4 seconds with one cut, giving a 53-second cycle. The HUD states the saving explicitly: **11 s shorter, one cut instead of four**.

### Stream visualisation

Flow is `InstancedMesh` spheres advected along `CatmullRomCurve3` paths that follow the real manifold geometry. Target 1,200 instances maximum, pooled and recycled, never allocated per frame.

| Species | Colour | Behaviour |
| --- | --- | --- |
| Rare earths | `#1d9e75` | Bind and stop inside the cassette bed during Load |
| Impurities | `#888780` | Pass through the cassette; removed during Wash |
| Reagent | `#ba7517` | Appears at Elute, displaces bound rare earths |
| Product | `#7f77dd` | Leaves M06 into fraction receivers |
| Water and recycle | `#378add` | Only on the three loop paths |

During Load, the resin bed's colour ramps from unloaded to loaded as a function of stage progress, and the loading front visibly travels down the bed. At breakthrough the lead column's front reaches the bottom, green particles begin exiting, and the lag column's front starts.

### The three loops

Each is a real path in the geometry, dark until active, then lit and flowing.

1. **Mid-fraction recycle** — from M06's off-spec receiver back to M04's inlet. Fires automatically on cuts 2 and 3 if the user's purity slider is above 98%.
2. **Raffinate second pass** — from M09 back to M03. User-triggered at stage 9. Running it replays stages 4 through 6 at half duration with a visibly smaller particle population.
3. **Reagent recovery** — from M09 back to M06's reagent reservoir. Always active when the M09 variant is not `none`; shown as a slow continuous trickle.

### The ledger, and how it stays honest

The HUD carries a running ledger with two columns. The **modelled** column is driven by user-set sliders and is labelled as the user's own scenario. The **reference** column shows a published figure with its fact ID, where one exists, and an em dash where none does. The demo never asserts a performance number of its own.

| Ledger line | Modelled | Reference |
| --- | --- | --- |
| Leach recovery | Slider, 30% to 95% | 51% continuous, bioleach on spent catalyst (F19) |
| Capture efficiency | Slider, 70% to 99% | Column capacity used about 90% (F5) |
| Desorption efficiency | Slider, 70% to 99% | Better than 90% (F6) |
| Fraction resolution | Slider, 1 to 6 cuts | 87% of feed into individual elements at 96% or better (F10) |
| Overall recovery | Computed product of the above | — |

The ledger must close. Display *in*, *product*, *raffinate*, *residue* and assert their sum equals the input, to two decimal places, with a visible green tick when it balances. If it does not balance, show a red state and the discrepancy. This is a correctness test the viewer can watch.

### Event log and transport

A collapsible event log lists timestamped stage entries, breakthrough, each cut, each loop activation and the cycle-counter increment. Clicking an entry scrubs the clock to that moment.

Transport controls: play, pause, step one stage, reset, and a speed selector at 0.5x, 1x, 2x and 4x. A scrub bar shows stage boundaries as ticks. Speed changes must not reset the clock.

## Module content pack

This is the copy layer. Move it into `src/content/modules.ts` verbatim. Card strength values are already assigned; `demonstrated` cards carry their fact ID and `design-intent` cards deliberately carry none. Every module has exactly one trade-off and it is never hidden.

### M01 Intake and prep

**Does** Receives feedstock, reduces it to a consistent size, makes up a slurry at a set solids loading, and pulls a representative sample. That sample defines the recipe for everything downstream.

**Replaces** Manual sampling and batch charging at the head of a conventional hydrometallurgical circuit.

**Internals** Feed hopper with sight glass, rotary airlock valve, paired crushing rolls, screw conveyor, slurry vessel with pitched-blade impeller, autosampler carousel with numbered vials.

**Animation** Material falls through the hopper, rolls counter-rotate, impeller turns, the carousel indexes one position and a vial fills.

**Cards**

- `better` / `design-intent` — One intake geometry accepts solids, slurry or liquor, so a new feedstock does not need a new front end.
- `faster` / `design-intent` — Sampling at intake generates the recipe automatically, so the circuit is not tuned by hand at each changeover.

**Trade-off** Representative sampling of a heterogeneous solid is genuinely hard. A bad sample produces a confidently wrong recipe, and nothing downstream will catch it.

**Control** Feedstock selector: magnet swarf, NiMH black mass, e-waste concentrate, coal fly ash leachate, acid mine drainage, spent FCC catalyst.

**Readouts** Solids loading, sample index, feed composition bars.

### M02 Solubilization

**Does** Takes rare earths out of the solid and into solution. Swaps between a biolixiviant generated on site and conventional acid leaching.

**Replaces** Mineral acid leaching in stirred tanks.

**Internals** Bioreactor with sparger and baffles, carbon-source dosing pump, leach vessel with impeller, heat exchanger coil, pH probe array.

**Animation** Sparger bubbles rise, impeller turns, solid particle count falls as material dissolves, pH readout drifts down.

**Cards**

- `better` / `demonstrated` / F21 — Deleting the pstS gene yields a more acidic biolixiviant and raises bioleaching by up to 30%.
- `better` / `demonstrated` / F22 — A genome-scale screen found 89 genes important for rare-earth bioleaching, and eight validated strains improved extraction by up to 111%.
- `cleaner` / `design-intent` — A biolixiviant in place of concentrated mineral acid cuts the acid inventory and the neutralisation load at the back end.

**Trade-off** Optimized bioleaching of spent catalyst reached 51% continuous and glucose was 44% of process cost (F19, F20). Half recovery on a sugar-dominated cost base is not yet competitive with acid, which is why this module is swappable.

**Control** Variant selector: bioleach, organic acid, mineral acid, bypass. Carbon source: glucose or waste carbon.

**Readouts** pH, modelled leach recovery, residence time.

### M03 Clarify and guard

**Does** Removes solids and trims chemistry so the cassette never sees what would foul it. A sacrificial guard bed strips iron, aluminium and organics ahead of the expensive stage.

**Replaces** Thickeners, clarifiers and filter presses upstream of solvent extraction.

**Internals** Lamella clarifier plates, crossflow filter cartridge stack, inline static mixer, reagent dosing skid, guard column with a visible packed bed.

**Animation** Solids accumulate in the cone, the guard bed darkens front to back as it loads, the differential pressure gauge climbs.

**Cards**

- `cheaper` / `design-intent` — A cheap sacrificial bed absorbs the fouling load that would otherwise shorten cassette life, trading a consumable against a capital asset.
- `faster` / `design-intent` — Differential pressure is the change-out trigger, so the bed is replaced on condition rather than on a calendar.

**Trade-off** Every gram of rare earth that adsorbs on the guard bed is lost yield. Guard chemistry has to reject iron and aluminium without taking rare earths with it.

**Control** Guard bed loading slider, filter type selector.

**Readouts** Differential pressure, guard bed saturation, turbidity out.

### M04 Cassette bay

**Does** The core capture step. Rare earths bind to an immobilized biomolecule while everything else passes through. Four hot-swap slots run lead-lag so loading never stops.

**Replaces** The extraction section of a solvent extraction cascade: mixer-settlers running an organophosphate extractant in kerosene.

**Internals** Four column housings on a rotary carousel, transparent columns showing the packed bed, inlet and outlet quick-connects, an RFID reader ring per slot, bed-support frits, a UV flow cell on each outlet.

**Animation** The loading front travels down the lead bed, breakthrough turns the outlet flow cell green, the carousel indexes and the lag column becomes lead.

**Cards**

- `better` / `demonstrated` / F1 — Lanmodulin selects rare earths over non-rare-earth metals by roughly 100-million-fold, measured against calcium.
- `cleaner` / `demonstrated` / F4 — The chemistry is all-aqueous and binds at low pH, with no kerosene and no organophosphate inventory.
- `better` / `demonstrated` / F5 — A leachate at 0.043 mol% rare earths was split into heavy and light fractions at 88 mol% purity in a single column run.
- `cheaper` / `design-intent` — Bed volume is set by capacity and cycle time together, so halving cycle time is worth as much as doubling capacity.

**Trade-off** Published column work runs at about 100 mL of resin (F15) and economics need thousands of reuse cycles (F16). Scale and durability are both unproven at the size this platform targets, and this is the single largest technical risk in the design.

**Control** Cassette selector from the catalogue, format selector (bead, membrane, monolith, whole-cell), lead-lag toggle.

**Readouts** Bed saturation, cycles on this cassette, breakthrough countdown.

### M05 Wash

**Does** Displaces weakly bound non-rare-earth ions without unbinding the rare earths. Wash stringency sets the purity-against-yield trade directly.

**Replaces** Scrub stages in a solvent extraction cascade.

**Internals** Wash reservoir, proportioning pump, static mixer, conductivity cell, three-way diverter to raffinate.

**Animation** Grey impurity particles detach and exit, a conductivity trace falls and plateaus, the diverter switches when the plateau is reached.

**Cards**

- `faster` / `design-intent` — The conductivity plateau ends the wash automatically, instead of a fixed volume timed by the operator.
- `cleaner` / `design-intent` — Wash is water and a mild salt, not a loaded organic scrub stream that has to be stripped later.

**Trade-off** Over-washing costs yield and under-washing costs purity, and the optimum moves with every feedstock. No single setting is right for all feeds.

**Control** Stringency slider with a live purity-against-yield readout.

**Readouts** Conductivity, impurity rejected, rare earth lost to wash.

### M06 Fractionation

**Does** Splits the bound rare-earth pool into element or group fractions using a programmable gradient. This is where separation actually happens.

**Replaces** The bank of mixer-settler stages a solvent extraction plant uses to separate adjacent lanthanides.

**Internals** Three reagent reservoirs, a gradient proportioning valve, a chilled fraction collector carousel with numbered receivers, an inline UV-vis flow cell, a fraction diverter.

**Animation** The gradient profile draws live on a small chart, coloured bands separate down the column, the collector indexes at each cut and receivers fill.

**Cards**

- `faster` / `demonstrated` / F7 — Immobilized Hans-LanM(R100K) separated a 95:5 Nd/Dy mixture to better than 98% individual purity in one column stage.
- `better` / `demonstrated` / F10 — An LLNL desorption method separated 87% of an equimolar Sm-Gd-Dy-Y feed into individual elements at 96% purity or better, in one adsorption-desorption cycle.
- `better` / `demonstrated` / F13 — One lanmodulin ortholog achieved a single-stage La/Pr separation at better than 99.9 mol% purity with 83% yield.
- `cheaper` / `design-intent` — The separation is a recipe, so improving it is a software release rather than added mixer-settler stages.

**Trade-off** Mex-LanM has similar affinity from Ce through Eu, which limits resolution across the light rare earths (F14). Not every adjacent pair separates in a single stage, and the ones that do not still need a second pass.

**Control** Gradient editor: number of cuts from one to six, reagent selection (stepped malonate, linear citrate, pH step), with the resulting fraction plan shown.

**Readouts** Gradient strength, cut index, modelled per-fraction purity.

### M07 Product finish

**Does** Converts purified solution into the form a customer buys, by precipitation and calcination, or ships it as solution.

**Replaces** Oxalate precipitation and calcination at the tail of a conventional refinery. Largely unchanged, which is deliberate.

**Internals** Stirred precipitation vessel, filter, small rotary calciner with a visible heated zone, product canister station.

**Animation** Haze forms in the vessel, filter cake builds, the calciner glows and rotates, a canister fills with oxide powder.

**Cards**

- `better` / `design-intent` — Because the feed here is already purified, finishing stays conventional and can be qualified against specifications customers already use.
- `faster` / `design-intent` — Shipping purified solution to a converter skips finishing entirely when the customer prefers it.

**Trade-off** Co-precipitation at the last step can undo separation achieved upstream. Purity is only verified after finishing, so a fault here costs the whole batch.

**Control** Product form selector: oxalate to oxide, carbonate to oxide, or solution.

**Readouts** Product mass, modelled assay purity.

### M08 Regeneration and CIP

**Does** Strips residual metals, restores binding capacity, sanitizes the cassette and logs the cycle. Cassette life is the number this module exists to protect.

**Replaces** Organic phase regeneration and crud removal in a solvent extraction circuit.

**Internals** Regeneration reagent tanks, recirculation pump loop, CIP spray head, capacity-test flow cell, cycle-count display.

**Animation** Reverse flow through the bed, colour returning to unloaded, the counter incrementing, one new point plotted on a capacity-fade curve.

**Cards**

- `cleaner` / `demonstrated` / F3 — Lanmodulin stays stable to about 95 °C and down to pH 2.5, so regeneration can be aggressive without destroying the binder.
- `better` / `demonstrated` / F4 — Immobilized lanmodulin has shown stability across many low-pH adsorption and desorption cycles.
- `cheaper` / `design-intent` — Capacity is measured every cycle, so a cassette is retired on measured fade rather than on a fixed schedule.

**Trade-off** Fouling and chemical regeneration demands are a known limit on reuse of immobilized-protein columns (F18), while economics require thousands of cycles (F16) and some low-cost formats have shown ten (F17). That gap is the business case.

**Control** Regeneration aggressiveness slider, capacity-fade curve view.

**Readouts** Cycles completed, capacity retained, modelled cycles remaining.

### M09 Raffinate loop

**Does** Assays the depleted stream, routes it to a second pass or to exit, and recovers reagent and water back into the circuit.

**Replaces** Raffinate neutralisation and discharge, plus purchase of make-up reagent.

**Internals** Assay flow cell, nanofiltration stack or electrodialysis cell by variant, reagent hold tank, three-way routing valve, discharge meter.

**Animation** The valve swings, the recycle path lights up, the membrane stack shows a permeate and retentate split.

**Cards**

- `cleaner` / `design-intent` — Recovering the elution chelator keeps it out of the discharge, where it would become a salt-waste liability.
- `cheaper` / `design-intent` — A second pass on the raffinate is a scheduling decision, not a plant modification.

**Trade-off** Reagent recovery carries its own energy and membrane cost. Below some recycle fraction it is cheaper to buy fresh reagent and pay for disposal, and where that crossover sits is unknown.

**Control** Routing selector (discharge or second pass), recovery method selector.

**Readouts** Residual rare earth in raffinate, reagent recovered, water recycled.

### M10 Control plane

**Does** Profiles the feed, generates the recipe, watches every sensor, closes the mass balance and keeps the cassette registry. It is the part that makes the machine improve without new hardware.

**Replaces** Delayed laboratory assay and manual process adjustment.

**Internals** No geometry. Renders as a panel anchored to the control cabinet, carrying the recipe graph, sensor tiles and the ledger.

**Animation** Sensor tiles update each tick, the recipe graph highlights the active stage, the mass balance indicator flips green when it closes.

**Cards**

- `faster` / `design-intent` — Fraction cuts are triggered by inline measurement rather than a laboratory result that arrives hours later.
- `better` / `design-intent` — Every cassette carries a manifest, so adding a newly discovered binder is a catalogue entry rather than a process redesign.
- `cheaper` / `design-intent` — Separation performance improves through recipe releases on installed hardware.

**Trade-off** Cuts made on stale or drifting sensor data are worse than no automation at all. Inline calibration is the dependency everything else here rests on.

**Control** Open the recipe graph, toggle sensor overlays, open the cassette registry.

**Readouts** Active stage, mass balance status, registry summary.

## Cassette catalogue and roadmap shelf

The cassette drawer is the feature that makes this an assembly line rather than a fixed plant. It opens from M04 or from the top bar, and it has two shelves that must look different at a glance: **available** and **roadmap**.

### Available shelf

These are modelled on published binders. Render each as a small 3D cassette the user can spin, with its manifest beside it.

| ID | Binder | Resolution | Cuts it supports | Format | Note |
| --- | --- | --- | --- | --- | --- |
| CAS-G1 | Mex-LanM | group | Heavy and light split | Bead resin | Similar affinity from Ce through Eu limits light-rare-earth resolution (F14) |
| CAS-G2 | Hans-LanM(R100K) | group | Nd and Dy to individual purity | Bead resin | Binds Nd about 30-fold tighter than Dy (F9); single-stage above 98% purity (F7) |
| CAS-G3 | Ortholog panel, light rare earths | group | La and Pr separable in one stage | Bead resin | Drawn from a 621-ortholog screen with eight selectivity profiles (F12, F13) |
| CAS-G4 | Whole-cell surface display | group | Heavy and light split | Freeze-dried cells | No protein purification or immobilization chemistry needed; ten cycles shown (F17) |

### Roadmap shelf

This is the part that carries the argument the user cares about: the machine gets better as binders are discovered, without new hardware. Roadmap cassettes are rendered as ghosted wireframes with dashed outlines and an empty bed, and their slot label reads **no binder identified**.

| ID | Target | Resolution | Status |
| --- | --- | --- | --- |
| CAS-E1 | Nd | element | No binder identified |
| CAS-E2 | Dy | element | No binder identified |
| CAS-E3 | Pr | element | No binder identified |
| CAS-E4 | Sc | element | No binder identified |

Selecting a roadmap cassette does not run. It opens a panel with this copy, which the builder uses verbatim:

> A single-target cassette needs a binder that separates its target from its immediate neighbours at capture, not at elution. A 2026 screen of 621 lanmodulin orthologs found eight distinct selectivity profiles across 15 rare earths (F12), and the strongest published single-stage separations are still pairs, not single elements (F7, F13). This slot exists so that when such a binder is characterised, it becomes a catalogue entry rather than a redesign.

Below that, show what changes in the machine when the slot fills: M06 greys out, the cycle drops from 64 to 53 seconds, and the fraction collector reduces to one receiver. Make this a live preview the user can toggle, because it is the clearest demonstration of the contract abstraction working.

### How a cassette enters the catalogue

Show this as a four-step strip in the drawer footer. It is the product story in one line.

1. A binder is characterised and its selectivity profile measured.
2. The profile becomes a manifest: resolution, targets, passthrough, cut plan, pH window, format.
3. The manifest is validated against the chassis contract.
4. The cassette appears in the drawer. No hardware change, no process redesign.

### Rules the renderer enforces

- A roadmap cassette can never be loaded into a bay. Dragging one onto M04 snaps it back with a short shake and a toast reading *no binder identified for this target*.
- Available and roadmap shelves never share a visual treatment. Roadmap items are 40% opacity, dashed, and desaturated.
- No roadmap cassette carries a performance number, a date, or a named institution. The status field has exactly one allowed value.
- The drawer always shows the roadmap shelf, even when empty of user interest. Hiding it would remove the argument.

## Data schema

All content lives in typed constants. No string literals for domain content anywhere in component code.

```typescript
type FactId = `F${number}`;
type Axis = 'cleaner' | 'faster' | 'cheaper' | 'better';
type Strength = 'demonstrated' | 'design-intent' | 'open-question';

interface Fact {
  id: FactId;
  statement: string;
  sourceName: string;
  sourceUrl: string;
}

interface AdvantageCard {
  axis: Axis;
  strength: Strength;
  claim: string;
  factId: FactId | null;
}

interface TradeOff {
  statement: string;
  factIds: FactId[];
}

interface ModuleVariant {
  id: string;
  label: string;
  bypassesModule: boolean;
}

interface ModuleControl {
  kind: 'select' | 'slider' | 'toggle' | 'editor';
  id: string;
  label: string;
  options?: string[];
  min?: number;
  max?: number;
  step?: number;
  defaultValue: string | number | boolean;
}

interface ModuleSpec {
  id: `M${string}`;
  name: string;
  bayIndex: number | null;
  does: string;
  replaces: string;
  internals: string[];
  animationNotes: string;
  cards: AdvantageCard[];
  tradeOff: TradeOff;
  controls: ModuleControl[];
  readouts: { id: string; label: string; unit: string | null }[];
  variants: ModuleVariant[];
}

interface CassetteManifest {
  id: string;
  binder: string;
  resolution: 'group' | 'element';
  targets: string[];
  passthrough: string[];
  format: 'bead' | 'membrane' | 'monolith' | 'whole-cell';
  cutPlan: { index: number; label: string; reagentStep: string }[];
  phWindow: [number, number];
  status: 'available' | 'no-binder-identified';
  factIds: FactId[];
}

interface Feedstock {
  id: string;
  label: string;
  phase: 'solid' | 'slurry' | 'liquor';
  requiresLeach: boolean;
  composition: { species: string; fraction: number }[];
}

type StageId =
  | 'profile' | 'leach' | 'clarify' | 'load' | 'wash'
  | 'elute' | 'finish' | 'regenerate' | 'raffinate';

interface RunStage {
  id: StageId;
  moduleId: string;
  durationSeconds: number;
  events: { atSeconds: number; kind: string; label: string }[];
}

interface LedgerLine {
  id: string;
  label: string;
  modelled: number;
  referenceText: string | null;
  referenceFactId: FactId | null;
}

interface RunState {
  clockSeconds: number;
  speed: 0.5 | 1 | 2 | 4;
  playing: boolean;
  stageIndex: number;
  activeLoops: ('mid-fraction' | 'second-pass' | 'reagent-recovery')[];
  ledger: LedgerLine[];
  balanceClosed: boolean;
  eventLog: { atSeconds: number; label: string }[];
}

type ViewState =
  | { kind: 'loading' }
  | { kind: 'overview' }
  | { kind: 'exploded' }
  | { kind: 'module-focus'; moduleId: string }
  | { kind: 'swap'; moduleId: string; incomingVariantId: string | null }
  | { kind: 'cinematic' };

interface AppState {
  view: ViewState;
  run: RunState | null;
  selectedFeedstockId: string;
  loadedCassetteId: string;
  variantByModule: Record<string, string>;
  controlValues: Record<string, string | number | boolean>;
  uiHidden: boolean;
  sourcesDrawerOpen: boolean;
}
```

### Invariants the code must assert

Write these as runtime assertions that throw in development and log in production.

1. Every `AdvantageCard` with `strength === 'demonstrated'` has a non-null `factId` that resolves in the fact table.
2. Every `ModuleSpec` has exactly one `tradeOff`.
3. Every `CassetteManifest` with `status === 'no-binder-identified'` has an empty `cutPlan` and cannot be assigned to `loadedCassetteId`.
4. When the loaded cassette has `resolution === 'element'`, the elute stage duration is 4 and its `cutPlan` has length 1.
5. The ledger's `in` equals the sum of `product`, `raffinate` and `residue` within 0.01, or `balanceClosed` is false and the HUD shows the discrepancy.
6. No string rendered to the DOM originates outside `src/content/`.

## Stack and constraints

### Stack

| Concern | Choice | Note |
| --- | --- | --- |
| Build | Vite 5, TypeScript strict | Primary target is a repo, not a single file |
| UI | React 18 | Function components only |
| 3D | three.js with `@react-three/fiber` and `@react-three/drei` | Declarative scene graph keeps the module pattern readable |
| State | Zustand, one store | The finite state machine from section 5 is a reducer inside it |
| Styling | Tailwind for the chrome only | No Tailwind inside the canvas |
| Animation | One hand-rolled timeline utility over `useFrame` | No GSAP; the run must be scrubbable and deterministic |
| Charts | Hand-rolled inline SVG | Gradient profile and capacity-fade curve are small; a chart library is not worth the weight |

Pin exact versions in `package.json`. No dependency may be added that is not in this table without it being called out in the build log.

### Asset policy

Zero binary assets. No GLTF, no textures, no HDR, no audio. Everything is generated at runtime: geometry from primitives, the environment map from `RoomEnvironment`, ID plate and label textures from `CanvasTexture` drawn in code, normal perturbation from shader noise. One web font maximum, loaded from Google Fonts with a real fallback stack, or the system stack if the builder prefers.

### Performance budget

- 60 fps at 1440 by 900 on a 2021 MacBook Air. 30 fps floor on a mid-range phone at device resolution capped to `devicePixelRatio` 2.
- Under 300,000 triangles idle, under 500,000 with a module opened.
- Under 150 draw calls. Instance every repeated part.
- Particle system capped at 1,200 instances, pooled, never allocated per frame.
- One raycast per frame, against bay bounding boxes only.
- First interactive under 3 seconds on a 10 Mbps connection.
- Log frame time, triangle count and draw calls to console on first frame and on every view transition.

### Degradation

Detect capability once at boot and pick a tier. Do not switch tiers mid-session.

1. **Full** — shadows on, transmissive viewport glass, rect area lights, SMAA.
2. **Reduced** — shadows off, viewport glass becomes a flat translucent material, rect area lights replaced with point lights, no antialiasing pass. Triggered below 45 fps sustained for 3 seconds, or on a device with fewer than 4 logical cores.
3. **Static** — no WebGL. Render the 2D schematic fallback described in section 12.

### Hard constraints

- No backend. No API calls at runtime. No analytics, no telemetry, no third-party embeds.
- Works fully offline after first load.
- `localStorage` may hold UI preferences only, wrapped in try/catch, and the app must render correctly when it is empty or unavailable.
- Deterministic. No `Math.random()` without a seeded generator, no `Date.now()` in render paths. Scrubbing the run clock backwards reproduces the forward frame exactly.
- No placeholder or lorem content anywhere, including in commented-out code.

### If it must ship as a single published page

A published artifact page cannot use ES-module imports from arbitrary hosts. In that case: build to one self-contained HTML file, load three.js as a pinned UMD bundle from `cdnjs.cloudflare.com` before the inline script, inline all CSS and JS, and drop React in favour of plain DOM for the chrome. The scene code is unchanged. State this in the build log if that path is taken.

### File layout

```text
src/
  content/        facts.ts modules.ts cassettes.ts feedstocks.ts stages.ts
  state/          store.ts machine.ts invariants.ts
  scene/          Chassis.tsx Module.tsx Cassette.tsx Streams.tsx Lighting.tsx
  scene/internals/ M01.tsx ... M09.tsx
  ui/             Panel.tsx Cards.tsx Drawer.tsx Transport.tsx Hud.tsx Sources.tsx
  sim/            timeline.ts ledger.ts events.ts
  fallback/       Schematic.tsx
```

## Design, accessibility and fallbacks

The visual register is instrumentation, not marketing. Think laboratory control software rather than a product landing page. Dark by default, with a light toggle.

### Palette

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#0e1216` | Canvas backdrop |
| `--surface` | `#161b21` | Panels, drawer |
| `--surface-raised` | `#1e252d` | Cards, chips |
| `--border` | `#2c353f` | Hairlines, 1 px |
| `--text` | `#e6eaee` | Primary text |
| `--text-dim` | `#96a1ac` | Labels, units, secondary |
| `--accent` | `#1d9e75` | Active state, rare earths, primary action |
| `--axis-cleaner` | `#1d9e75` | Advantage card axis |
| `--axis-faster` | `#378add` | Advantage card axis |
| `--axis-cheaper` | `#ba7517` | Advantage card axis |
| `--axis-better` | `#7f77dd` | Advantage card axis |
| `--caution` | `#d85a30` | Trade-offs, open questions, unbalanced ledger |

### Typography and layout

One sans for interface at 13 px body and 15 px headings, and one mono at 12 px for every number, unit, module ID and fact ID. Numbers are tabular-lining so readouts do not jitter as they change. Sentence case everywhere.

Five regions. Top bar at 48 px: title, feedstock selector, cassette chip, sources button, help. Left rail at 56 px: nine module buttons with status lamps, vertical, in flow order. Canvas fills the remainder. Right panel at 380 px, slides in on module focus. Bottom transport at 64 px, visible only during a run.

### Motion

Everything eases on a shared cubic curve. Camera 900 ms, panel 260 ms, exploded 700 ms, swap 2,400 ms, hover 120 ms. Nothing bounces except the exploded-view overshoot, which is 4%. Under `prefers-reduced-motion`, camera moves become 200 ms cross-fades, the exploded transition becomes instant, particle motion stops and the run advances stage by stage with no interpolation.

### Accessibility

- Every interaction reachable by keyboard. Visible focus ring, 2 px, `--accent`, never removed.
- The canvas carries `role="img"` and an `aria-label` that names the current view, the focused module and the run stage, updated on every state change.
- An `aria-live="polite"` region announces stage changes, breakthrough, each fraction cut and the ledger result. Not particle motion.
- Text contrast at 4.5:1 minimum against its own surface. Check `--text-dim` on `--surface-raised` specifically.
- Status is never carried by colour alone. Lamps also carry a shape: filled circle running, ring idle, triangle attention.
- Panel content is real DOM text, never canvas-rendered, so it can be selected, searched and read by a screen reader.

### Mobile

Below 768 px: the left rail becomes a horizontal scroller under the top bar, the right panel becomes a bottom sheet at 70% height with a drag handle, the transport docks above it, and the default camera pulls back to frame the full skid in portrait. Exploded view separates along Y instead of Z so it reads in a tall viewport. Hover effects are dropped; long-press replaces them.

### No-WebGL fallback

If WebGL is unavailable or context creation fails, render a 2D SVG schematic with full parity of content and none of the 3D.

- The nine modules as boxes in flow order, with the three loops drawn as return paths.
- Clicking a module opens the same panel with the same cards, trade-off and sources.
- The run becomes a stepper: the same nine stages, same event log, same ledger, advanced by a Next button rather than a clock.
- The cassette drawer works unchanged, including the roadmap shelf.
- A single line at the top states that the interactive model needs WebGL, without apologising or blocking.

This fallback is not optional and not a stub. A reviewer opening the link on a locked-down machine must still get the whole argument.

### Copy rules

- Sentence case. No exclamation marks. No em-dash asides.
- Units always attached to numbers, always in the mono face.
- Jargon on first use carries a dotted underline and a hover definition. Definitions live in `src/content/glossary.ts`.
- Never use the words *revolutionary*, *breakthrough*, *game-changing*, *unlock* or *seamless* anywhere in the interface.

## Build phases

Seven phases, each independently demoable. This is a build order, not a schedule; no dates are implied. Do not start phase 5 before phases 1 to 3 are passing, because the run engine is where scope escapes.

| Phase | Deliverable | Gate before moving on |
| --- | --- | --- |
| P1 Chassis and scene | Static skid, nine housings, materials, lighting, orbit camera, overview and cinematic states | 60 fps at 1440 by 900, under 300,000 triangles, under 150 draw calls, logged to console |
| P2 Content layer | All of section 2, 8 and 9 as typed constants; right panel with cards, trade-off and sources drawer | Build fails when a `demonstrated` card has no fact ID. No string in a component file. All ten panels render. |
| P3 Focus and cutaway | Module focus state, housing fade, clipping plane, internals for M01 to M09, part callouts | Every module opens within 900 ms, stays under 500,000 triangles, and every part callout resolves to content |
| P4 Swap and cassettes | Swap timeline, cassette drawer, available and roadmap shelves, contract enforcement | A roadmap cassette cannot be loaded. Switching to `resolution: 'element'` greys M06 and previews the 53-second cycle. |
| P5 Run engine | Timeline, nine stages, particle streams, three loops, ledger, event log, transport | Scrub determinism test passes. Ledger closes to 0.01. Breakthrough and all four cuts fire at the times in section 7. |
| P6 Fallback and access | SVG schematic, keyboard map, ARIA live region, reduced motion, mobile bottom sheet | Full keyboard traversal with no trap. Automated accessibility check clean. Schematic has content parity. 30 fps on a mid-range phone. |
| P7 Polish | Exploded view refinement, cinematic idle, help overlay, copy pass | Copy rules audit passes. No forbidden claim from section 2. No placeholder content anywhere, including comments. |

### Determinism test, written first

Before phase 5 begins, write this test. Run the clock forward to an arbitrary time `t`, capture a serialised snapshot of all animated state, reset, run forward past `t` and scrub back to `t`, capture again, assert deep equality. If this test does not exist, the run engine will drift and nobody will notice until a demo.

### Definition of done

- Every claim on screen traces to a fact ID or is badged as design intent.
- Every module has a visible, non-collapsible trade-off.
- The ledger closes and says so.
- The demo works with WebGL disabled, with JavaScript animations reduced, on a phone, and offline.
- Nothing in the interface asserts a cost, a throughput or a result for this platform.

### Open items for the author, not the builder

These need a human decision and are deliberately left out of the content pack. The builder should leave the current defaults in place and flag them in the build log.

1. Whether the demo opens with solubilization bypassed, presenting the system as leachate-in, or with bioleach running.
2. Which feedstock is the default on load. Currently the selector defaults to the first entry.
3. Whether to name the platform in the top bar or leave it generic.
4. Whether to include a contact or follow-up affordance, which would be the only interactive element with an external destination.
