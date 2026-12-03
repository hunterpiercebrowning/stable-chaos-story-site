/**
 * The view finite state machine (spec section 5). Every camera move, panel
 * open and swap is a transition here; the scene only ever reacts to the
 * resulting `ViewState`, and nothing else moves the camera.
 *
 * The run is orthogonal: it lives beside the view in the store, so a run
 * started from Overview keeps playing through Module focus.
 */

export type ViewState =
  | { kind: 'loading' }
  | { kind: 'overview' }
  | { kind: 'exploded' }
  | { kind: 'module-focus'; moduleId: string }
  | {
      kind: 'swap';
      moduleId: string;
      incomingVariantId: string | null;
      /** A cassette load into M04 swaps the same way. */
      incomingCassetteId: string | null;
      /** `reverse` after a cancel: the timeline runs back from where it is. */
      direction: 'forward' | 'reverse';
    }
  | { kind: 'cinematic' };

export type ViewAction =
  | { type: 'LOADED' }
  | { type: 'OVERVIEW' }
  | { type: 'FOCUS'; moduleId: string }
  | { type: 'TOGGLE_EXPLODED' }
  | { type: 'CINEMATIC' }
  | { type: 'SWAP'; moduleId: string; incomingVariantId?: string | null; incomingCassetteId?: string | null }
  | { type: 'SWAP_CANCEL' }
  /** Sent by the swap timeline when it reaches either end. */
  | { type: 'SWAP_END' };

export function viewReducer(view: ViewState, action: ViewAction): ViewState {
  switch (view.kind) {
    case 'loading':
      return action.type === 'LOADED' ? { kind: 'overview' } : view;

    case 'overview':
    case 'exploded':
      switch (action.type) {
        case 'FOCUS':
          return { kind: 'module-focus', moduleId: action.moduleId };
        case 'TOGGLE_EXPLODED':
          return view.kind === 'overview' ? { kind: 'exploded' } : { kind: 'overview' };
        case 'OVERVIEW':
          return view.kind === 'overview' ? view : { kind: 'overview' };
        case 'CINEMATIC':
          return { kind: 'cinematic' };
        default:
          return view;
      }

    case 'module-focus':
      switch (action.type) {
        case 'FOCUS':
          return action.moduleId === view.moduleId ? view : { kind: 'module-focus', moduleId: action.moduleId };
        case 'OVERVIEW':
          return { kind: 'overview' };
        case 'TOGGLE_EXPLODED':
          return { kind: 'exploded' };
        case 'CINEMATIC':
          return { kind: 'cinematic' };
        case 'SWAP':
          if (action.moduleId !== view.moduleId) return view;
          return {
            kind: 'swap',
            moduleId: view.moduleId,
            incomingVariantId: action.incomingVariantId ?? null,
            incomingCassetteId: action.incomingCassetteId ?? null,
            direction: 'forward',
          };
        default:
          return view;
      }

    case 'swap':
      switch (action.type) {
        case 'SWAP_CANCEL':
          return view.direction === 'forward' ? { ...view, direction: 'reverse' } : view;
        case 'SWAP_END':
          return { kind: 'module-focus', moduleId: view.moduleId };
        default:
          // Everything else waits for the swap to finish: no cuts mid-animation.
          return view;
      }

    case 'cinematic':
      switch (action.type) {
        case 'FOCUS':
          return { kind: 'module-focus', moduleId: action.moduleId };
        case 'OVERVIEW':
        case 'CINEMATIC':
          return { kind: 'overview' };
        case 'TOGGLE_EXPLODED':
          return { kind: 'exploded' };
        default:
          return view;
      }
  }
}

export const focusedModuleId = (view: ViewState): string | null =>
  view.kind === 'module-focus' || view.kind === 'swap' ? view.moduleId : null;
