import {test} from "node:test";
import assert from "node:assert/strict";
import {createRetryKey} from "../src/retry-key";
test("an unacknowledged operation uses the same request ID; success permits an intentional identical submission",()=>{
 let n=0;const k=createRetryKey(()=>String(++n));const payload=["actor","publish",{body:"fixture"}];
 const first=k.forPayload(payload);
 assert.equal(k.forPayload(payload),first);
 assert.equal(n,1);
 k.complete(first);
 assert.notEqual(k.forPayload(payload),first);
});
test("different content, actor, or target never shares a retry ID; stale completion cannot clear a later request",()=>{
 let n=0;const k=createRetryKey(()=>String(++n));
 const a=k.forPayload(["a","reply",{post:"p",body:"fixture"}]);
 const b=k.forPayload(["a","reply",{post:"q",body:"fixture"}]);
 assert.notEqual(a,b);
 k.complete(a);
 assert.equal(k.forPayload(["a","reply",{post:"q",body:"fixture"}]),b);
 const c=k.forPayload(["b","reply",{post:"q",body:"fixture"}]);
 assert.notEqual(b,c);
 k.clear();
 assert.notEqual(k.forPayload(["b","reply",{post:"q",body:"fixture"}]),c);
});
