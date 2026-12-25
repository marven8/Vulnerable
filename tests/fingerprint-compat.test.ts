import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import path from "node:path";

// Regression coverage for the narrowly scoped security override of Expo
// Fingerprint's minimatch dependency. These are build-time path rules,
// not application authorization rules.
test("patched fingerprint matcher preserves common ignore and exception rules",()=>{
 const req=createRequire(path.join(process.cwd(),"package.json"));
 const fingerprintPath=path.join(path.dirname(req.resolve("@expo/fingerprint")),"utils/Path.js");
 const api=req(fingerprintPath) as {isIgnoredPath:(file:string,patterns:string[])=>boolean};
 const fromFingerprint=createRequire(fingerprintPath);
 assert.equal(fromFingerprint("minimatch/package.json").version,"11.0.23");
 const fixtures:[string,string[],boolean][]=[
 ["node_modules/@expo/a/package.json",["**/node_modules/**"],true],
 [".env",["**/.env"],true],
 ["app/main.tsx",["app/**/*","!app/keep.tsx"],true],
 ["app/keep.tsx",["app/**/*","!app/keep.tsx"],false],
 ["src/.hidden",["**/.*"],true],
 ["src/app.ts",["**/{app,src}/**"],true],
 ["README.md",["**/*.tsx"],false],
 ["app/special[1].tsx",["**/special\\[1\\].tsx"],true],
 ];
 for(const [file,patterns,expected] of fixtures)assert.equal(api.isIgnoredPath(file,patterns),expected,file);
});
