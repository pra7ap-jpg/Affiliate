import handler from './_handlers/add-deal.mjs';
import { run } from './_adapter.mjs';
export default (request) => run(handler, request);
