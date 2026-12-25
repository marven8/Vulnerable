import {useCallback,useRef,useState} from "react";
import {useFocusEffect} from "expo-router";
import {appendCollectionPage,collectionAccessLost,type CollectionPage,type CollectionCursor} from "./collection-pages";
/** A focus-scoped collection. A new query, refresh, blur or account change
 * invalidates all in-flight pages. Failure on a later page keeps earlier rows. */
export function usePagedCollection<T extends {id:string}>(fetchPage:(cursor:CollectionCursor|null)=>Promise<CollectionPage<T>>,enabled=true){
 const [items,setItems]=useState<T[]>([]),[next,setNext]=useState<CollectionCursor|null>(null),[loading,setLoading]=useState(enabled),[loadingMore,setLoadingMore]=useState(false),[error,setError]=useState(""),[pageError,setPageError]=useState(""),[revision,setRevision]=useState(0);
 const generation=useRef(0),lock=useRef(false);
 const refresh=useCallback(()=>{++generation.current;lock.current=false;setItems([]);setNext(null);setError("");setPageError("");setLoading(enabled);setLoadingMore(false);setRevision(n=>n+1);},[enabled]);
 useFocusEffect(useCallback(()=>{
  const token=++generation.current;lock.current=false;
  setItems([]);setNext(null);setLoadingMore(false);setError("");setPageError("");setLoading(enabled);
  if(enabled)void fetchPage(null).then(p=>{if(token===generation.current){setItems(p.items);setNext(p.next);}}).catch(e=>{if(token===generation.current)setError(e instanceof Error?e.message:"Could not load items.");}).finally(()=>{if(token===generation.current)setLoading(false);});
  return()=>{++generation.current;lock.current=false;};
 },[fetchPage,enabled,revision]));
 const more=async()=>{
  if(!enabled||!next||loading||lock.current)return;
  const token=generation.current;lock.current=true;setLoadingMore(true);setPageError("");
  try{const p=await fetchPage(next);if(token===generation.current){setItems(v=>appendCollectionPage(v,p.items));setNext(p.next);}}
  catch(e){if(token===generation.current){const message=e instanceof Error?e.message:"Could not load more items.";if(collectionAccessLost(message)){setItems([]);setNext(null);setError(message);}else setPageError(message);}}
  finally{if(token===generation.current){lock.current=false;setLoadingMore(false);}}
 };
 return {items,next,loading,loadingMore,error,pageError,refresh,more};
}
