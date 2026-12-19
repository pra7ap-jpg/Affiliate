import inner from './_handlers/add-deal.mjs';
import { makeHandler } from './_adapter.mjs';
export const handler = makeHandler(inner);
