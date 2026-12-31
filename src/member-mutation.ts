import {randomUUID} from "expo-crypto";
import {createRetryKey} from "./retry-key";
import {supabase} from "./supabase";
const safe=["Set a username in your profile before posting pseudonymously","Post unavailable","This response type is not invited","Account changed","Sign in required","Draft unavailable or changed","Response unavailable","Conversation unavailable","Message send limit reached","Request key already used for different content"];
// One instance per mounted composer/action and account. The validated payload
// is kept in memory only until a success, changed input, or unmount.
export function createMemberMutation(){
 const retry=createRetryKey(randomUUID);
 return {
  async run<T>(actor:string,operation:"publish_post"|"save_draft"|"publish_response"|"send_message",payload:Record<string,unknown>):Promise<T>{
   const key=retry.forPayload([actor,operation,payload]);
   if(!supabase)throw new Error("Connect the development backend.");
   const {data:session,error:authError}=await supabase.auth.getUser();
   if(authError||session.user?.id!==actor)throw new Error("Your account could not be confirmed. Check your connection or sign in again.");
   const {data,error}=await supabase.rpc("apply_member_mutation",{p_operation:operation,p_request:key,p_payload:payload,p_expected_actor:actor});
   if(error)throw new Error(safe.includes(error.message)?error.message:"The result could not be confirmed. Retry with the same content to avoid a duplicate.");
   retry.complete(key);
   return data as T;
  },
  clear:retry.clear,
 };
}

export type MemberMutation=ReturnType<typeof createMemberMutation>;
