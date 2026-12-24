import {xchacha20poly1305} from "@noble/ciphers/chacha";
export const JOURNAL_FORMAT = 1 as const;
export const JOURNAL_MAX_LENGTH = 12000;
export type Envelope = {format_version:1;nonce:string;ciphertext:string};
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
const aad=(owner:string,id:string)=>encode(JSON.stringify(["vulnerable-journal",JOURNAL_FORMAT,owner,id]));
export function sealJournal(key:Uint8Array,owner:string,id:string,text:string,random:RandomBytes):Envelope{
 if(key.length!==32||!owner||!id)throw new Error("Invalid journal key or identity.");
 const nonce=random(24);
 if(nonce.length!==24)throw new Error("Secure random generator unavailable.");
 return {format_version:JOURNAL_FORMAT,nonce:hex(nonce),ciphertext:hex(xchacha20poly1305(key,nonce,aad(owner,id)).encrypt(encode(text)))};
}
export function openJournal(key:Uint8Array,owner:string,id:string,envelope:Envelope):string{
 if(envelope.format_version!==JOURNAL_FORMAT||key.length!==32)throw new Error("Unsupported journal format.");
 return decode(xchacha20poly1305(key,fromHex(envelope.nonce),aad(owner,id)).decrypt(fromHex(envelope.ciphertext)));
}
export function createKeyCheck(key:Uint8Array,owner:string,random:RandomBytes):Envelope{return sealJournal(key,owner,"key-check",keyCheckText,random);}
export function verifyKeyCheck(key:Uint8Array,owner:string,check:Envelope):boolean{
 try{return openJournal(key,owner,"key-check",check)===keyCheckText;}catch{return false;}
}
