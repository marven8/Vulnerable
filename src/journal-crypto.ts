import {xchacha20poly1305} from "@noble/ciphers/chacha";
export const JOURNAL_FORMAT = 1 as const;
export const JOURNAL_MAX_LENGTH = 12000;
export type Envelope = {format_version:1|2;nonce:string;ciphertext:string};
export type JournalRecord = Envelope & {id:string;user_id:string;created_at:string;updated_at:string};
export type RandomBytes=(length:number)=>Uint8Array;
export function hex(bytes:Uint8Array):string{return Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");}
export function fromHex(value:string):Uint8Array{
 if(!/^(?:[0-9a-f]{2})+$/i.test(value))throw new Error("Invalid encoded bytes.");
 return Uint8Array.from(value.match(/../g)!,s=>parseInt(s,16));
}
// UTF-8 conversion independent of optional browser TextEncoder globals on Hermes.
function encode(value:string):Uint8Array{
 const escaped=encodeURIComponent(value);
 const out:number[]=[];
 for(let i=0;i<escaped.length;i++){if(escaped[i]==="%"){out.push(parseInt(escaped.slice(i+1,i+3),16));i+=2;}else out.push(escaped.charCodeAt(i));}
 return Uint8Array.from(out);
}
function decode(bytes:Uint8Array):string{return decodeURIComponent(Array.from(bytes,b=>"%"+b.toString(16).padStart(2,"0")).join(""));}
export function parseRecoveryKey(code:string):Uint8Array{
 const clean=code.replace(/[\s-]/g,"").toLowerCase();
 if(!/^[0-9a-f]{64}$/.test(clean))throw new Error("Enter the 64-character recovery code.");
 return fromHex(clean);
}
const keyCheckText="The Vulnerable journal v1";
const aad=(owner:string,id:string,version:1|2=JOURNAL_FORMAT)=>encode(JSON.stringify(["vulnerable-journal",version,owner,id]));
export function sealJournal(key:Uint8Array,owner:string,id:string,text:string,random:RandomBytes):Envelope{
 if(key.length!==32||!owner||!id)throw new Error("Invalid journal key or identity.");
 const nonce=random(24);
 if(nonce.length!==24)throw new Error("Secure random generator unavailable.");
 return {format_version:JOURNAL_FORMAT,nonce:hex(nonce),ciphertext:hex(xchacha20poly1305(key,nonce,aad(owner,id)).encrypt(encode(text)))};
}
export function openJournal(key:Uint8Array,owner:string,id:string,envelope:Envelope):string{
 if((envelope.format_version!==1&&envelope.format_version!==2)||key.length!==32)throw new Error("Unsupported journal format.");
 return decode(xchacha20poly1305(key,fromHex(envelope.nonce),aad(owner,id,envelope.format_version)).decrypt(fromHex(envelope.ciphertext)));
}
export function createKeyCheck(key:Uint8Array,owner:string,random:RandomBytes):Envelope{return sealJournal(key,owner,"key-check",keyCheckText,random);}
export function verifyKeyCheck(key:Uint8Array,owner:string,check:Envelope):boolean{
 try{return check.format_version===1&&openJournal(key,owner,"key-check",check)===keyCheckText;}catch{return false;}
}

export const JOURNAL_CATEGORIES=["Reflection","Gratitude","Personal growth","Other"] as const;
export type JournalPayload={title:string;body:string;category:typeof JOURNAL_CATEGORIES[number];favorite:boolean;status:"draft"|"saved"};
export const blankJournalPayload:JournalPayload={title:"",body:"",category:"Reflection",favorite:false,status:"draft"};
function validatePayload(value:unknown):JournalPayload{
 if(!value||typeof value!=="object")throw new Error("Invalid encrypted journal data.");
 const p=value as JournalPayload;
 if(typeof p.title!=="string"||p.title.length>100||typeof p.body!=="string"||p.body.length>JOURNAL_MAX_LENGTH||!JOURNAL_CATEGORIES.includes(p.category)||typeof p.favorite!=="boolean"||!["draft","saved"].includes(p.status))throw new Error("Invalid encrypted journal data.");
 return {title:p.title,body:p.body,category:p.category,favorite:p.favorite,status:p.status};
}
export function sealJournalPayload(key:Uint8Array,owner:string,id:string,payload:JournalPayload,random:RandomBytes):Envelope{
 const clean=validatePayload(payload);
 if(!clean.title.trim()&&!clean.body.trim()||clean.status==="saved"&&!clean.body.trim())throw new Error("Add writing before saving.");
 if(key.length!==32||!owner||!id)throw new Error("Invalid journal key or identity.");
 const bytes=encode(JSON.stringify(clean));
 if(bytes.length>49984)throw new Error("This entry is too large to encrypt. Shorten your writing.");
 const nonce=random(24);if(nonce.length!==24)throw new Error("Secure random generator unavailable.");
 return {format_version:2,nonce:hex(nonce),ciphertext:hex(xchacha20poly1305(key,nonce,aad(owner,id,2)).encrypt(bytes))};
}
export function openJournalPayload(key:Uint8Array,owner:string,id:string,envelope:Envelope):JournalPayload{
 const plaintext=openJournal(key,owner,id,envelope);
 // Version one stored raw body text; preserve it exactly, without guessing its structure.
 return envelope.format_version===1?{...blankJournalPayload,body:plaintext,status:"saved"}:validatePayload(JSON.parse(plaintext));
}
