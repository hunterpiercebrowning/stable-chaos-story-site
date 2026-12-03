/**
 * Skid geometry in world units (1 unit = 1 m, Y up, flow along +X, origin at
 * deck level in the middle of the footprint). Every builder reads positions
 * from here so the chassis, the module shells, the ports and the particle
 * paths line up without passing numbers around.
 */

export const SKID = { length: 12.0, depth: 2.4 } as const;

/** Nine bays at 1.2 m pitch: bay `i` is centred at x = -4.8 + i * 1.2. */
export const BAY_PITCH = 1.2;
export const BAY_COUNT = 9;
export const bayX = (i: number) => -4.8 + i * BAY_PITCH;

/** Bay envelope 1.0 x 1.4 x 1.8; the housing fills about 90% of it. */
export const HOUSING = { width: 0.9, height: 1.62, depth: 1.26 } as const;

/**
 * Modules ride on bay rails lifted clear of the manifold, so their underside
 * ports can drop onto it. The module group's origin is the housing's
 * bottom-centre; internals use that same frame.
 */
export const MODULE_BASE_Y = 0.5;
export const MODULE_Z = -0.15;
export const HOUSING_FRONT_Z = MODULE_Z + HOUSING.depth / 2;

/** Process manifold: full length along the front, 100 mm OD. */
export const MANIFOLD = { y: 0.35, z: 0.8, radius: 0.05 } as const;
/** Return line behind the modules, for reagent travelling upstream. */
export const RETURN_LINE = { y: 0.35, z: -1.0, radius: 0.035 } as const;
/** Cable tray, back of the skid. */
export const CABLE_TRAY = { y: 1.95, z: -1.0 } as const;
/** Recycle loops arc over the modules at this height. */
export const LOOP_Y = 2.55;
/** Quick-connect pair on the manifold at each bay, and the module ports above it. */
export const PORT_OFFSET_X = 0.22;
export const PORT_Z_LOCAL = HOUSING.depth / 2 - 0.16;

/** Control cabinet, anchoring the M10 overlay. */
export const CABINET = { x: 5.42, z: -0.25, width: 0.28, depth: 0.9, height: 1.9 } as const;

/** Frame members are 120 mm box section; the deck top is y = 0. */
export const MEMBER = 0.12;
export const FOOT_BOTTOM_Y = -0.42;
