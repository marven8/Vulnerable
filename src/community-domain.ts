import type { IdentityMode } from "./profile-identity";
import type { PostAudience } from "./post-audience";
import { EXPLORE_TOPICS, VENT_MAX_LENGTH } from "./recovered-screen-content";

export const RESPONSE_TYPES = ["support", "perspective", "advice"] as const;
export type ResponseType = typeof RESPONSE_TYPES[number];
export const RESPONSE_LABELS: Record<ResponseType,string> = {support:"Support",perspective:"Share perspective",advice:"Give advice"};
export type CommunityPost = {id:string; title:string|null; revision:number; updatedAt:string; body:string; topic:string|null; audience:PostAudience; allowedResponses:ResponseType[]; identityMode:IdentityMode; publicLabel:string; createdAt:string; isMine:boolean; responseCount:number};
export type CommunityResponse = {id:string; parentResponseId:string|null; body:string; responseType:ResponseType; identityMode:IdentityMode; publicLabel:string; createdAt:string; isMine:boolean};
export type Invitation = {id:string;postId:string;label:string;status:"pending"|"accepted"|"declined"|"revoked";incoming:boolean;createdAt:string};
export type CommunityBlock = {id:string;label:string;createdAt:string};
export type Notice = {id:string;postId:string;responseType:ResponseType;createdAt:string;readAt:string|null};
export type Preferences = Record<ResponseType,boolean>;
export type PostDraft = {title?:string|null; body:string;topic:string|null;audience:PostAudience;identity:IdentityMode;allowedResponses:ResponseType[]};

export type SavedDraft = PostDraft & {id:string; revision:number; createdAt:string; updatedAt:string};
export type DraftVersion = {id:string; revision:number; updatedAt:string};

export function validateCommunityDraft(draft:PostDraft): PostDraft {
  if ((draft.title?.length??0)>100) throw new Error("Use a title of 100 characters or fewer.");
  if (!draft.body.trim() || draft.body.length>VENT_MAX_LENGTH) throw new Error("Enter 1–2,000 characters.");
  if (draft.topic!==null && !(EXPLORE_TOPICS as readonly string[]).includes(draft.topic)) throw new Error("Choose a valid topic.");
  if (!["community","limited"].includes(draft.audience) || !["anonymous","pseudonymous","personal"].includes(draft.identity)) throw new Error("Choose a valid identity and audience.");
  if (draft.allowedResponses.some(t=>!RESPONSE_TYPES.includes(t))) throw new Error("Choose valid response types.");
  return {...draft,...(draft.title!==undefined?{title:draft.title?.trim()||null}:{}),body:draft.body.trim(),allowedResponses:[...new Set(draft.allowedResponses)]};
}
export function validateCommunityResponse(body:string,type:ResponseType,allowed:readonly ResponseType[]):string {
  if (!body.trim() || body.length>1000) throw new Error("Enter 1–1,000 characters.");
  if (!allowed.includes(type)) throw new Error("This response type is not invited.");
  return body.trim();
}

export function validateSavedDraft(draft:PostDraft):PostDraft {
 if(!draft.title?.trim()&&!draft.body.trim())throw new Error("Add a title or some writing before saving.");
 if(draft.body.length>VENT_MAX_LENGTH)throw new Error("Enter no more than 2,000 characters.");
 const checked=validateCommunityDraft({...draft,body:draft.body.trim()||"temporary validation"});
 return {...checked,body:draft.body.trim()};
}
