export const PROVIDER_CATEGORIES = ["licensed","coach","peer","other"] as const;
export type ProviderCategory = typeof PROVIDER_CATEGORIES[number];
export const CATEGORY_LABELS: Record<ProviderCategory,string> = {
 licensed:"Licensed therapists and counselors",coach:"Coaches and personal development",peer:"Peer-support specialists",other:"Other qualified support"
};
export type Provider = {id:string;category:ProviderCategory;displayName:string;focus:string;location:string;acceptingNew:boolean;allowsRequests?:boolean;contactUrl:string|null;verifiedUntil:string;saved:boolean};
export type ProviderDraft = {category:ProviderCategory;displayName:string;focus:string;location:string;acceptingNew:boolean;contactUrl:string;credentialReference:string};
export type Application = Omit<Provider,"saved"|"verifiedUntil"> & {credentialReference:string;status:"pending"|"approved"|"rejected"|"suspended";verifiedUntil:string|null};
export type Capabilities = {moderator:boolean;providerReviewer:boolean};
export type Report = {id:string;reason:string;createdAt:string;kind:"post"|"response";body:string|null;publicLabel:string|null};
export const EMPTY_PROVIDER:ProviderDraft = {category:"licensed",displayName:"",focus:"",location:"",acceptingNew:false,contactUrl:"",credentialReference:""};
export function safeContactUrl(value:string|null):string|null {
 if(!value||value.length>500||!/^https:\/\/[^\s@\\]+$/i.test(value))return null;
 try{const u=new URL(value);return u.protocol==="https:"&&u.hostname&&!u.username&&!u.password?u.href:null;}catch{return null;}
}
export function validateProviderDraft(input:ProviderDraft):ProviderDraft {
 if(!PROVIDER_CATEGORIES.includes(input.category))throw new Error("Choose a provider category.");
 const d={...input,displayName:input.displayName.trim(),focus:input.focus.trim(),location:input.location.trim(),contactUrl:input.contactUrl.trim(),credentialReference:input.credentialReference.trim()};
 for(const [name,value,max] of [["Public name",d.displayName,80],["Focus",d.focus,500],["Location",d.location,120],["Credential reference",d.credentialReference,300]] as const)
  if(!value||value.length>max)throw new Error(name+" must contain 1–"+max+" characters.");
 if(d.contactUrl&&!safeContactUrl(d.contactUrl))throw new Error("Enter a valid HTTPS contact website or leave it blank.");
 return d;
}
export function reviewNote(value:string):string {
 const n=value.trim();if(!n||n.length>500)throw new Error("Enter a review note of 1–500 characters.");return n;
}
export function reviewExpiry(value:string,now=new Date()):string {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))throw new Error("Enter a future verification date (YYYY-MM-DD).");
 const expiry=new Date(value+"T00:00:00.000Z");
 if(!Number.isFinite(expiry.getTime())||expiry.toISOString().slice(0,10)!==value||expiry<=now||expiry.getTime()>now.getTime()+730*86400000)throw new Error("Choose a valid date within the next two years.");
 return expiry.toISOString();
}
