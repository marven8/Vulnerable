import test from "node:test";
import assert from "node:assert/strict";
import {createJournalSessionFence} from "../src/journal-session";

test("backgrounding invalidates the current journal lookup and previous unlock",()=>{
 const gate=createJournalSessionFence();
 const first=gate.begin();
 assert.equal(gate.accepts(first),true);
 gate.suspend();
 assert.equal(gate.isActive(),false);
 assert.equal(gate.accepts(first),false);
 const foreground=gate.begin();
 assert.equal(gate.accepts(first),false);
 assert.equal(gate.accepts(foreground),true);
});
test("late setup results cannot reopen a newly focused journal session",()=>{
 const gate=createJournalSessionFence();
 const old=gate.begin();
 gate.suspend();const recheck=gate.begin();
 assert.notEqual(old,recheck);
 assert.equal(gate.accepts(old),false);
 assert.equal(gate.accepts(recheck),true);
 gate.suspend();
 assert.equal(gate.accepts(recheck),false);
});
