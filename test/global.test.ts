import { describe, expect, it } from 'vitest';
import * as Toastcraft from '../src/global';

// The <script> tag build has no way to import designs, so it loads all of them.
describe('script tag build', () => {
  it('loads every design and exposes them as Toastcraft.designs', () => {
    expect(Toastcraft.listDesigns().sort()).toEqual([...Toastcraft.builtInDesigns].sort());
    expect(Toastcraft.designs.allDesigns.length).toBe(14);
    expect(typeof Toastcraft.default).toBe('function');
  });
});
