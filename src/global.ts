// The <script> tag build (window.Toastcraft). There's no bundler to import designs with,
// so every design is loaded and also available as Toastcraft.designs.
import { allDesigns } from './designs';
import { registerDesign } from './styles';

allDesigns.forEach((d) => registerDesign(d));

export * from './index';
export { default } from './index';
export * as designs from './designs';
