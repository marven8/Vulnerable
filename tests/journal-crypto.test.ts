import test from "node:test";
import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {sealJournal,openJournal,createKeyCheck,verifyKeyCheck,parseRecoveryKey,hex} from "../src/journal-crypto";
const key=Uint8Array.from(randomBytes(32)),rng=(length:number)=>Uint8Array.from(randomBytes(length));
test("journal encryption round trips Unicode with independent fresh nonces",()=>{
 const text="Private reflection — 💜 こんにちは";
 const a=sealJournal(key,"owner","entry",text,rng),b=sealJournal(key,"owner","entry",text,rng);
 assert.notEqual(a.nonce,b.nonce);assert.notEqual(a.ciphertext,b.ciphertext);
 assert.ok(!JSON.stringify(a).includes(text));
 assert.equal(openJournal(key,"owner","entry",a),text);
});
test("journal encryption authenticates ciphertext, owner, entry and key",()=>{
 const a=sealJournal(key,"owner","entry","sample",rng);
 const changed={...a,ciphertext:(a.ciphertext[0]==="a"?"b":"a")+a.ciphertext.slice(1)};
 assert.throws(()=>openJournal(key,"owner","entry",changed));
 assert.throws(()=>openJournal(key,"other","entry",a));
 assert.throws(()=>openJournal(key,"owner","other",a));
 assert.throws(()=>openJournal(rng(32),"owner","entry",a));
});
test("recovery code verifies correct account and never uses plaintext key as envelope",()=>{
 const code=hex(key),check=createKeyCheck(key,"owner",rng);
 assert.ok(verifyKeyCheck(parseRecoveryKey(code),"owner",check));
 assert.ok(!verifyKeyCheck(parseRecoveryKey(code),"other",check));
 assert.ok(!verifyKeyCheck(rng(32),"owner",check));
 assert.ok(!JSON.stringify(check).includes(code));
 assert.throws(()=>parseRecoveryKey("12345"));
});
