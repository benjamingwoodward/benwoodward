import { terraces, nightBus } from './terraces.js';
import { childhood, millpond } from './workbench.js';
import { training, lab } from './training.js';
import { commerce } from './commerce.js';

export function encounters(ctx) {
  childhood(ctx);
  millpond(ctx);
  training(ctx);
  lab(ctx);
  commerce(ctx);
  terraces(ctx);
  nightBus(ctx);
}
