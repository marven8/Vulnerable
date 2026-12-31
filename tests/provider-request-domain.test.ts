import test from "node:test";
import assert from "node:assert/strict";
import {canTransition} from "../src/provider-request-domain";
test("provider request decisions require a pending incoming request",()=>{
 assert.equal(canTransition("pending","outgoing","accepted"),false);
 assert.equal(canTransition("pending","incoming","accepted"),true);
 assert.equal(canTransition("accepted","incoming","declined"),false);
 assert.equal(canTransition("accepted","outgoing","cancelled"),true);
 assert.equal(canTransition("cancelled","incoming","accepted"),false);
});
