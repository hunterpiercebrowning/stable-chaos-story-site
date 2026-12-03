import { useEffect, type ReactNode } from 'react';
import { VISION_SECTIONS, sectionLabel } from './sections';
import { useActiveSection } from './useActiveSection';
import './vision.css';

const LOGO = '/assets/logos/sc-logo-color.png';

/** The numbered sections, i.e. everything but the overview. */
const NUMBERED = VISION_SECTIONS.filter((s) => s.number);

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

/* ── "What we compound" chart: four stacked columns growing over time ── */

const COMPOUND_LAYERS = [
  { label: 'People & Knowledge', fill: '#a5e8c1' },
  { label: 'Operating Capabilities', fill: '#c5dda0' },
  { label: 'Intellectual Property', fill: '#e5d8ac' },
  { label: 'Relationships', fill: '#f2c49d' },
  { label: 'Capital', fill: '#91bda3' },
];
const COMPOUND_COLUMNS = [
  { x: 24, h: 13 },
  { x: 143, h: 21 },
  { x: 262, h: 30 },
  { x: 381, h: 40 },
];
const COMPOUND_BASELINE = 242;
const COMPOUND_GAP = 3;

function CompoundChart() {
  return (
    <svg role="img" aria-label="An expanding collective capability base over time" viewBox="0 0 720 310">
      {COMPOUND_COLUMNS.map(({ x, h }) =>
        COMPOUND_LAYERS.map(({ fill }, i) => (
          <rect
            key={`${x}-${fill}`}
            x={x}
            y={COMPOUND_BASELINE - (i + 1) * h - i * COMPOUND_GAP}
            width={96}
            height={h}
            rx={4}
            fill={fill}
          />
        )),
      )}
      <path d="M25 248 H475" stroke="#91bda3" />
      <text x={250} y={278} fontSize={17} fontWeight={650} textAnchor="middle">
        Increasingly Capable Collective
      </text>
      <text x={250} y={300} fontSize={14} textAnchor="middle">
        Over time →
      </text>
      {COMPOUND_LAYERS.map(({ label, fill }, i) => (
        <g key={label}>
          <rect x={495} y={64 + i * 34} width={15} height={15} rx={3} fill={fill} />
          <text x={520} y={77 + i * 34} fontSize={15}>
            {label}
          </text>
        </g>
      ))}
    </svg>
  );
}

function ConvergenceDiagram() {
  return (
    <svg role="img" aria-label="Science, engineering, hardware, and software converge" viewBox="0 0 640 280">
      <g fillOpacity={0.55} stroke="#94b39b">
        <circle cx={245} cy={100} r={92} fill="#a5e8c1" />
        <circle cx={395} cy={100} r={92} fill="#c5dda0" />
        <circle cx={245} cy={180} r={92} fill="#e5d8ac" />
        <circle cx={395} cy={180} r={92} fill="#f2c49d" />
      </g>
      <g fill="#263c30" fontFamily="system-ui" fontSize={18} fontWeight={600} textAnchor="middle">
        <text x={224} y={76}>
          Science
        </text>
        <text x={416} y={76}>
          Engineering
        </text>
        <text x={224} y={217}>
          Hardware
        </text>
        <text x={416} y={217}>
          Software
        </text>
      </g>
      <circle cx={320} cy={140} r={49} fill="#263c30" />
      <g fill="white" fontFamily="system-ui" fontSize={14} textAnchor="middle">
        <text x={320} y={136}>
          Unique
        </text>
        <text x={320} y={154}>
          opportunities
        </text>
      </g>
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

const FLOW_STEPS = ['Identify', 'Evaluate', 'Prototype and test', 'Validate', 'Accelerate'];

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
          <div className="eyebrow">Vision &amp; Strategy</div>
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
          <figure className="native">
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
            Stable Chaos is a long-term owner-operator of independently valuable, complementary
            businesses.
          </p>
          <p>
            Our existing businesses establish the foundation for an engine that develops, consolidates,
            and unifies complementary capabilities.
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
            world. We seek to understand the needs of people, businesses, and industries and use our
            collective knowledge, capabilities, and technologies to develop better solutions.
          </p>
          <h3>People in their zone of genius</h3>
          <p>
            There is enormous potential when talented people do what they are uniquely good at and love
            doing. We seek exceptional, values-aligned people and work to put them in positions where
            they can make their highest contribution.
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
            <strong>Alignment.</strong> We want every stakeholder to understand what we are building,
            what we are not, why we are building it, how we operate, and what they can expect from us.
            We believe lasting relationships are built on transparency, mutual understanding, and
            alignment around a shared direction.
          </p>
        </section>

        <section id="s04">
          <Eyebrow id="s04" />
          <h2>A collection that compounds</h2>
          <p>
            Each individual, team, and business should continually grow in capability and value. Each
            business retains standalone accountability while contributing to and drawing on the
            resources of the collective.
          </p>
          <h3>What we compound</h3>
          <figure className="native">
            <CompoundChart />
          </figure>
          <h3>Products built on services</h3>
          <p>
            We believe exceptional services businesses are independently valuable and provide a strong
            foundation for building complementary product businesses.
          </p>
          <p>
            The capabilities we develop strengthen our ability to serve customers and independently
            pursue new products, technologies, and manufacturing opportunities. We are committed to
            protecting the intellectual property, confidential information, and interests of our
            customers and partners.
          </p>
          <figure className="native">
            <Cell title="Exceptional Services Businesses" tone="mint" />
            <DownArrow />
            <div className="vcell pale">
              <strong>An Expanding Capability Base</strong>
              <div className="vgrid n3 gap-top">
                <div className="vcell">People &amp; Expertise</div>
                <div className="vcell">Infrastructure &amp; Equipment</div>
                <div className="vcell">Technical Capabilities</div>
                <div className="vcell">Operational Capabilities</div>
                <div className="vcell">Industry Knowledge</div>
                <div className="vcell">Cash Generation</div>
              </div>
            </div>
            <svg className="split" aria-hidden="true" viewBox="0 0 720 44">
              <path
                d="M360 0 V15 H180 V40 M360 15 H540 V40 M174 33 L180 40 L186 33 M534 33 L540 40 L546 33"
                fill="none"
                stroke="#729983"
                strokeWidth={2}
              />
            </svg>
            <div className="vgrid n2">
              <Cell title="Stronger Services Businesses" tone="mint">
                Expanded capabilities
                <br />
                Better customer outcomes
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
          <h2>Cross-cutting capabilities</h2>
          <p>
            We seek to become expert in technologies that support many businesses and industries, rather
            than capabilities limited to a single opportunity. One investment in expertise or
            infrastructure can create value repeatedly when it is applicable across the collective.
          </p>
          <p>
            We believe many of the most interesting businesses of the future will combine science,
            engineering, hardware, and software. We intentionally develop capabilities across these
            disciplines and look for opportunities where their convergence creates meaningful technical,
            economic, or commercial advantages.
          </p>
          <figure>
            <ConvergenceDiagram />
          </figure>
        </section>

        <section id="s05">
          <Eyebrow id="s05" />
          <h2>One operating foundation</h2>
          <p>
            We believe every business should operate as a system. Starling Business Systems is our
            common operating foundation: the philosophy, frameworks, methodologies, and technology
            through which we intend to align, operate, and continually improve our businesses.
          </p>
          <p>
            Fountain City Partners implements and supports the common operating foundation, while
            Starling develops the proprietary technology.
          </p>
          <p>
            We seek consistency in the underlying operating foundation, not uniformity in every business
            decision. Each business must be able to respond to its own customers, industry, and
            circumstances. Improvements that are broadly applicable should become available to the
            collective.
          </p>
          <h3>Own what matters</h3>
          <p>
            We pursue self-reliance and vertical integration where ownership provides a meaningful
            advantage in performance, quality, cost, intellectual property, information, or long-term
            strategic direction. Where ownership creates no advantage, we partner.
          </p>
          <h3>Relentlessly efficient</h3>
          <p>
            We strive to minimize our cost to serve while meeting or exceeding customer expectations.
            Our objective is to be the best available option in the markets we choose to serve, through
            the optimal combination of quality, expertise, technology, cost, and execution.
          </p>
          <h3>Common operating foundation</h3>
          <figure className="native">
            <p className="native-note">Implemented and supported by Fountain City Partners</p>
            <Cell title="Starling Business Systems" tone="mint">
              Common operating foundation
            </Cell>
            <div className="vgrid n2">
              <Cell title="Finance & Accounting" />
              <Cell title="Organizational Alignment" />
              <Cell title="Business Operations" />
              <Cell title="Systems & Processes" />
              <Cell title="Data & Information" />
              <Cell title="Digital Infrastructure" />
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
          <figure className="native">
            <div className="matrix">
              <div />
              <b>Mature Markets</b>
              <b>Emerging Markets</b>
              <b className="axis">Services</b>
              <Cell title="Cash Generation" tone="mint">
                Established demand
                <br />
                Customer relationships
                <br />
                Reinvestment capacity
                <hr />
                Fountain City Partners
              </Cell>
              <Cell title="Capability Creation" tone="lime">
                Technical expertise
                <br />
                Infrastructure
                <br />
                Rapid experimentation
                <hr />
                Growth Curve
              </Cell>
              <b className="axis">Products</b>
              <Cell title="Asymmetric Upside" tone="peach">
                Proprietary products and technologies
                <br />
                Intellectual property
                <br />
                Long-term value creation
                <hr />
                Starling
              </Cell>
              <Cell title="Asymmetric Upside" tone="peach">
                Proprietary products and technologies
                <br />
                Intellectual property
                <br />
                Long-term value creation
                <hr />
                Marine Solutions in Coatings
              </Cell>
            </div>
          </figure>
        </section>

        <section id="s07">
          <Eyebrow id="s07" />
          <h2>Our strategic interests</h2>
          <figure className="native">
            <div className="vgrid n3">
              <Cell title="Advanced Materials">
                Production of physical products, components, and supply chains.
              </Cell>
              <Cell title="Manufacturing Infrastructure">
                Systems, technologies, and services that enable production.
              </Cell>
              <Cell title="Secure Digital Infrastructure">
                Performant, private, and secure digital systems.
              </Cell>
            </div>
          </figure>
          <p>
            These strategic interests guide our decisions without defining fixed boundaries for the
            organization.
          </p>
          <h3 id="model">Our current areas of focus</h3>
          <figure className="reference-graphic">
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
                    <b>Marine Solutions in Coatings</b>
                    <br />
                    Marine coating technology
                  </p>
                </div>
              </div>
              <div className="down">↓</div>
              <div className="modelbase">
                <small>COMMON OPERATING FOUNDATION</small>
                <h3>Starling Business Systems</h3>
                <p>Implemented and supported by Fountain City Partners</p>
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
          <h2>Business Systems &amp; Services</h2>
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
          <h2>Bioproducts &amp; Biomanufacturing</h2>
          <p>
            Biology is an enabling technology with commercial applications across nearly every major
            sector of the economy. We see opportunities to create new products, improve existing
            production methods, and establish more efficient and resilient supply chains.
          </p>
          <h3>Commercial applications of biology</h3>
          <BioMap />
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
            Complementary to our services, we intend to independently develop products and technologies,
            expand our manufacturing capabilities, and become a reliable supplier of commercially
            valuable materials. These opportunities need not depend on proprietary product IP.
          </p>
        </section>

        <section id="s08">
          <Eyebrow id="s08" />
          <h2>Funding the engine</h2>
          <p>
            We allocate capital to strengthen the collective and pursue opportunities as they emerge,
            rather than committing to a predetermined set of products.
          </p>
          <figure className="native">
            <div className="vgrid n3">
              <Cell title="Operating Cash Flow">Self-funding foundation</Cell>
              <Cell title="Patient Capital">Accelerate opportunities</Cell>
              <Cell title="Non-Dilutive Funding">Supplemental resources</Cell>
            </div>
            <DownArrow />
            <Cell title="Stable Chaos Engine" tone="mint">
              Build · Partner · Acquire
              <br />
              Consolidate &amp; Unify
              <br />
              Operate, Improve &amp; Develop
            </Cell>
            <DownArrow />
            <div className="vgrid n3">
              <Cell title="Stronger Businesses" tone="mint" />
              <Cell title="Expanded Capabilities" tone="lime" />
              <Cell title="Proprietary Assets" tone="peach" />
            </div>
            <DownArrow />
            <Cell title="↻ Reinvest & Compound" tone="pale" />
          </figure>
          <p>
            Federal funding and grants may supplement commercially viable initiatives where they align
            with broader national priorities; they are not a prerequisite for our model.
          </p>
          <p>
            We want to make decisions for the next decade, not the next quarter. We do not build or
            acquire businesses around predetermined exit timelines.
          </p>
          <h2>Patient ownership, active allocation</h2>
          <p>
            Long-term ownership does not mean capital is permanently committed to any individual
            business. We continually evaluate strategic relevance, performance, potential, and resource
            requirements. Where a business no longer fits our strategy or return expectations, we retain
            the flexibility to divest and redeploy resources, with appropriate consideration for people
            and customers.
          </p>
          <h3>Pursuing asymmetric opportunities</h3>
          <p>
            Risk and return are linked. We seek to improve the relationship between potential upside and
            capital at risk through patient capital, existing capabilities, rapid experimentation, and
            staged investment. Additional resources should be earned through measurable technical,
            commercial, and operational progress.
          </p>
          <p>
            We seek underserved opportunities where our capabilities may provide an advantage, and we
            are prepared to discontinue initiatives when evidence no longer supports further investment.
            Acquisitions must fit our operating philosophy, strategic direction, and return
            expectations. We use debt prudently so that it does not unnecessarily constrain long-term
            decisions.
          </p>
          <p>
            These practices are intended to improve decision-making and manage risk, not eliminate it.
            New products may fail, businesses may underperform, and integration may not produce the
            intended benefits. The collective must continually earn its advantages through execution.
          </p>
          <h3>Milestone-based investment</h3>
          <div className="flow">
            {FLOW_STEPS.flatMap((step, i) => [
              i > 0 ? (
                <span className="arrow" key={`${step}-arrow`}>
                  →
                </span>
              ) : null,
              <div key={step}>{step}</div>,
            ])}
          </div>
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
