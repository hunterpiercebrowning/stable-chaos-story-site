/**
 * Interactive demos reachable from a node's focus card, keyed by node id. The
 * path is a top-level route (see routes.tsx) that lazy-loads the demo, so its
 * code and three.js scene stay out of the shell until someone asks for them.
 */
export const DEMO_PATH_BY_NODE: Readonly<Record<string, string>> = {
  'rare-earth-biomining': '/demo/ree-bioseparation',
};
