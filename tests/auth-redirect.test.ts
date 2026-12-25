import test from "node:test";
import assert from "node:assert/strict";
import {authRedirect} from "../src/auth-redirect";
test("native verification and reset use the app scheme",()=>{
 assert.equal(authRedirect("ios",undefined),"thevulnerable://auth/callback");
 assert.equal(authRedirect("android",undefined,true),"thevulnerable://auth/callback?type=recovery");
});
test("web verification and reset use the same secure browser origin",()=>{
 assert.equal(authRedirect("web","https://preview.example"),"https://preview.example/auth/callback");
 assert.equal(authRedirect("web","http://127.0.0.1:4173",true),"http://127.0.0.1:4173/auth/callback?type=recovery");
 for(const x of ["http://example.com","javascript:alert(1)","https://example.com/a",undefined])assert.throws(()=>authRedirect("web",x));
});
