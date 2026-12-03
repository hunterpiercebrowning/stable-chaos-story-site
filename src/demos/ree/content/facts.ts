import type { Fact, FactId } from './types';

/**
 * The locked domain facts (spec section 2). These are the only scientific
 * facts the demo may display, copied verbatim. Every one is other groups'
 * benchtop work and is attributed on screen wherever it appears.
 */
export const FACTS: readonly Fact[] = [
  {
    id: 'F1',
    statement: 'Lanmodulin selects rare earths over non-rare-earth metals by roughly 100-million-fold, measured against calcium',
    sourceName: 'LLNL IPO',
    sourceUrl: 'https://ipo.llnl.gov/portfolios/life-sciences-biotech-healthcare/maximizing-rare-earth-element-separation-lanmodulin',
  },
  {
    id: 'F2',
    statement: 'Each lanmodulin molecule coordinates about three rare-earth ions, across four EF-hand motifs',
    sourceName: 'PMC',
    sourceUrl: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13135379/',
  },
  {
    id: 'F3',
    statement: 'Lanmodulin stays stable to about 95 °C and down to pH 2.5',
    sourceName: 'PMC',
    sourceUrl: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13135379/',
  },
  {
    id: 'F4',
    statement: 'Lanmodulin is fixed to porous supports by thiol-maleimide chemistry, keeping low-pH binding and stability across many adsorption and desorption cycles',
    sourceName: 'ACS Central Science',
    sourceUrl: 'https://pubs.acs.org/doi/abs/10.1021/acscentsci.1c00724',
  },
  {
    id: 'F5',
    statement: 'A leachate containing 0.043 mol% rare earths was split into separate heavy and light fractions at 88 mol% purity in a single column run, using about 90% of column capacity',
    sourceName: 'ACS Central Science',
    sourceUrl: 'https://pubs.acs.org/doi/abs/10.1021/acscentsci.1c00724',
  },
  {
    id: 'F6',
    statement: 'Adsorbed rare earths were desorbed at better than 90% efficiency',
    sourceName: 'ACS Central Science',
    sourceUrl: 'https://pubs.acs.org/doi/abs/10.1021/acscentsci.1c00724',
  },
  {
    id: 'F7',
    statement: 'Immobilized Hans-LanM(R100K) separated a 95:5 Nd/Dy mixture to better than 98% individual purity in one column stage',
    sourceName: 'Nature, 2023',
    sourceUrl: 'https://pubmed.ncbi.nlm.nih.gov/37259003',
  },
  {
    id: 'F8',
    statement: 'That desorption used three stepped malonate concentrations followed by pH 1.5 hydrochloric acid',
    sourceName: 'Nature, 2023',
    sourceUrl: 'https://pubmed.ncbi.nlm.nih.gov/37259003',
  },
  {
    id: 'F9',
    statement: 'Hans-LanM binds Nd about 30-fold more tightly than Dy; Mex-LanM reached only 50% Dy purity in a first stage',
    sourceName: 'Ames CMI',
    sourceUrl: 'https://www.ameslab.gov/cmi/research-highlights/harnessing-a-new-protein-for-enhanced-ree-separation',
  },
  {
    id: 'F10',
    statement: 'An LLNL desorption method took an equimolar Sm-Gd-Dy-Y mixture and separated 87% of the feed into individual elements at 96% purity or better, in one adsorption-desorption cycle',
    sourceName: 'LLNL IPO',
    sourceUrl: 'https://ipo.llnl.gov/portfolios/life-sciences-biotech-healthcare/maximizing-rare-earth-element-separation-lanmodulin',
  },
  {
    id: 'F11',
    statement: 'Per element in that run: Y 98.3% purity at 96.8% yield; Dy 98.6% at 76.1%; Gd 98.8% at 80.1%; Sm 99.6% at 94.5%',
    sourceName: 'LLNL IPO',
    sourceUrl: 'https://ipo.llnl.gov/portfolios/life-sciences-biotech-healthcare/maximizing-rare-earth-element-separation-lanmodulin',
  },
  {
    id: 'F12',
    statement: 'A 2026 screen of 621 lanmodulin orthologs against 15 rare earths found eight distinct selectivity profiles',
    sourceName: 'Nature Chemical Biology',
    sourceUrl: 'https://www.nature.com/articles/s41589-026-02176-3',
  },
  {
    id: 'F13',
    statement: 'One ortholog achieved a single-stage La/Pr separation at better than 99.9 mol% purity with 83% yield',
    sourceName: 'OSTI',
    sourceUrl: 'https://www.osti.gov/pages/biblio/3031094-family-portrait-lanmodulin-selectivity-enhanced-rare-earth-separations',
  },
  {
    id: 'F14',
    statement: 'Mex-LanM has similar affinity from Ce through Eu, which limits resolution across the light rare earths',
    sourceName: 'Nature Chemical Biology',
    sourceUrl: 'https://www.nature.com/articles/s41589-026-02176-3',
  },
  {
    id: 'F15',
    statement: 'Published column work currently runs at up to about 100 mL of resin',
    sourceName: 'LLNL S&TR',
    sourceUrl: 'https://str.llnl.gov/past-issues/aprilmay-2024/advancing-rare-earth-biomining-secure-supply',
  },
  {
    id: 'F16',
    statement: 'Economic feasibility requires the resin to be reusable for thousands of cycles',
    sourceName: 'LLNL S&TR',
    sourceUrl: 'https://str.llnl.gov/past-issues/aprilmay-2024/advancing-rare-earth-biomining-secure-supply',
  },
  {
    id: 'F17',
    statement: 'Freeze-dried E. coli displaying lanmodulin on its surface needs no protein purification or immobilization chemistry; that material held up over ten bind-and-release cycles',
    sourceName: 'PMC',
    sourceUrl: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13135379/',
  },
  {
    id: 'F18',
    statement: 'Known limits of immobilized-protein columns are diffusion and surface-access constraints on scale, and fouling plus chemical regeneration demands on reuse',
    sourceName: 'bioRxiv',
    sourceUrl: 'https://www.biorxiv.org/content/10.64898/2025.12.22.696036.full.pdf',
  },
  {
    id: 'F19',
    statement: 'Optimized Gluconobacter oxydans bioleaching of spent fluid catalytic cracking catalyst reached 56% efficiency in batch and 51% continuous',
    sourceName: 'ACS Sustainable Chem. Eng.',
    sourceUrl: 'https://pubs.acs.org/doi/10.1021/acssuschemeng.7b02771',
  },
  {
    id: 'F20',
    statement: 'Glucose was 44% of total bioleach process cost, and the modelled plant was profitable on a small margin',
    sourceName: 'ACS Sustainable Chem. Eng.',
    sourceUrl: 'https://pubs.acs.org/doi/10.1021/acssuschemeng.7b02771',
  },
  {
    id: 'F21',
    statement: 'Deleting the pstS gene yields a more acidic biolixiviant and raises bioleaching by up to 30%',
    sourceName: 'Communications Biology',
    sourceUrl: 'https://www.nature.com/articles/s42003-025-08109-5',
  },
  {
    id: 'F22',
    statement: 'A genome-scale screen found 89 genes important for rare-earth bioleaching; eight validated strains improved extraction by up to 111%',
    sourceName: 'Communications Biology',
    sourceUrl: 'https://www.nature.com/articles/s42003-025-08061-4',
  },
];

const BY_ID = new Map<string, Fact>(FACTS.map((f) => [f.id, f]));

export function getFact(id: FactId): Fact | undefined {
  return BY_ID.get(id);
}

export function hasFact(id: string): id is FactId {
  return BY_ID.has(id);
}
