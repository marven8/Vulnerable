export const FEED_PAGE_SIZE=25;
export type FeedCursor={createdAt:string;id:string};
type FeedRow={id:string;createdAt:string};
export function sliceFeedPage<T extends FeedRow>(rows:T[]){
 const items=rows.slice(0,FEED_PAGE_SIZE),last=items.at(-1);
 return {items,next:rows.length>FEED_PAGE_SIZE&&last?{createdAt:last.createdAt,id:last.id}:null};
}
export function mergeFeedPage<T extends FeedRow>(current:T[],older:T[]){
 const seen=new Set(current.map(x=>x.id));
 return [...current,...older.filter(x=>{if(seen.has(x.id))return false;seen.add(x.id);return true;})];
}
