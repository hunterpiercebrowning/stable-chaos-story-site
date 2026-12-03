/**
 * The DOM layer over the canvas: the hover chip, the exploded-view and bypass
 * labels with their leader lines, the part callout, and the M10 anchor on the
 * control cabinet. Real DOM text (selectable, searchable, read by screen
 * readers), positioned each frame from projected scene points. Text nodes are
 * only rewritten when their content changes.
 *
 * Structure (styled by the UI thread's stylesheet):
 *
 *   overlay
 *   ├ svg.ree-scene-lines
 *   │   ├ line.ree-scene-leader        (one per label)
 *   │   └ line.ree-scene-callout-line
 *   ├ div.ree-scene-chip                > span.ree-scene-chip-id, span.ree-scene-chip-name
 *   ├ div.ree-scene-label[data-kind=exploded|bypass][data-module]
 *   │                                    > span.ree-scene-label-id, span.ree-scene-label-name,
 *   │                                      span.ree-scene-label-variant
 *   ├ div.ree-scene-callout              > div.ree-scene-callout-name, div.ree-scene-callout-note,
 *   │                                      div.ree-scene-callout-module
 *   └ button.ree-scene-anchor[data-module=M10]
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

export interface ScreenPoint {
  x: number;
  y: number;
  /** False when the point is behind the camera or off screen. */
  visible: boolean;
}

export interface LabelData {
  kind: 'exploded' | 'bypass';
  id: string;
  name: string;
  variant: string;
  at: ScreenPoint;
  /** Vertical lift of the label above its anchor, px. */
  lift: number;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = cls;
  node.style.position = 'absolute';
  node.style.left = '0';
  node.style.top = '0';
  node.style.display = 'none';
  parent.appendChild(node);
  return node;
}

function span(cls: string, parent: HTMLElement): HTMLSpanElement {
  const s = document.createElement('span');
  s.className = cls;
  parent.appendChild(s);
  return s;
}

function setText(node: HTMLElement, text: string) {
  if (node.textContent !== text) node.textContent = text;
}

function place(node: HTMLElement, x: number, y: number) {
  node.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
}

function show(node: HTMLElement | SVGElement, on: boolean) {
  const v = on ? '' : 'none';
  if (node.style.display !== v) node.style.display = v;
}

interface LabelNodes {
  root: HTMLDivElement;
  id: HTMLSpanElement;
  name: HTMLSpanElement;
  variant: HTMLSpanElement;
  line: SVGLineElement;
}

export class Overlay {
  private readonly host: HTMLDivElement;
  private readonly svg: SVGSVGElement;
  private readonly chip: HTMLDivElement;
  private readonly chipId: HTMLSpanElement;
  private readonly chipName: HTMLSpanElement;
  private readonly labels: LabelNodes[] = [];
  private readonly callout: HTMLDivElement;
  private readonly calloutName: HTMLDivElement;
  private readonly calloutNote: HTMLDivElement;
  private readonly calloutModule: HTMLDivElement;
  private readonly calloutLine: SVGLineElement;
  readonly anchor: HTMLButtonElement;

  constructor(host: HTMLDivElement, labelCount: number) {
    this.host = host;
    this.svg = document.createElementNS(SVG_NS, 'svg');
    this.svg.setAttribute('class', 'ree-scene-lines');
    this.svg.setAttribute('aria-hidden', 'true');
    Object.assign(this.svg.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', overflow: 'visible' });
    host.appendChild(this.svg);

    this.chip = el('div', 'ree-scene-chip', host);
    this.chipId = span('ree-scene-chip-id', this.chip);
    this.chipName = span('ree-scene-chip-name', this.chip);

    for (let i = 0; i < labelCount; i++) {
      const root = el('div', 'ree-scene-label', host);
      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('class', 'ree-scene-leader');
      line.style.display = 'none';
      this.svg.appendChild(line);
      this.labels.push({
        root,
        id: span('ree-scene-label-id', root),
        name: span('ree-scene-label-name', root),
        variant: span('ree-scene-label-variant', root),
        line,
      });
    }

    this.callout = el('div', 'ree-scene-callout', host);
    this.calloutName = document.createElement('div');
    this.calloutName.className = 'ree-scene-callout-name';
    this.calloutNote = document.createElement('div');
    this.calloutNote.className = 'ree-scene-callout-note';
    this.calloutModule = document.createElement('div');
    this.calloutModule.className = 'ree-scene-callout-module';
    this.callout.append(this.calloutName, this.calloutNote, this.calloutModule);
    this.calloutLine = document.createElementNS(SVG_NS, 'line');
    this.calloutLine.setAttribute('class', 'ree-scene-callout-line');
    this.calloutLine.style.display = 'none';
    this.svg.appendChild(this.calloutLine);

    this.anchor = el('button', 'ree-scene-anchor', host);
    this.anchor.type = 'button';
    this.anchor.dataset.module = 'M10';
    this.anchor.style.pointerEvents = 'auto';
  }

  setChip(data: { id: string; name: string; at: ScreenPoint } | null) {
    show(this.chip, !!data && data.at.visible);
    if (!data || !data.at.visible) return;
    setText(this.chipId, data.id);
    setText(this.chipName, data.name);
    // Centred above the point.
    place(this.chip, data.at.x - this.chip.offsetWidth / 2, data.at.y - this.chip.offsetHeight - 10);
  }

  setLabel(i: number, data: LabelData | null) {
    const n = this.labels[i];
    if (!n) return;
    const on = !!data && data.at.visible;
    show(n.root, on);
    show(n.line, on);
    if (!data || !on) return;
    n.root.dataset.kind = data.kind;
    n.root.dataset.module = data.id;
    setText(n.id, data.id);
    setText(n.name, data.name);
    setText(n.variant, data.variant);
    show(n.variant, data.variant.length > 0);
    const w = n.root.offsetWidth;
    const h = n.root.offsetHeight;
    const ly = data.at.y - data.lift;
    place(n.root, data.at.x - w / 2, ly - h);
    n.line.setAttribute('x1', String(Math.round(data.at.x)));
    n.line.setAttribute('y1', String(Math.round(data.at.y)));
    n.line.setAttribute('x2', String(Math.round(data.at.x)));
    n.line.setAttribute('y2', String(Math.round(ly)));
  }

  setCallout(data: { name: string; note: string | null; module: string; at: ScreenPoint } | null) {
    const on = !!data && data.at.visible;
    show(this.callout, on);
    show(this.calloutLine, on);
    if (!data || !on) return;
    setText(this.calloutName, data.name);
    setText(this.calloutNote, data.note ?? '');
    show(this.calloutNote, !!data.note);
    setText(this.calloutModule, data.module);
    const w = this.callout.offsetWidth;
    const hostW = this.host.clientWidth;
    // Box up and to the right of the part, flipped left near the right edge.
    const right = data.at.x + 60 + w < hostW - 8;
    const bx = right ? data.at.x + 60 : data.at.x - 60 - w;
    const by = Math.max(8, data.at.y - 70);
    place(this.callout, bx, by);
    this.calloutLine.setAttribute('x1', String(Math.round(data.at.x)));
    this.calloutLine.setAttribute('y1', String(Math.round(data.at.y)));
    this.calloutLine.setAttribute('x2', String(Math.round(right ? bx : bx + w)));
    this.calloutLine.setAttribute('y2', String(Math.round(by + 14)));
  }

  setAnchor(text: string, at: ScreenPoint | null) {
    const on = !!at && at.visible;
    show(this.anchor, on);
    if (!at || !on) return;
    setText(this.anchor, text);
    place(this.anchor, at.x - this.anchor.offsetWidth / 2, at.y - this.anchor.offsetHeight - 8);
  }

  dispose() {
    this.host.replaceChildren();
  }
}
