import test from "node:test";
import assert from "node:assert/strict";
import {JOURNAL_PAGE_SIZE,journalBeforeFilter,sliceJournalPage,mergeJournalPage} from "../src/journal-pages";
const timestamp="2026-12-25T13:30:00.123456+00:00";
const row=(i:number)=>({id:`00000000-0000-4000-8000-${i.toString(16).padStart(12,"0")}`,updated_at:timestamp,body:"fictional"});
test("journal pagination retains a stable tie-breaker and signals older rows",()=>{
 const rows=Array.from({length:JOURNAL_PAGE_SIZE+1},(_,i)=>row(JOURNAL_PAGE_SIZE+1-i));
 const page=sliceJournalPage(rows);
 assert.equal(page.items.length,JOURNAL_PAGE_SIZE);
 assert.deepEqual(page.next,{updatedAt:timestamp,id:rows[JOURNAL_PAGE_SIZE-1].id});
 assert.equal(sliceJournalPage(rows.slice(0,5)).next,null);
 assert.match(journalBeforeFilter(page.next!),/updated_at\.lt\./);
 assert.ok(journalBeforeFilter(page.next!).endsWith(`id.lt.${page.next!.id})`));
 assert.throws(()=>journalBeforeFilter({updatedAt:timestamp,id:"invalid,or()"}));
});
test("older-page merging never overwrites a locally edited entry",()=>{
 const updated={...row(1),body:"new saved value"};
 assert.deepEqual(mergeJournalPage([updated],[row(1),row(2),row(2)]),[updated,row(2)]);
});
