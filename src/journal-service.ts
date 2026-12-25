import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import {supabase} from "./supabase";
import {createKeyCheck,verifyKeyCheck,sealJournalPayload,openJournalPayload,parseRecoveryKey,hex,type Envelope,type JournalRecord,type JournalPayload} from "./journal-crypto";
import {JOURNAL_PAGE_SIZE,journalBeforeFilter,sliceJournalPage,type JournalCursor} from "./journal-pages";
const storageKey=(user:string)=>"journal.v1."+user;
const random=(length:number)=>Crypto.getRandomValues(new Uint8Array(length));
async function clientFor(owner:string){
 if(!supabase)throw new Error("Connect the development Supabase project first.");
 const {data,error}=await supabase.auth.getUser();
 if(error||data.user?.id!==owner)throw new Error("Your account changed. Reopen the journal.");
 return supabase;
}
export function createRecoveryCode():string{return hex(random(32));}
export async function fetchKeyCheck(owner:string):Promise<Envelope|null>{
 const c=await clientFor(owner);
 const {data,error}=await c.from("journal_key_checks").select("format_version,nonce,ciphertext").eq("user_id",owner).maybeSingle();
 if(error)throw new Error("Could not check journal setup. Try again.");
 return data as Envelope|null;
}
export async function loadJournalKey(owner:string,check:Envelope):Promise<Uint8Array|null>{
 const saved=await SecureStore.getItemAsync(storageKey(owner));
 if(!saved)return null;
 try{const key=parseRecoveryKey(saved);return verifyKeyCheck(key,owner,check)?key:null;}catch{return null;}
}
export async function setupJournal(owner:string,code:string):Promise<Uint8Array>{
 const key=parseRecoveryKey(code);
 const existing=await fetchKeyCheck(owner);
 if(existing)throw new Error("A journal key already exists. Recover it instead.");
 const c=await clientFor(owner);
 const {error}=await c.from("journal_key_checks").insert({user_id:owner,...createKeyCheck(key,owner,random)});
 if(error)throw new Error("Could not initialize the journal. If another device initialized it, use recovery.");
 await SecureStore.setItemAsync(storageKey(owner),hex(key),{keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY});
 return key;
}
export async function recoverJournal(owner:string,code:string,check:Envelope):Promise<Uint8Array>{
 const key=parseRecoveryKey(code);
 if(!verifyKeyCheck(key,owner,check))throw new Error("Recovery code does not match this journal.");
 await clientFor(owner);
 await SecureStore.setItemAsync(storageKey(owner),hex(key),{keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY});
 return key;
}
export type OpenEntry=JournalRecord&JournalPayload;
export async function listJournalEntries(owner:string,key:Uint8Array,cursor:JournalCursor|null=null):Promise<{items:OpenEntry[];next:JournalCursor|null}>{
 const c=await clientFor(owner);
 let query=c.from("encrypted_journal_entries").select("id,user_id,format_version,nonce,ciphertext,created_at,updated_at").eq("user_id",owner);
 if(cursor)query=query.or(journalBeforeFilter(cursor));
 const {data,error}=await query.order("updated_at",{ascending:false}).order("id",{ascending:false}).limit(JOURNAL_PAGE_SIZE+1);
 if(error)throw new Error("Could not load journal entries.");
 const page=sliceJournalPage((data??[]) as JournalRecord[]);
 return {items:page.items.map(row=>({...row,...openJournalPayload(key,owner,row.id,row)})),next:page.next};
}
export function newJournalId():string{return Crypto.randomUUID();}
export async function saveJournalEntry(owner:string,key:Uint8Array,id:string,payload:JournalPayload,previousVersion:string|null):Promise<OpenEntry>{
 // Capture authenticated ciphertext before any await. A background/lock event
 // may clear the owned key buffer while the network request is in flight.
 const encrypted=sealJournalPayload(key,owner,id,payload,random);
 const c=await clientFor(owner);
 const result=previousVersion
 ?await c.from("encrypted_journal_entries").update(encrypted).eq("id",id).eq("user_id",owner).eq("updated_at",previousVersion).select("id,user_id,format_version,nonce,ciphertext,created_at,updated_at").maybeSingle()
 :await c.from("encrypted_journal_entries").insert({id,user_id:owner,...encrypted}).select("id,user_id,format_version,nonce,ciphertext,created_at,updated_at").single();
 if(result.error||!result.data)throw new Error("Journal not saved. Check your connection or reopen if it was edited on another device.");
 return {...result.data as JournalRecord,...payload};
}
export async function deleteJournalEntry(owner:string,id:string,previousVersion:string){
 const c=await clientFor(owner);
 const {data,error}=await c.from("encrypted_journal_entries").delete().eq("user_id",owner).eq("id",id).eq("updated_at",previousVersion).select("id").maybeSingle();
 if(error||!data)throw new Error("Could not remove this entry. Reopen the journal and try again.");
}
