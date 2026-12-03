import { useEffect, type ReactNode } from 'react';
import { VISION_SECTIONS, sectionLabel } from './sections';
import { useActiveSection } from './useActiveSection';
import './vision.css';

const LOGO = '/assets/logos/sc-logo-color.png';

/** The numbered sections, i.e. everything but the overview. */
const NUMBERED = VISION_SECTIONS.filter((s) => s.number);

/** Tiles with a tone get the filled background; only the matrix tells the tones apart. */
type Tone = 'mint' | 'lime' | 'peach' | 'pale';

/** One diagram tile: a bold title and, optionally, a smaller line or lines under it. */
function Cell({ title, tone, children }: { title: string; tone?: Tone; children?: ReactNode }) {
  return (
    <div className={tone ? `vcell ${tone}` : 'vcell'}>
      <strong>{title}</strong>
      {children ? <span>{children}</span> : null}
    </div>
  );
}

function DownArrow() {
  return (
    <div className="varrow" aria-hidden="true">
      ↓
    </div>
  );
}

/** Section heading: `01 / Our Perspective`, from the shared catalogue. */
function Eyebrow({ id }: { id: string }) {
  const s = VISION_SECTIONS.find((x) => x.id === id);
  return <div className="eyebrow">{s ? `${s.number} / ${s.title}` : null}</div>;
}

/** A wrapping, centred row of short labels with a middle dot between neighbours. */
function InlineItems({ items, className }: { items: string[]; className?: string }) {
  return (
    <div className={className ? `compact-inline ${className}` : 'compact-inline'}>
      {items.map((item, i) => (
        <div className="inline-item" key={item}>
          {item}
          {i < items.length - 1 ? (
            <span className="sep" aria-hidden="true">
              {' ·'}
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}

/** The small uppercase line above a business name in the 2×2 matrix. */
function Status({ children }: { children: ReactNode }) {
  return <small className="status">{children}</small>;
}

/* ── "The compounding engine": four steps cycling around what compounds ── */

const ENGINE_COMPOUNDS = [
  'People and knowledge',
  'Capabilities and frontier insights',
  'Technology and intellectual property',
  'Relationships',
  'Capital',
];
const ENGINE_ARCS = [
  'M465 27 Q620 27 620 91',
  'M620 159 Q620 223 465 223',
  'M255 223 Q100 223 100 159',
  'M100 91 Q100 27 255 27',
];
const ENGINE_STEPS: { x: number; y: number; w: number; h: number; lines: string[] }[] = [
  { x: 255, y: 5, w: 210, h: 44, lines: ['Build & Operate'] },
  { x: 530, y: 91, w: 180, h: 68, lines: ['Develop &', 'Connect'] },
  { x: 255, y: 201, w: 210, h: 44, lines: ['Create Value'] },
  { x: 10, y: 91, w: 180, h: 68, lines: ['Reinvest &', 'Strengthen'] },
];
const ENGINE_LINE = 19;

function EngineDiagram() {
  return (
    <svg
      role="img"
      aria-label="Build and operate, develop and connect, create value, reinvest and strengthen; compounding shared resources"
      viewBox="0 0 720 250"
    >
      <defs>
        <marker id="compact-sc-arrow" markerWidth={7} markerHeight={7} refX={6} refY={3} orient="auto">
          <path d="M0 0 L6 3 L0 6Z" fill="#8f8f8f" />
        </marker>
      </defs>
      {ENGINE_ARCS.map((d) => (
        <path key={d} d={d} fill="none" stroke="#729983" strokeWidth={2.5} markerEnd="url(#compact-sc-arrow)" />
      ))}
      <rect x={210} y={54} width={300} height={142} rx={12} fill="#25382e" />
      <text x={360} y={77} fill="white" fontSize={17} fontWeight={650} textAnchor="middle">
        What We Compound
      </text>
      {ENGINE_COMPOUNDS.map((label, i) => (
        <text key={label} x={360} y={99} dy={i * ENGINE_LINE} fill="#eaeaea" fontSize={14} textAnchor="middle">
          {label}
        </text>
      ))}
      {ENGINE_STEPS.map(({ x, y, w, h, lines }) => (
        <g key={lines[0]}>
          <rect x={x} y={y} width={w} height={h} rx={8} fill="#25382e" />
          {lines.map((line, i) => (
            <text
              key={line}
              x={x + w / 2}
              y={y + h / 2 + 5 - ((lines.length - 1) * ENGINE_LINE) / 2 + i * ENGINE_LINE}
              fill="#ffffff"
              fontSize={16}
              fontWeight={650}
              textAnchor="middle"
            >
              {line}
            </text>
          ))}
        </g>
      ))}
    </svg>
  );
}

/* ── "Commercial applications of biology" map ── */

const BIO_GROUPS: { title: string; sectors: [name: string, examples: string][] }[] = [
  {
    title: 'Health and everyday life',
    sectors: [
      ['Healthcare & Pharmaceuticals', 'Therapeutics, vaccines, diagnostics'],
      ['Human Food & Beverage', 'Proteins, enzymes, ingredients'],
      ['Animal & Aquaculture Nutrition', 'Feed ingredients, probiotics'],
      ['Personal & Home Care', 'Cosmetic ingredients, cleaning enzymes'],
      ['Textiles & Apparel', 'Fibers, dyes, textile processing'],
    ],
  },
  {
    title: 'Materials and industry',
    sectors: [
      ['Construction & Infrastructure', 'Binders, composites, building materials'],
      ['Packaging & Paper', 'Barrier materials, biopolymers'],
      ['Chemical Manufacturing', 'Organic acids, solvents, chemical feedstocks'],
      ['Electronics & Semiconductors', 'Substrates, dielectrics, biosensors'],
      ['Mining & Mineral Processing', 'Metal recovery, bioleaching'],
    ],
  },
  {
    title: 'Transportation and security',
    sectors: [
      ['Automotive & Ground Transportation', 'Composites, lubricants, polymers'],
      ['Aerospace & Aviation', 'Lightweight materials, fuels'],
      ['Marine & Maritime', 'Coatings, lubricants, composites'],
      ['Defense & National Security', 'Protective materials, detection systems'],
    ],
  },
  {
    title: 'Resources and environment',
    sectors: [
      ['Agriculture', 'Biofertilizers, crop protection'],
      ['Energy & Utilities', 'Biofuels, biogas, water treatment'],
      ['Environmental & Waste Management', 'Bioremediation, waste treatment'],
    ],
  },
];

function BioMap() {
  return (
    <figure className="bio-map" aria-label="Commercial applications of biology across 17 markets">
      <div className="bio-hub">Biology as an Enabling Technology</div>
      <div className="bio-stem" />
      <div className="bio-branches">
        {BIO_GROUPS.map((group) => (
          <div className="bio-group" key={group.title}>
            <h4>{group.title}</h4>
            {group.sectors.map(([name, examples]) => (
              <div className="bio-sector" key={name}>
                <b>{name}</b>
                <span>{examples}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </figure>
  );
}

const INDUSTRIAL_FOCUS: [area: string, scope: string][] = [
  [
    'Advanced Materials',
    'Functional biomaterials, fibers, polymers, composites, and alternative material production.',
  ],
  ['Marine & Industrial Coatings', 'Protective coatings, surface treatments, and material performance.'],
  ['Construction & Infrastructure', 'Building materials, binders, additives, and infrastructure solutions.'],
  ['Defense & National Security', 'Specialized materials, protective solutions, and critical supply chains.'],
  [
    'Critical Minerals & Resource Recovery',
    'Biomining, bioseparation, selective metal recovery, rare earth elements, and mineral processing.',
  ],
];

/**
 * The gated home page: the single-scroll Vision & Strategy document. Light
 * theme, system font, document scrolling; `vision.css` scopes all of that to
 * this page through the `data-surface` attribute set below and the `.vision`
 * root class.
 */
export function VisionPage() {
  const active = useActiveSection();

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.surface = 'vision';
    // Set here, not in index.html, so the public gate page's title stays generic.
    const previousTitle = document.title;
    document.title = 'Stable Chaos | Vision & Strategy';
    return () => {
      document.title = previousTitle;
      delete root.dataset.surface;
    };
  }, []);

  return (
    <div className="vision">
      <aside>
        <img src={LOGO} alt="Stable Chaos" />
        <nav aria-label="Sections">
          {VISION_SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className={s.id === active ? 'active' : undefined}>
              {sectionLabel(s)}
            </a>
          ))}
        </nav>
      </aside>

      <main>
        <header id="home">
          <img className="hero-logo" src={LOGO} alt="Stable Chaos" />
          <h1>
            A collection
            <br />
            that compounds
          </h1>
          <p>
            We build complementary businesses around shared capabilities, proprietary technologies, and
            opportunities emerging in a changing world.
          </p>
          <p>Our perspective, philosophy, operating model, and long-term vision.</p>
          <h3>Contents</h3>
          <div className="contents">
            {NUMBERED.map((s) => (
              <a key={s.id} href={`#${s.id}`}>
                {sectionLabel(s)}
              </a>
            ))}
          </div>
        </header>

        <section id="s01">
          <Eyebrow id="s01" />
          <h2>A changing world</h2>
          <p>
            The rate and magnitude of change across technology, science, engineering, and the global
            economy warrant a fundamental review of what businesses we build and how we build, operate,
            and own them. Stable Chaos is our approach.
          </p>
          <figure className="native editorial-grid">
            <div className="vgrid n2">
              <Cell title="Artificial Intelligence & Automation">
                Changing the economics of work, business operations, and physical production.
              </Cell>
              <Cell title="Science & Engineering">
                Expanding possibilities for products, materials, and production methods.
              </Cell>
              <Cell title="Digital Dependency & Sovereignty">
                Greater control over systems, data, and information.
              </Cell>
              <Cell title="Economic & Geopolitical Change">
                Efficiency, self-reliance, and resilient supply chains.
              </Cell>
            </div>
          </figure>
        </section>

        <section id="s02">
          <Eyebrow id="s02" />
          <h2>A long-term owner-operator</h2>
          <p>
            Stable Chaos is a long-term owner-operator of independently valuable businesses that
            strengthen each other.
          </p>
          <p>
            Our existing businesses establish the foundation for an engine that develops, consolidates,
            and unifies capabilities across the collective.
          </p>
          <h3>The business-building model</h3>
          <figure className="reference-graphic">
            <div className="model">
              <h3>STABLE CHAOS</h3>
              <b>A collection that compounds</b>
              <p>Long-Term Owner-Operator</p>
              <hr />
              <div className="modelbase">Build · Partner · Acquire</div>
              <div className="down">↓</div>
              <div className="modelpair">
                <div>
                  <b>Services Businesses</b>
                  <p>Expertise, relationships, and capabilities</p>
                </div>
                <div>
                  <b>Product Businesses</b>
                  <p>Proprietary products, technologies, and intellectual property</p>
                </div>
              </div>
              <div className="down">↓</div>
              <div className="modelbase">
                <b>Common Operating Foundation</b>
                <p>People · Systems · Processes · Technology · Infrastructure</p>
              </div>
              <div className="down">↓</div>
              <h3>An Increasingly Capable Collective</h3>
              <p>Continually improve, reinvest, and compound.</p>
            </div>
          </figure>
          <p>
            We build businesses and products when our capabilities give us a foundation to do so. We
            partner and co-found businesses with people whose expertise complements our own. We acquire
            businesses, technologies, or capabilities when ownership offers a meaningful strategic
            advantage.
          </p>
        </section>

        <section id="s03">
          <Eyebrow id="s03" />
          <h2>Beliefs and values</h2>
          <h3>Solve problems and create value</h3>
          <p>
            We believe the purpose of business is to solve problems and create meaningful value in the
            world. We pursue important problems where our collective knowledge, capabilities, and
            technologies can lead to materially better solutions.
          </p>
          <h3>People in their zone of genius</h3>
          <p>
            There is enormous potential when talented people do what they are uniquely good at and love
            doing. We like to work with people who are exceptional in their respective fields, share
            our values, and love what they do.
          </p>
          <h3>Our values</h3>
          <p>
            <strong>Treat people right.</strong> Follow the golden rule and do great business.
          </p>
          <p>
            <strong>Do what we say, say what we do.</strong> Protect trust in every decision.
          </p>
          <p>
            <strong>Better every day.</strong> Strive for perfection, knowing the pursuit makes us
            better.
          </p>
          <p>
            <strong>Outwork everybody.</strong> Talent and strategy matter; effort is what we control.
          </p>
          <p>
            <strong>Alignment.</strong> We want every stakeholder to have a clear and accurate
            understanding of where we are, where we&apos;re going, how we operate, and what to expect.
          </p>
        </section>

        <section id="s04">
          <Eyebrow id="s04" />
          <h2>A collection that compounds</h2>
          <p>
            Each individual, team, and business should continually grow in capability and value. Each
            business retains standalone accountability while contributing to and drawing on the
            resources of the collective. We reinvest the value we create into strengthening our
            existing businesses, expanding our capabilities, and pursuing new opportunities.
          </p>
          <h3>The compounding engine</h3>
          <figure className="native engine" aria-label="The compounding engine">
            <EngineDiagram />
          </figure>
          <h3>Products built on services</h3>
          <p>
            We believe exceptional services businesses are independently valuable and provide a strong
            foundation for building product businesses.
          </p>
          <p>
            The capabilities we develop strengthen our services and provide a foundation for
            independent product development, new technologies, and commercial manufacturing.
          </p>
          <figure className="native">
            <Cell title="Exceptional Services Businesses" tone="mint" />
            <DownArrow />
            <div className="vcell pale">
              <strong>An Expanding Capability Base</strong>
              <InlineItems
                className="gap-top"
                items={[
                  'People & Expertise',
                  'Infrastructure & Equipment',
                  'Technical Capabilities',
                  'Operational Capabilities',
                  'Industry Knowledge',
                  'Cash Generation',
                ]}
              />
            </div>
            <svg className="connector" aria-hidden="true" viewBox="0 0 720 44">
              <path
                d="M360 0 V15 H180 V40 M360 15 H540 V40 M174 33 L180 40 L186 33 M534 33 L540 40 L546 33"
                fill="none"
                stroke="#8f8f8f"
                strokeWidth={2}
              />
            </svg>
            <div className="vgrid n2">
              <Cell title="Stronger Services Businesses" tone="mint">
                Expanded capabilities
                <br />
                Better client outcomes
                <br />
                Greater efficiency
                <br />
                New service offerings
              </Cell>
              <Cell title="Independent Product Businesses" tone="peach">
                Proprietary products
                <br />
                Enabling technologies
                <br />
                Manufacturing capabilities
                <br />
                Commercial supply
              </Cell>
            </div>
          </figure>
          <h2>Cross-cutting capabilities and frontier insights</h2>
          <p>
            We believe some of the most interesting and valuable opportunities emerge at the
            intersection of science, engineering, hardware, and software, and across traditional
            industry boundaries.
          </p>
          <p>
            By building and operating businesses across different sectors, we develop a broader
            understanding of emerging technologies, evolving market needs, technical challenges, and
            commercial opportunities.
          </p>
          <p>
            This perspective allows us to connect insights across industries, apply proven capabilities
            in new ways, and identify opportunities that may be less apparent when operating within a
            single industry. Over time, we intend to compound not only our capabilities, but our
            understanding of where and how those capabilities can create value.
          </p>
          <figure className="native" aria-label="Cross-cutting capabilities and frontier insights">
            <div className="vgrid n4">
              <Cell title="Science" tone="mint" />
              <Cell title="Engineering" tone="lime" />
              <Cell title="Hardware" tone="pale" />
              <Cell title="Software" tone="peach" />
            </div>
            <DownArrow />
            <div className="foundation">Businesses Across Multiple Industries</div>
            <DownArrow />
            <div className="vgrid n2">
              <Cell title="Capabilities" tone="pale">
                Technical expertise
                <br />
                Methods and technologies
                <br />
                Infrastructure
                <br />
                Operating experience
              </Cell>
              <Cell title="Frontier Insights" tone="peach">
                Emerging technologies
                <br />
                Evolving market needs
                <br />
                Technical challenges
                <br />
                Commercial opportunities
              </Cell>
            </div>
            <DownArrow />
            <div className="vcell mint">
              <strong>Cross-Industry Innovation</strong>
              <InlineItems items={['Better Solutions', 'New Applications', 'New Opportunities']} />
            </div>
          </figure>
        </section>

        <section id="s05">
          <Eyebrow id="s05" />
          <h2>One operating system</h2>
          <p>
            We believe the way we operate our businesses should itself become a competitive advantage.
            The Starling Business System is our common operating system, through which we encode our
            business philosophy, methodologies, frameworks, processes, and standards into a unified
            technology platform.
          </p>
          <p>
            Every Stable Chaos business operates on this common foundation. Fountain City Partners runs
            finance and accounting across our businesses and provides shared business operations
            expertise to support implementation and execution of the Starling Business System.
          </p>
          <p>
            As we refine our methodologies, develop capabilities, and learn from operating across
            industries, we incorporate broadly applicable improvements into the Starling Business System
            for the benefit of every business. Rather than independently developing the same operating
            capabilities, we build, refine, and compound them collectively. Each business retains the
            flexibility to respond to its own clients, industry, and circumstances.
          </p>
          <h3>Own what matters</h3>
          <p>
            We pursue self-reliance and vertical integration where ownership provides a meaningful
            advantage in performance, quality, cost, intellectual property, information, or long-term
            strategic direction. Where ownership creates no advantage, we partner.
          </p>
          <h3>Relentlessly efficient</h3>
          <p>
            We strive to minimize our cost to serve while meeting or exceeding client expectations.
            Our objective is to be the best available option in the markets we choose to serve, through
            the optimal combination of quality, expertise, technology, cost, and execution.
          </p>
          <h3>Our shared operating foundation</h3>
          <figure
            className="native"
            aria-label="Shared operating system and services across all Stable Chaos businesses"
          >
            <div className="vgrid n2">
              <Cell title="Starling Business System" tone="mint">
                Encoded philosophy, methodologies, frameworks, processes, and standards
                <br />
                Unified technology platform
              </Cell>
              <Cell title="Fountain City Partners" tone="lime">
                Shared finance and accounting
                <br />
                Business operations expertise
                <br />
                Implementation and execution
              </Cell>
            </div>
            <svg className="connector" aria-hidden="true" viewBox="0 0 720 30">
              <path
                d="M180 0 V12 H540 V0 M360 12 V27 M354 21 L360 27 L366 21"
                fill="none"
                stroke="#8f8f8f"
                strokeWidth={2}
              />
            </svg>
            <div className="foundation">Every Stable Chaos Business</div>
            <div className="vcell pale gap-top-sm">
              <strong>Continual improvement across the collective</strong>
            </div>
          </figure>
        </section>

        <section id="s06">
          <Eyebrow id="s06" />
          <h2>Designed to balance trade-offs</h2>
          <p>
            Every organization faces trade-offs. Rather than requiring each business to independently
            address all of them, we intentionally build a collection with complementary economic
            characteristics, capabilities, capital requirements, and time horizons.
          </p>
          <h2>Different businesses, different roles</h2>
          <p>
            Not every business needs to serve the same strategic purpose. We establish expectations,
            investment requirements, and time horizons based on each business’s economics and
            contribution to the collective.
          </p>
          <p>
            Our existing businesses represent the initial application of this model. Over time, we
            intend to expand our collection of businesses across all four quadrants.
          </p>
          <figure className="native">
            <div className="matrix">
              <div />
              <b>Mature Markets</b>
              <b>Emerging Markets</b>
              <b className="axis">Services</b>
              <Cell title="Cash Generation" tone="mint">
                Established demand
                <br />
                Client relationships
                <br />
                Reinvestment capacity
                <hr />
                <Status>Current business</Status>
                Fountain City Partners
              </Cell>
              <Cell title="Capability Creation" tone="lime">
                Technical expertise
                <br />
                Infrastructure
                <br />
                Rapid experimentation
                <hr />
                <Status>Current business</Status>
                Growth Curve
              </Cell>
              <b className="axis">Products</b>
              <Cell title="High Return Potential" tone="peach">
                Proprietary products and technologies
                <br />
                Intellectual property
                <br />
                Long-term value creation
                <hr />
                <Status>Current business</Status>
                Starling
              </Cell>
              <Cell title="High Return Potential" tone="peach">
                Proprietary products and technologies
                <br />
                Intellectual property
                <br />
                Long-term value creation
                <hr />
                <Status>In Development</Status>
                Advancing internal and external product opportunities.
              </Cell>
            </div>
          </figure>
        </section>

        <section id="s07">
          <Eyebrow id="s07" />
          <h2>Our strategic interests</h2>
          <figure className="native editorial-grid">
            <div className="vgrid n3">
              <Cell title="Advanced Materials">
                Materials that enable better products, improved performance, and new commercial
                applications.
              </Cell>
              <Cell title="Domestic Manufacturing">
                Efficient, technologically advanced production and resilient supply chains.
              </Cell>
              <Cell title="Secure Digital Infrastructure">
                Performant, private, and secure digital systems that support business operations,
                digital sovereignty, and automation.
              </Cell>
            </div>
          </figure>
          <p>
            These strategic interests guide our decisions without defining fixed boundaries for the
            organization.
          </p>
          <h3 id="model">Our current areas of focus</h3>
          <figure className="reference-graphic portfolio-model">
            <div className="model">
              <h3>STABLE CHAOS</h3>
              <small>CURRENT AREAS OF FOCUS</small>
              <div className="modelpair">
                <div>
                  <b>Business Systems &amp; Services</b>
                  <p>Digital capabilities</p>
                  <hr />
                  <small>SERVICES</small>
                  <p>
                    <b>Fountain City Partners</b>
                    <br />
                    Finance, accounting, and business operations
                  </p>
                  <div className="down">↕</div>
                  <small>PROPRIETARY TECHNOLOGY</small>
                  <p>
                    <b>Starling</b>
                    <br />
                    Business systems and secure digital infrastructure
                  </p>
                </div>
                <div>
                  <b>Bioproducts &amp; Biomanufacturing</b>
                  <p>Physical capabilities</p>
                  <hr />
                  <small>SERVICES</small>
                  <p>
                    <b>Growth Curve</b>
                    <br />
                    Development and pilot manufacturing
                  </p>
                  <div className="down">↕</div>
                  <small>PRODUCTS &amp; PRODUCTION</small>
                  <p>
                    <b>Industrial Applications of Biology</b>
                    <br />
                    Products and technologies
                    <br />
                    Intellectual property
                    <br />
                    Commercial production and supply
                  </p>
                </div>
              </div>
              <div className="down">↓</div>
              <div className="modelbase">
                <small>COMMON OPERATING FOUNDATION</small>
                <h3>Starling Business System</h3>
                <p>
                  Shared finance, accounting, and business operations provided by Fountain City Partners
                </p>
                <div className="modelpair">
                  <div>
                    Finance &amp; Accounting
                    <br />
                    Systems &amp; Processes
                    <br />
                    Secure Infrastructure
                  </div>
                  <div>
                    Business Operations
                    <br />
                    Data &amp; Information
                    <br />
                    Digital Automation
                  </div>
                </div>
              </div>
            </div>
          </figure>
          <h2>The Increasing Importance of Business Systems</h2>
          <p>
            As businesses become increasingly dependent on digital systems, data, and information, the
            ability to securely organize, manage, and leverage those assets will become a fundamental
            competitive advantage. AI is only as effective as the systems, processes, and information it
            operates on.
          </p>
          <p>
            Businesses face a tension between information accessibility and information protection.
            Information must be available to enable efficient operations, collaboration, and automation
            without unnecessarily exposing the organization to competitive threats, unauthorized access,
            or the risks associated with changing teams.
          </p>
          <p>Performant. Provide the right information to the right people and processes when needed.</p>
          <p>Private. Maintain greater organizational control over data, information, and its use.</p>
          <p>Secure. Protect against external threats, internal risks, and unauthorized access.</p>
          <p>
            Our objective is greater digital sovereignty, including the protection of institutional
            knowledge, secure communications, and the responsible application of artificial intelligence
            and automation.
          </p>
          <p>
            Starling’s technology is available through Fountain City Partners client engagements rather
            than as standalone software. Our long-term ambition is increasingly intelligent and
            automated business systems.
          </p>
          <h2>The Commercial Potential of Biology</h2>
          <p>
            We believe biology will become an increasingly important technology for solving industrial
            problems, producing commercially valuable materials, and improving existing manufacturing
            processes.
          </p>
          <h3>Commercial applications of biology</h3>
          <BioMap />
          <h3>Our industrial focus</h3>
          <p>
            While the commercial applications of biology span a broad range of industries, our primary
            interests are in industrial products, technologies, and solutions across the following
            areas.
          </p>
          <figure className="native industrial-focus" aria-label="Industrial applications of biology">
            <div className="foundation">Industrial Applications of Biology</div>
            {INDUSTRIAL_FOCUS.map(([area, scope]) => (
              <div className="industrial-row" key={area}>
                <strong>{area}</strong>
                <span>{scope}</span>
              </div>
            ))}
          </figure>
          <p>
            Our interests extend beyond what biology can produce to what biology can enable, including
            new materials, improved production methods, and industrial solutions.
          </p>
          <figure className="native">
            <div className="vgrid n3">
              <Cell title="Development Services" tone="mint">
                Biological product development
                <br />
                Process development
                <br />
                Pilot manufacturing
                <br />
                Manufacturing readiness
              </Cell>
              <Cell title="Product Innovation" tone="lime">
                Proprietary bioproducts
                <br />
                Advanced materials
                <br />
                Enabling technologies
                <br />
                Novel applications
              </Cell>
              <Cell title="Production & Supply" tone="peach">
                Commercial production
                <br />
                Material supply
                <br />
                Manufacturing infrastructure
                <br />
                Reliable supply chains
              </Cell>
            </div>
            <div className="vcell pale gap-top">
              <strong>Shared Scientific, Engineering &amp; Manufacturing Capabilities</strong>
            </div>
          </figure>
          <p>
            Alongside our services, we intend to independently develop products and technologies,
            expand our manufacturing capabilities, and become a reliable supplier of commercially
            valuable materials. These opportunities need not depend on proprietary product IP.
          </p>
        </section>

        <section id="s08">
          <Eyebrow id="s08" />
          <h2>Funding the Engine</h2>
          <p>
            We combine operating cash flow and patient capital to strengthen existing businesses,
            develop capabilities, and pursue new opportunities. Where appropriate, non-dilutive funding
            supplements these efforts.
          </p>
          <figure className="native capital-compact" aria-label="Funding the engine">
            <div className="capital-source">
              <strong>Capital Sources</strong>
              <span>Operating cash flow</span>
              <span>Patient capital</span>
              <span>Non-dilutive funding</span>
            </div>
            <div className="capital-arrow" aria-hidden="true">
              →
            </div>
            <div className="capital-engine">
              <strong>Active Capital Allocation</strong>
            </div>
            <div className="capital-arrow" aria-hidden="true">
              →
            </div>
            <div className="capital-result">
              <strong>Value Creation</strong>
              <span>Stronger businesses</span>
              <span>Expanded capabilities</span>
              <span>New opportunities</span>
            </div>
          </figure>
          <h2>Long-Term Ownership. Active Capital Allocation.</h2>
          <p>
            We build businesses with the intention of owning them indefinitely, allowing us to make
            decisions based on long-term value rather than predetermined exit timelines.
          </p>
          <p>
            We allocate capital and capabilities across the collective, directing resources wherever we
            believe they can create the greatest value.
          </p>
          <h3>Pursuing Opportunities with Speed and Discipline</h3>
          <p>
            When we identify promising opportunities to develop products, technologies, intellectual
            property, or capabilities, we seek to advance them as quickly and efficiently as possible.
          </p>
          <p>
            We expect some initiatives to fail, others to evolve, and some to become exceptionally
            valuable. We invest progressively, learn quickly, and concentrate resources on opportunities
            that demonstrate the greatest potential.
          </p>
          <figure className="native exploration" aria-label="Disciplined Exploration and Investment">
            <h4>Disciplined Exploration &amp; Investment</h4>
            <div className="exp-dark">
              <strong>Identify → Experiment → Validate</strong>
            </div>
            <svg className="connector" aria-hidden="true" viewBox="0 0 300 22">
              <path
                d="M150 0 V10 H50 V22 M150 10 V22 M150 10 H250 V22"
                fill="none"
                stroke="#a2a2a2"
                strokeWidth={1.5}
              />
            </svg>
            <div className="exp-paths">
              <div>
                <strong>Discontinue</strong>
                <span>Learn and redeploy</span>
              </div>
              <div>
                <strong>Adapt</strong>
                <span>Refine and validate</span>
              </div>
              <div>
                <strong>Accelerate</strong>
                <span>Increase commitment</span>
              </div>
            </div>
          </figure>
        </section>

        <section id="s09">
          <Eyebrow id="s09" />
          <h2>An increasingly capable collective</h2>
          <p>
            We intend to build an enduring organization that becomes increasingly capable of solving
            problems, creating value, and pursuing new opportunities in a changing world.
          </p>
          <p>
            Our objective is not simply to own more businesses, but to become increasingly capable of
            building and operating exceptional businesses.
          </p>
          <p>That is what we mean by a collection that compounds.</p>
        </section>
      </main>
    </div>
  );
}
