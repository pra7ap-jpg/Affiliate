import inner from './_handlers/admin-add.mjs';
import { makeHandler } from './_adapter.mjs';
export const handler = makeHandler(inner);
