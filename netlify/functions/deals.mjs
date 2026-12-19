import inner from './_handlers/deals.mjs';
import { makeHandler } from './_adapter.mjs';
export const handler = makeHandler(inner);
