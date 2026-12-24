import test from "node:test";
import assert from "node:assert/strict";
import {validateCommunityDraft,validateCommunityResponse} from "../src/community-domain";
test("validates drafts and preserves optional topic, audience, identity and consent to responses",()=>{
 const input={body:"  hello  ",topic:null,audience:"limited",identity:"anonymous",allowedResponses:["support","support"]} as const;
 assert.deepEqual(validateCommunityDraft({...input,allowedResponses:[...input.allowedResponses]}),{body:"hello",topic:null,audience:"limited",identity:"anonymous",allowedResponses:["support"]});
 assert.throws(()=>validateCommunityDraft({...input,body:"  ",allowedResponses:[]}),/1–2,000/);
});
test("rejects response types the post author did not request",()=>{
 assert.equal(validateCommunityResponse("  Support  ","support",["support"]),"Support");
 assert.throws(()=>validateCommunityResponse("Advice","advice",["support"]),/not invited/);
 assert.throws(()=>validateCommunityResponse(" ","support",["support"]),/1–1,000/);
});
