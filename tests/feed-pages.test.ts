import {test} from "node:test";
import assert from "node:assert/strict";
import {FEED_PAGE_SIZE,sliceFeedPage,mergeFeedPage} from "../src/feed-pages";
test("feed page retains the final visible timestamp and UUID rather than the extra sentinel",()=>{
 const rows=Array.from({length:FEED_PAGE_SIZE+1},(_,i)=>({id:String(i),createdAt:"2026-12-25T00:00:00Z"}));
 const page=sliceFeedPage(rows);
 assert.equal(page.items.length,FEED_PAGE_SIZE);
 assert.deepEqual(page.next,{createdAt:rows[24].createdAt,id:"24"});
 assert.equal(sliceFeedPage(rows.slice(0,25)).next,null);
});
test("feed page overlap preserves existing entries and never duplicates or replaces them",()=>{
 const first=[{id:"1",createdAt:"a",title:"fresh"},{id:"2",createdAt:"a",title:"two"}];
 assert.deepEqual(mergeFeedPage(first,[{id:"1",createdAt:"a",title:"old"},{id:"3",createdAt:"a",title:"three"},{id:"3",createdAt:"a",title:"three"}]),[...first,{id:"3",createdAt:"a",title:"three"}]);
});
