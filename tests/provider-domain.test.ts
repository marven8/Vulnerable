import test from "node:test";
import assert from "node:assert/strict";
import {EMPTY_PROVIDER,validateProviderDraft,safeContactUrl,reviewExpiry,reviewNote} from "../src/provider-domain";
test("provider application trims mandatory fields and keeps the category distinct",()=>{
 const d=validateProviderDraft({...EMPTY_PROVIDER,category:"peer",displayName:" Peer specialist ",focus:" Support ",location:" Remote ",credentialReference:" Training record ",contactUrl:" https://example.test/ "});
 assert.equal(d.category,"peer");assert.equal(d.displayName,"Peer specialist");assert.equal(d.credentialReference,"Training record");assert.equal(d.contactUrl,"https://example.test/");
 assert.throws(()=>validateProviderDraft({...EMPTY_PROVIDER,displayName:"Test"}),/Focus/);
 assert.throws(()=>validateProviderDraft({...d,credentialReference:" "}),/Credential reference/);
});
test("provider contact refuses non-HTTPS, credentials and malformed URLs",()=>{
 for(const x of ["javascript:alert(1)","http://example.test","https://person@example.test","https://","https://example.test\\bad","https://example.test/space here"])assert.equal(safeContactUrl(x),null,x);
 assert.equal(safeContactUrl("https://example.test/contact"),"https://example.test/contact");
});
test("staff reviews require independent notes and valid future dates",()=>{
 const now=new Date("2026-12-24T12:00:00Z");
 assert.equal(reviewNote(" Evidence checked "),"Evidence checked");assert.throws(()=>reviewNote("  "));
 assert.equal(reviewExpiry("2027-12-24",now),"2027-12-24T00:00:00.000Z");
 for(const x of ["2026-12-24","2027-02-30","2030-01-01","tomorrow"])assert.throws(()=>reviewExpiry(x,now));
});
