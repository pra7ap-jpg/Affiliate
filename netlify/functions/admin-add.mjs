import handler from './_handlers/admin-add.mjs';
import { run } from './_adapter.mjs';
export default (request) => run(handler, request);
