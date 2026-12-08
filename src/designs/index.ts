// Every built-in design except `minimal` (the default, always included). Import only the ones you use:
//
//   import { glass } from 'toastcraft/designs';
//   const toast = createToaster({ designs: [glass], design: 'glass' });
// Each design is a plain object with no function calls, so bundlers drop the ones you don't import.
import type { Design } from '../types';
import { pastel } from './pastel';
import { glass } from './glass';
import { neon } from './neon';
import { brutalist } from './brutalist';
import { material } from './material';
import { island } from './island';
import { terminal } from './terminal';
import { classic } from './classic';
import { gradient } from './gradient';
import { outline } from './outline';
import { paper } from './paper';
import { neumorphic } from './neumorphic';
import { stripe } from './stripe';
import { editorial } from './editorial';

export { pastel, glass, neon, brutalist, material, island, terminal, classic, gradient, outline, paper, neumorphic, stripe, editorial };

/** All 14 designs. Handy for playgrounds; in an app, import only the ones you use. */
export const allDesigns: Design[] = [pastel, glass, neon, brutalist, material, island, terminal, classic, gradient, outline, paper, neumorphic, stripe, editorial];
