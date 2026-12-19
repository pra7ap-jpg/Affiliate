import inner from './_handlers/deal.mjs';
import { makeHandler } from './_adapter.mjs';
export const handler = makeHandler(inner);
