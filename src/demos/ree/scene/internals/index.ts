import { buildM01 } from './M01';
import { buildM02 } from './M02';
import { buildM03 } from './M03';
import { buildM04 } from './M04';
import { buildM05 } from './M05';
import { buildM06 } from './M06';
import { buildM07 } from './M07';
import { buildM08 } from './M08';
import { buildM09 } from './M09';
import type { InternalsFactory } from './types';

/** Internals per physical module, built lazily on first drill-down. */
export const INTERNALS: Readonly<Record<string, InternalsFactory>> = {
  M01: buildM01,
  M02: buildM02,
  M03: buildM03,
  M04: buildM04,
  M05: buildM05,
  M06: buildM06,
  M07: buildM07,
  M08: buildM08,
  M09: buildM09,
};
