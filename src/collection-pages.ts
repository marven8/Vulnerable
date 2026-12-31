export const COLLECTION_PAGE_SIZE=25;
export const REPLY_PAGE_SIZE=10;
export type CollectionCursor={at:string;id:string};
export type CollectionPage<T>={items:T[];next:CollectionCursor|null};
export function splitCollectionPage<T extends {id:string}>(rows:T[],at:(row:T)=>string,size=COLLECTION_PAGE_SIZE):CollectionPage<T>{
 const items=rows.slice(0,size),last=items.at(-1);
 return {items,next:rows.length>size&&last?{at:at(last),id:last.id}:null};
}
export function appendCollectionPage<T extends {id:string}>(existing:T[],incoming:T[]){
 const seen=new Set(existing.map(x=>x.id));
 return [...existing,...incoming.filter(x=>{if(seen.has(x.id))return false;seen.add(x.id);return true;})];
}
export function pageArguments(cursor:CollectionCursor|null,size=COLLECTION_PAGE_SIZE){return {p_before_at:cursor?.at??null,p_before_id:cursor?.id??null,p_limit:size+1};}

export function collectionAccessLost(message:string){
 return ["Post unavailable","Response unavailable","Conversation unavailable","Account changed","Your account changed. Open the screen again.","Sign in required","Staff access required"].includes(message);
}
