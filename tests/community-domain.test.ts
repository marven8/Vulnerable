import test from "node:test";
import assert from "node:assert/strict";
import {validateCommunityDraft,validateCommunityResponse,validateSavedDraft} from "../src/community-domain";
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

test("validates draft titles independently of publication and keeps the optional title trimmed",()=>{
 const d={title:"  Draft title ",body:"",topic:null,audience:"limited",identity:"anonymous",allowedResponses:[]} as const;
 assert.equal(validateSavedDraft({...d,allowedResponses:[]}).title,"Draft title");
 assert.equal(validateSavedDraft({...d,allowedResponses:[]}).body,"");
 assert.throws(()=>validateCommunityDraft({...d,allowedResponses:[]}),/1–2,000/);
 assert.throws(()=>validateSavedDraft({...d,title:"",allowedResponses:[]}),/title or some writing/);
 assert.throws(()=>validateSavedDraft({...d,title:"a".repeat(101),allowedResponses:[]}),/100 characters/);
});
