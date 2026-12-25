import {test} from "node:test";
import assert from "node:assert/strict";
import {appendCollectionPage,collectionAccessLost,pageArguments,splitCollectionPage} from "../src/collection-pages";
const rows=Array.from({length:26},(_,i)=>({id:String(i),createdAt:"2026-01-01T00:00:00Z"}));
test("collection sentinel retains exact timestamp and id despite timestamp ties",()=>{
 const result=splitCollectionPage(rows,r=>r.createdAt);
 assert.equal(result.items.length,25);
 assert.deepEqual(result.next,{at:rows[24].createdAt,id:"24"});
 assert.deepEqual(pageArguments(result.next),{p_before_at:rows[24].createdAt,p_before_id:"24",p_limit:26});
 assert.equal(splitCollectionPage(rows.slice(0,25),r=>r.createdAt).next,null);
 assert.deepEqual(splitCollectionPage([],()=>""),{items:[],next:null});
});
test("collection merge does not duplicate focused or overlapping rows",()=>{
 assert.deepEqual(appendCollectionPage([rows[0],rows[3]],[rows[1],rows[3],rows[1],rows[2]]).map(r=>r.id),["0","3","1","2"]);
});
test("only explicit loss of access invalidates cached rows",()=>{
 assert.equal(collectionAccessLost("Conversation unavailable"),true);
 assert.equal(collectionAccessLost("Account changed"),true);
 assert.equal(collectionAccessLost("Network timeout"),false);
});
