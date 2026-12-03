import { FEEDSTOCKS } from './feedstocks';
import type { ModuleSpec } from './types';

/**
 * The module content pack (spec section 8), verbatim. Card strengths are as
 * assigned there: `demonstrated` cards carry their fact ID, `design-intent`
 * cards deliberately carry none. Every module has exactly one trade-off.
 *
 * `comparison` feeds the two-row strip under the cards. It is qualitative on
 * purpose (no numbers, no ticks, labelled relative and illustrative) and each
 * one restates a direction already given by that module's own cards.
 */
export const MODULES: readonly ModuleSpec[] = [
  {
    id: 'M01',
    name: 'Intake and prep',
    bayIndex: 0,
    does:
      'Receives feedstock, reduces it to a consistent size, makes up a slurry at a set solids loading, and pulls a representative sample. That sample defines the recipe for everything downstream.',
    replaces: 'Manual sampling and batch charging at the head of a conventional hydrometallurgical circuit.',
    internals: [
      { id: 'hopper', name: 'Feed hopper with sight glass', note: 'Material falls through the hopper.' },
      { id: 'airlock', name: 'Rotary airlock valve', note: null },
      { id: 'rolls', name: 'Paired crushing rolls', note: 'Rolls counter-rotate.' },
      { id: 'screw', name: 'Screw conveyor', note: null },
      { id: 'slurry', name: 'Slurry vessel with pitched-blade impeller', note: 'Makes up a slurry at a set solids loading.' },
      {
        id: 'sampler',
        name: 'Autosampler carousel with numbered vials',
        note: 'The carousel indexes one position and a vial fills.',
      },
    ],
    animationNotes:
      'Material falls through the hopper, rolls counter-rotate, impeller turns, the carousel indexes one position and a vial fills.',
    cards: [
      {
        axis: 'better',
        strength: 'design-intent',
        claim: 'One intake geometry accepts solids, slurry or liquor, so a new feedstock does not need a new front end.',
        factId: null,
      },
      {
        axis: 'faster',
        strength: 'design-intent',
        claim:
          'Sampling at intake generates the recipe automatically, so the circuit is not tuned by hand at each changeover.',
        factId: null,
      },
    ],
    tradeOff: {
      statement:
        'Representative sampling of a heterogeneous solid is genuinely hard. A bad sample produces a confidently wrong recipe, and nothing downstream will catch it.',
      factIds: [],
    },
    controls: [
      {
        kind: 'select',
        id: 'feedstock',
        label: 'Feedstock',
        options: FEEDSTOCKS.map((f) => f.id),
        optionLabels: FEEDSTOCKS.map((f) => f.label),
        defaultValue: FEEDSTOCKS[0].id,
      },
    ],
    readouts: [
      { id: 'solids-loading', label: 'Solids loading', unit: '%' },
      { id: 'sample-index', label: 'Sample index', unit: null },
      { id: 'feed-composition', label: 'Feed composition', unit: null },
    ],
    variants: [
      { id: 'solids-hopper', label: 'Solids hopper', bypassesModule: false },
      { id: 'liquid-tote', label: 'Liquid tote', bypassesModule: false },
      { id: 'drum', label: 'Drum', bypassesModule: false },
    ],
    comparison: { label: 'Hand tuning at changeover', conventional: 0.8, module: 0.3 },
  },
  {
    id: 'M02',
    name: 'Solubilization',
    bayIndex: 1,
    does:
      'Takes rare earths out of the solid and into solution. Swaps between a biolixiviant generated on site and conventional acid leaching.',
    replaces: 'Mineral acid leaching in stirred tanks.',
    internals: [
      { id: 'bioreactor', name: 'Bioreactor with sparger and baffles', note: 'Sparger bubbles rise.' },
      { id: 'dosing', name: 'Carbon-source dosing pump', note: null },
      { id: 'leach', name: 'Leach vessel with impeller', note: 'Impeller turns, solid particle count falls as material dissolves.' },
      { id: 'hx', name: 'Heat exchanger coil', note: null },
      { id: 'ph', name: 'pH probe array', note: 'pH readout drifts down.' },
    ],
    animationNotes: 'Sparger bubbles rise, impeller turns, solid particle count falls as material dissolves, pH readout drifts down.',
    cards: [
      {
        axis: 'better',
        strength: 'demonstrated',
        claim: 'Deleting the pstS gene yields a more acidic biolixiviant and raises bioleaching by up to 30%.',
        factId: 'F21',
      },
      {
        axis: 'better',
        strength: 'demonstrated',
        claim:
          'A genome-scale screen found 89 genes important for rare-earth bioleaching, and eight validated strains improved extraction by up to 111%.',
        factId: 'F22',
      },
      {
        axis: 'cleaner',
        strength: 'design-intent',
        claim:
          'A biolixiviant in place of concentrated mineral acid cuts the acid inventory and the neutralisation load at the back end.',
        factId: null,
      },
    ],
    tradeOff: {
      statement:
        'Optimized bioleaching of spent catalyst reached 51% continuous and glucose was 44% of process cost (F19, F20). Half recovery on a sugar-dominated cost base is not yet competitive with acid, which is why this module is swappable.',
      factIds: ['F19', 'F20'],
    },
    controls: [
      { kind: 'select', id: 'variant', label: 'Variant', defaultValue: 'bioleach' },
      {
        kind: 'select',
        id: 'carbon-source',
        label: 'Carbon source',
        options: ['glucose', 'waste-carbon'],
        optionLabels: ['Glucose', 'Waste carbon'],
        defaultValue: 'glucose',
      },
    ],
    readouts: [
      { id: 'ph', label: 'pH', unit: null },
      { id: 'leach-recovery', label: 'Modelled leach recovery', unit: '%' },
      { id: 'residence-time', label: 'Residence time', unit: 'h' },
    ],
    variants: [
      { id: 'bioleach', label: 'Bioleach', bypassesModule: false },
      { id: 'organic-acid', label: 'Organic acid', bypassesModule: false },
      { id: 'mineral-acid', label: 'Mineral acid', bypassesModule: false },
      { id: 'bypass', label: 'Bypass', bypassesModule: true },
    ],
    comparison: { label: 'Acid inventory', conventional: 0.85, module: 0.35 },
  },
  {
    id: 'M03',
    name: 'Clarify and guard',
    bayIndex: 2,
    does:
      'Removes solids and trims chemistry so the cassette never sees what would foul it. A sacrificial guard bed strips iron, aluminium and organics ahead of the expensive stage.',
    replaces: 'Thickeners, clarifiers and filter presses upstream of solvent extraction.',
    internals: [
      { id: 'lamella', name: 'Lamella clarifier plates', note: 'Solids accumulate in the cone.' },
      { id: 'crossflow', name: 'Crossflow filter cartridge stack', note: null },
      { id: 'mixer', name: 'Inline static mixer', note: null },
      { id: 'dosing', name: 'Reagent dosing skid', note: null },
      {
        id: 'guard',
        name: 'Guard column with a visible packed bed',
        note: 'The guard bed darkens front to back as it loads, the differential pressure gauge climbs.',
      },
    ],
    animationNotes:
      'Solids accumulate in the cone, the guard bed darkens front to back as it loads, the differential pressure gauge climbs.',
    cards: [
      {
        axis: 'cheaper',
        strength: 'design-intent',
        claim:
          'A cheap sacrificial bed absorbs the fouling load that would otherwise shorten cassette life, trading a consumable against a capital asset.',
        factId: null,
      },
      {
        axis: 'faster',
        strength: 'design-intent',
        claim: 'Differential pressure is the change-out trigger, so the bed is replaced on condition rather than on a calendar.',
        factId: null,
      },
    ],
    tradeOff: {
      statement:
        'Every gram of rare earth that adsorbs on the guard bed is lost yield. Guard chemistry has to reject iron and aluminium without taking rare earths with it.',
      factIds: [],
    },
    controls: [
      {
        kind: 'slider',
        id: 'guard-loading',
        label: 'Guard bed loading',
        min: 0,
        max: 100,
        step: 1,
        unit: '%',
        defaultValue: 50,
      },
      { kind: 'select', id: 'variant', label: 'Filter type', defaultValue: 'filter-press' },
    ],
    readouts: [
      { id: 'dp', label: 'Differential pressure', unit: 'bar' },
      { id: 'guard-saturation', label: 'Guard bed saturation', unit: '%' },
      { id: 'turbidity', label: 'Turbidity out', unit: 'NTU' },
    ],
    variants: [
      { id: 'filter-press', label: 'Filter press', bypassesModule: false },
      { id: 'centrifuge', label: 'Centrifuge', bypassesModule: false },
      { id: 'crossflow', label: 'Crossflow', bypassesModule: false },
    ],
    comparison: { label: 'Fouling load reaching capture', conventional: 0.75, module: 0.3 },
  },
  {
    id: 'M04',
    name: 'Cassette bay',
    bayIndex: 3,
    does:
      'The core capture step. Rare earths bind to an immobilized biomolecule while everything else passes through. Four hot-swap slots run lead-lag so loading never stops.',
    replaces:
      'The extraction section of a solvent extraction cascade: mixer-settlers running an organophosphate extractant in kerosene.',
    internals: [
      {
        id: 'carousel',
        name: 'Four column housings on a rotary carousel',
        note: 'The carousel indexes and the lag column becomes lead.',
      },
      {
        id: 'columns',
        name: 'Transparent columns showing the packed bed',
        note: 'The loading front travels down the lead bed.',
      },
      { id: 'connects', name: 'Inlet and outlet quick-connects', note: null },
      { id: 'rfid', name: 'RFID reader ring per slot', note: null },
      { id: 'frits', name: 'Bed-support frits', note: null },
      { id: 'uv', name: 'UV flow cell on each outlet', note: 'Breakthrough turns the outlet flow cell green.' },
    ],
    animationNotes:
      'The loading front travels down the lead bed, breakthrough turns the outlet flow cell green, the carousel indexes and the lag column becomes lead.',
    cards: [
      {
        axis: 'better',
        strength: 'demonstrated',
        claim: 'Lanmodulin selects rare earths over non-rare-earth metals by roughly 100-million-fold, measured against calcium.',
        factId: 'F1',
      },
      {
        axis: 'cleaner',
        strength: 'demonstrated',
        claim: 'The chemistry is all-aqueous and binds at low pH, with no kerosene and no organophosphate inventory.',
        factId: 'F4',
      },
      {
        axis: 'better',
        strength: 'demonstrated',
        claim: 'A leachate at 0.043 mol% rare earths was split into heavy and light fractions at 88 mol% purity in a single column run.',
        factId: 'F5',
      },
      {
        axis: 'cheaper',
        strength: 'design-intent',
        claim: 'Bed volume is set by capacity and cycle time together, so halving cycle time is worth as much as doubling capacity.',
        factId: null,
      },
    ],
    tradeOff: {
      statement:
        'Published column work runs at about 100 mL of resin (F15) and economics need thousands of reuse cycles (F16). Scale and durability are both unproven at the size this platform targets, and this is the single largest technical risk in the design.',
      factIds: ['F15', 'F16'],
    },
    controls: [
      { kind: 'select', id: 'cassette', label: 'Cassette', defaultValue: 'CAS-G1' },
      { kind: 'select', id: 'variant', label: 'Format', defaultValue: 'bead' },
      { kind: 'toggle', id: 'lead-lag', label: 'Lead-lag', defaultValue: true },
    ],
    readouts: [
      { id: 'bed-saturation', label: 'Bed saturation', unit: '%' },
      { id: 'cassette-cycles', label: 'Cycles on this cassette', unit: null },
      { id: 'breakthrough-countdown', label: 'Breakthrough countdown', unit: 's' },
    ],
    variants: [
      { id: 'bead', label: 'Bead resin', bypassesModule: false },
      { id: 'membrane', label: 'Membrane', bypassesModule: false },
      { id: 'monolith', label: 'Monolith', bypassesModule: false },
      { id: 'whole-cell', label: 'Whole-cell', bypassesModule: false },
    ],
    comparison: { label: 'Organic solvent inventory', conventional: 0.9, module: 0.06 },
  },
  {
    id: 'M05',
    name: 'Wash',
    bayIndex: 4,
    does:
      'Displaces weakly bound non-rare-earth ions without unbinding the rare earths. Wash stringency sets the purity-against-yield trade directly.',
    replaces: 'Scrub stages in a solvent extraction cascade.',
    internals: [
      { id: 'reservoir', name: 'Wash reservoir', note: null },
      { id: 'pump', name: 'Proportioning pump', note: null },
      { id: 'mixer', name: 'Static mixer', note: null },
      { id: 'conductivity', name: 'Conductivity cell', note: 'A conductivity trace falls and plateaus.' },
      {
        id: 'diverter',
        name: 'Three-way diverter to raffinate',
        note: 'The diverter switches when the plateau is reached.',
      },
    ],
    animationNotes:
      'Grey impurity particles detach and exit, a conductivity trace falls and plateaus, the diverter switches when the plateau is reached.',
    cards: [
      {
        axis: 'faster',
        strength: 'design-intent',
        claim: 'The conductivity plateau ends the wash automatically, instead of a fixed volume timed by the operator.',
        factId: null,
      },
      {
        axis: 'cleaner',
        strength: 'design-intent',
        claim: 'Wash is water and a mild salt, not a loaded organic scrub stream that has to be stripped later.',
        factId: null,
      },
    ],
    tradeOff: {
      statement:
        'Over-washing costs yield and under-washing costs purity, and the optimum moves with every feedstock. No single setting is right for all feeds.',
      factIds: [],
    },
    controls: [
      { kind: 'slider', id: 'stringency', label: 'Stringency', min: 1, max: 3, step: 1, defaultValue: 2 },
    ],
    readouts: [
      { id: 'conductivity', label: 'Conductivity', unit: 'mS/cm' },
      { id: 'impurity-rejected', label: 'Impurity rejected', unit: '%' },
      { id: 're-lost', label: 'Rare earth lost to wash', unit: '%' },
    ],
    variants: [
      { id: 'low', label: 'Low stringency', bypassesModule: false },
      { id: 'medium', label: 'Medium stringency', bypassesModule: false },
      { id: 'high', label: 'High stringency', bypassesModule: false },
    ],
    comparison: { label: 'Organic scrub stream to strip', conventional: 0.8, module: 0.1 },
  },
  {
    id: 'M06',
    name: 'Fractionation',
    bayIndex: 5,
    does:
      'Splits the bound rare-earth pool into element or group fractions using a programmable gradient. This is where separation actually happens.',
    replaces: 'The bank of mixer-settler stages a solvent extraction plant uses to separate adjacent lanthanides.',
    internals: [
      { id: 'reservoirs', name: 'Three reagent reservoirs', note: null },
      { id: 'gradient-valve', name: 'Gradient proportioning valve', note: 'The gradient profile draws live on a small chart.' },
      {
        id: 'collector',
        name: 'Chilled fraction collector carousel with numbered receivers',
        note: 'The collector indexes at each cut and receivers fill.',
      },
      { id: 'uvvis', name: 'Inline UV-vis flow cell', note: null },
      { id: 'diverter', name: 'Fraction diverter', note: null },
      { id: 'column', name: 'Elution column', note: 'Coloured bands separate down the column.' },
    ],
    animationNotes:
      'The gradient profile draws live on a small chart, coloured bands separate down the column, the collector indexes at each cut and receivers fill.',
    cards: [
      {
        axis: 'faster',
        strength: 'demonstrated',
        claim: 'Immobilized Hans-LanM(R100K) separated a 95:5 Nd/Dy mixture to better than 98% individual purity in one column stage.',
        factId: 'F7',
      },
      {
        axis: 'better',
        strength: 'demonstrated',
        claim:
          'An LLNL desorption method separated 87% of an equimolar Sm-Gd-Dy-Y feed into individual elements at 96% purity or better, in one adsorption-desorption cycle.',
        factId: 'F10',
      },
      {
        axis: 'better',
        strength: 'demonstrated',
        claim: 'One lanmodulin ortholog achieved a single-stage La/Pr separation at better than 99.9 mol% purity with 83% yield.',
        factId: 'F13',
      },
      {
        axis: 'cheaper',
        strength: 'design-intent',
        claim: 'The separation is a recipe, so improving it is a software release rather than added mixer-settler stages.',
        factId: null,
      },
    ],
    tradeOff: {
      statement:
        'Mex-LanM has similar affinity from Ce through Eu, which limits resolution across the light rare earths (F14). Not every adjacent pair separates in a single stage, and the ones that do not still need a second pass.',
      factIds: ['F14'],
    },
    controls: [
      { kind: 'editor', id: 'cuts', label: 'Number of cuts', min: 1, max: 6, step: 1, defaultValue: 4 },
      { kind: 'select', id: 'variant', label: 'Reagent', defaultValue: 'stepped-malonate' },
      {
        kind: 'slider',
        id: 'purity-target',
        label: 'Target cut purity',
        min: 90,
        max: 99.9,
        step: 0.1,
        unit: '%',
        defaultValue: 99,
      },
    ],
    readouts: [
      { id: 'gradient-strength', label: 'Gradient strength', unit: null },
      { id: 'cut-index', label: 'Cut index', unit: null },
      { id: 'fraction-purity', label: 'Modelled per-fraction purity', unit: '%' },
    ],
    variants: [
      { id: 'stepped-malonate', label: 'Stepped malonate', bypassesModule: false },
      { id: 'linear-citrate', label: 'Linear citrate', bypassesModule: false },
      { id: 'ph-step', label: 'pH step', bypassesModule: false },
    ],
    comparison: { label: 'Stages added to improve a separation', conventional: 0.85, module: 0.2 },
  },
  {
    id: 'M07',
    name: 'Product finish',
    bayIndex: 6,
    does:
      'Converts purified solution into the form a customer buys, by precipitation and calcination, or ships it as solution.',
    replaces:
      'Oxalate precipitation and calcination at the tail of a conventional refinery. Largely unchanged, which is deliberate.',
    internals: [
      { id: 'vessel', name: 'Stirred precipitation vessel', note: 'Haze forms in the vessel.' },
      { id: 'filter', name: 'Filter', note: 'Filter cake builds.' },
      { id: 'calciner', name: 'Small rotary calciner with a visible heated zone', note: 'The calciner glows and rotates.' },
      { id: 'canister', name: 'Product canister station', note: 'A canister fills with oxide powder.' },
    ],
    animationNotes: 'Haze forms in the vessel, filter cake builds, the calciner glows and rotates, a canister fills with oxide powder.',
    cards: [
      {
        axis: 'better',
        strength: 'design-intent',
        claim:
          'Because the feed here is already purified, finishing stays conventional and can be qualified against specifications customers already use.',
        factId: null,
      },
      {
        axis: 'faster',
        strength: 'design-intent',
        claim: 'Shipping purified solution to a converter skips finishing entirely when the customer prefers it.',
        factId: null,
      },
    ],
    tradeOff: {
      statement:
        'Co-precipitation at the last step can undo separation achieved upstream. Purity is only verified after finishing, so a fault here costs the whole batch.',
      factIds: [],
    },
    controls: [{ kind: 'select', id: 'variant', label: 'Product form', defaultValue: 'oxalate' }],
    readouts: [
      { id: 'product-mass', label: 'Product mass', unit: 'units' },
      { id: 'assay-purity', label: 'Modelled assay purity', unit: '%' },
    ],
    variants: [
      { id: 'oxalate', label: 'Oxalate to oxide', bypassesModule: false },
      { id: 'carbonate', label: 'Carbonate to oxide', bypassesModule: false },
      { id: 'solution', label: 'Solution', bypassesModule: false },
    ],
    comparison: { label: 'Change from customer-qualified practice', conventional: 0.5, module: 0.5 },
  },
  {
    id: 'M08',
    name: 'Regeneration and CIP',
    bayIndex: 7,
    does:
      'Strips residual metals, restores binding capacity, sanitizes the cassette and logs the cycle. Cassette life is the number this module exists to protect.',
    replaces: 'Organic phase regeneration and crud removal in a solvent extraction circuit.',
    internals: [
      { id: 'tanks', name: 'Regeneration reagent tanks', note: null },
      { id: 'pump', name: 'Recirculation pump loop', note: 'Reverse flow through the bed.' },
      { id: 'spray', name: 'CIP spray head', note: null },
      { id: 'capacity', name: 'Capacity-test flow cell', note: 'One new point plotted on a capacity-fade curve.' },
      { id: 'counter', name: 'Cycle-count display', note: 'The counter increments.' },
    ],
    animationNotes:
      'Reverse flow through the bed, colour returning to unloaded, the counter incrementing, one new point plotted on a capacity-fade curve.',
    cards: [
      {
        axis: 'cleaner',
        strength: 'demonstrated',
        claim:
          'Lanmodulin stays stable to about 95 °C and down to pH 2.5, so regeneration can be aggressive without destroying the binder.',
        factId: 'F3',
      },
      {
        axis: 'better',
        strength: 'demonstrated',
        claim: 'Immobilized lanmodulin has shown stability across many low-pH adsorption and desorption cycles.',
        factId: 'F4',
      },
      {
        axis: 'cheaper',
        strength: 'design-intent',
        claim: 'Capacity is measured every cycle, so a cassette is retired on measured fade rather than on a fixed schedule.',
        factId: null,
      },
    ],
    tradeOff: {
      statement:
        'Fouling and chemical regeneration demands are a known limit on reuse of immobilized-protein columns (F18), while economics require thousands of cycles (F16) and some low-cost formats have shown ten (F17). That gap is the business case.',
      factIds: ['F18', 'F16', 'F17'],
    },
    controls: [
      {
        kind: 'slider',
        id: 'regen-aggressiveness',
        label: 'Regeneration aggressiveness',
        min: 0,
        max: 100,
        step: 1,
        defaultValue: 50,
      },
    ],
    readouts: [
      { id: 'cycles-completed', label: 'Cycles completed', unit: null },
      { id: 'capacity-retained', label: 'Capacity retained', unit: '%' },
      { id: 'cycles-remaining', label: 'Modelled cycles remaining', unit: null },
    ],
    variants: [
      { id: 'in-place', label: 'In-place', bypassesModule: false },
      { id: 'cassette-exchange', label: 'Cassette exchange', bypassesModule: false },
    ],
    comparison: { label: 'Retirement on a fixed schedule', conventional: 0.8, module: 0.25 },
  },
  {
    id: 'M09',
    name: 'Raffinate loop',
    bayIndex: 8,
    does: 'Assays the depleted stream, routes it to a second pass or to exit, and recovers reagent and water back into the circuit.',
    replaces: 'Raffinate neutralisation and discharge, plus purchase of make-up reagent.',
    internals: [
      { id: 'assay', name: 'Assay flow cell', note: null },
      {
        id: 'membrane',
        name: 'Nanofiltration stack or electrodialysis cell by variant',
        note: 'The membrane stack shows a permeate and retentate split.',
      },
      { id: 'hold', name: 'Reagent hold tank', note: null },
      { id: 'valve', name: 'Three-way routing valve', note: 'The valve swings, the recycle path lights up.' },
      { id: 'meter', name: 'Discharge meter', note: null },
    ],
    animationNotes: 'The valve swings, the recycle path lights up, the membrane stack shows a permeate and retentate split.',
    cards: [
      {
        axis: 'cleaner',
        strength: 'design-intent',
        claim: 'Recovering the elution chelator keeps it out of the discharge, where it would become a salt-waste liability.',
        factId: null,
      },
      {
        axis: 'cheaper',
        strength: 'design-intent',
        claim: 'A second pass on the raffinate is a scheduling decision, not a plant modification.',
        factId: null,
      },
    ],
    tradeOff: {
      statement:
        'Reagent recovery carries its own energy and membrane cost. Below some recycle fraction it is cheaper to buy fresh reagent and pay for disposal, and where that crossover sits is unknown.',
      factIds: [],
    },
    controls: [
      {
        kind: 'select',
        id: 'routing',
        label: 'Routing',
        options: ['discharge', 'second-pass'],
        optionLabels: ['Discharge', 'Second pass'],
        defaultValue: 'discharge',
      },
      { kind: 'select', id: 'variant', label: 'Recovery method', defaultValue: 'nanofiltration' },
    ],
    readouts: [
      { id: 'residual-re', label: 'Residual rare earth in raffinate', unit: 'units' },
      { id: 'reagent-recovered', label: 'Reagent recovered', unit: '%' },
      { id: 'water-recycled', label: 'Water recycled', unit: '%' },
    ],
    variants: [
      { id: 'nanofiltration', label: 'Nanofiltration', bypassesModule: false },
      { id: 'electrodialysis', label: 'Electrodialysis', bypassesModule: false },
      { id: 'none', label: 'None', bypassesModule: false },
    ],
    comparison: { label: 'Chelator sent to discharge', conventional: 0.8, module: 0.25 },
  },
  {
    id: 'M10',
    name: 'Control plane',
    bayIndex: null,
    does:
      'Profiles the feed, generates the recipe, watches every sensor, closes the mass balance and keeps the cassette registry. It is the part that makes the machine improve without new hardware.',
    replaces: 'Delayed laboratory assay and manual process adjustment.',
    internals: [],
    animationNotes:
      'Sensor tiles update each tick, the recipe graph highlights the active stage, the mass balance indicator flips green when it closes.',
    cards: [
      {
        axis: 'faster',
        strength: 'design-intent',
        claim: 'Fraction cuts are triggered by inline measurement rather than a laboratory result that arrives hours later.',
        factId: null,
      },
      {
        axis: 'better',
        strength: 'design-intent',
        claim:
          'Every cassette carries a manifest, so adding a newly discovered binder is a catalogue entry rather than a process redesign.',
        factId: null,
      },
      {
        axis: 'cheaper',
        strength: 'design-intent',
        claim: 'Separation performance improves through recipe releases on installed hardware.',
        factId: null,
      },
    ],
    tradeOff: {
      statement:
        'Cuts made on stale or drifting sensor data are worse than no automation at all. Inline calibration is the dependency everything else here rests on.',
      factIds: [],
    },
    controls: [{ kind: 'toggle', id: 'sensor-overlays', label: 'Sensor overlays', defaultValue: false }],
    readouts: [
      { id: 'active-stage', label: 'Active stage', unit: null },
      { id: 'balance-status', label: 'Mass balance status', unit: null },
      { id: 'registry-summary', label: 'Registry summary', unit: null },
    ],
    variants: [],
    comparison: { label: 'Wait for a laboratory result', conventional: 0.85, module: 0.15 },
  },
];

const BY_ID = new Map<string, ModuleSpec>(MODULES.map((m) => [m.id, m]));

export function getModule(id: string): ModuleSpec {
  const m = BY_ID.get(id);
  if (!m) throw new Error(`[ree-demo] unknown module ${id}`);
  return m;
}

/** The nine physical bays in flow order (M10 has no bay). */
export const BAY_MODULES: readonly ModuleSpec[] = MODULES.filter((m) => m.bayIndex !== null);
