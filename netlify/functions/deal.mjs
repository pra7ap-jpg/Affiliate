import handler from './_handlers/deal.mjs';
import { run } from './_adapter.mjs';
export default (request) => run(handler, request);
