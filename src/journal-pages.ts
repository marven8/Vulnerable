export const JOURNAL_PAGE_SIZE=40;
export type JournalCursor={updatedAt:string;id:string};
type PageRow={id:string;updated_at:string};
/** Stable ordering for equal timestamps, without placing plaintext search
 * terms or journal content into the request. Cursor values come from rows. */
export function journalBeforeFilter(cursor:JournalCursor){
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(cursor.updatedAt)||
 !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cursor.id))throw new Error("Invalid journal page cursor.");
 return `updated_at.lt.${cursor.updatedAt},and(updated_at.eq.${cursor.updatedAt},id.lt.${cursor.id})`;
}
export function sliceJournalPage<T extends PageRow>(rows:T[]){
 const items=rows.slice(0,JOURNAL_PAGE_SIZE),last=items.at(-1);
 return {items,next:rows.length>JOURNAL_PAGE_SIZE&&last?{updatedAt:last.updated_at,id:last.id}:null};
}
/** Preserve existing entries when an older page overlaps a just-edited row. */
export function mergeJournalPage<T extends PageRow>(current:T[],older:T[]){
 const seen=new Set(current.map(x=>x.id));
 return [...current,...older.filter(x=>{if(seen.has(x.id))return false;seen.add(x.id);return true;})];
}
