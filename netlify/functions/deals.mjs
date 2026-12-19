import handler from './_handlers/deals.mjs';
import { run } from './_adapter.mjs';
export default (request) => run(handler, request);
