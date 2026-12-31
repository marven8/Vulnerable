import test from "node:test";
import assert from "node:assert/strict";
import {messageUsername,messageBody} from "../src/member-message-domain";
test("member request uses an exact pseudonym, never an email",()=>{
 assert.equal(messageUsername(" Example_user "),"example_user");
 assert.throws(()=>messageUsername("test@example.test"),/exact visible username/);
 assert.throws(()=>messageUsername("ab"),/exact visible username/);
});
test("message content is nonempty and bounded",()=>{
 assert.equal(messageBody("  fictional hello "),"fictional hello");
 assert.throws(()=>messageBody("  "),/1–1,000/);
 assert.throws(()=>messageBody("a".repeat(1001)),/1–1,000/);
});
