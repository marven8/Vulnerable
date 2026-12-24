import {supabase} from "./supabase";
import {validateCommunityDraft,validateCommunityResponse,type CommunityPost,type CommunityResponse,type Invitation,type CommunityBlock,type Notice,type PostDraft,type ResponseType,type Preferences} from "./community-domain";
import type {IdentityMode} from "./profile-identity";

export const communityConfigured = !!supabase;
async function call<T>(name:string,args:Record<string,unknown>={}):Promise<T> {
  if (!supabase) throw new Error("Connect the development Supabase project to use community features.");
  const {data,error}=await supabase.rpc(name,args);
  if (error) {
    // Expected business-rule messages are safe; do not display SQL or infrastructure details.
    const safe=["Set a username in your profile before posting pseudonymously","Post unavailable","This response type is not invited","This member cannot be invited","Invitation unavailable","Account changed","Content unavailable","Sign in required"];
    throw new Error(safe.includes(error.message)?error.message:"Could not complete the community request. Check your connection and try again.");
  }
  return data as T;
}
export async function requireCommunityActor(expected:string){
  if(!supabase)throw new Error("Connect Supabase first.");
  const {data,error}=await supabase.auth.getUser();
  if(error||data.user?.id!==expected)throw new Error("Your account changed. Open the screen again.");
}
export const community = {
  feed:(topic:string|null=null)=>call<CommunityPost[]>("list_community_posts",{p_topic:topic,p_limit:50}),
  post:(id:string)=>call<CommunityPost|null>("get_community_post",{p_post:id}),
  async publish(actor:string,draft:PostDraft){const d=validateCommunityDraft(draft);await requireCommunityActor(actor);return call<string>("publish_community_post",{p_body:d.body,p_topic:d.topic,p_audience:d.audience,p_mode:d.identity,p_allowed:d.allowedResponses,p_expected_actor:actor});},
  responses:(id:string)=>call<CommunityResponse[]>("list_community_responses",{p_post:id}),
  async reply(actor:string,post:CommunityPost,body:string,type:ResponseType,mode:IdentityMode){const clean=validateCommunityResponse(body,type,post.allowedResponses);await requireCommunityActor(actor);return call<string>("publish_community_response",{p_post:post.id,p_body:clean,p_type:type,p_mode:mode,p_expected_actor:actor});},
  removePost:(id:string)=>call<void>("remove_community_post",{p_post:id}),
  removeResponse:(id:string)=>call<void>("remove_community_response",{p_response:id}),
  invite:(id:string,username:string)=>call<void>("invite_community_member",{p_post:id,p_username:username}),
  invitations:()=>call<Invitation[]>("list_community_invitations"),
  decide:(id:string,decision:"accepted"|"declined"|"revoked")=>call<void>("decide_community_invitation",{p_invitation:id,p_decision:decision}),
  block:(post:string,response:string|null=null)=>call<void>("block_community_author",{p_post:post,p_response:response}),
  blocks:()=>call<CommunityBlock[]>("list_community_blocks"),
  unblock:(id:string)=>call<void>("unblock_community_author",{p_block:id}),
  report:(post:string,response:string|null,reason:"harassment"|"safety"|"spam"|"other")=>call<void>("report_community_content",{p_post:post,p_response:response,p_reason:reason}),
  preferences:()=>call<Preferences>("get_community_notification_preferences"),
  savePreferences:(p:Preferences)=>call<void>("set_community_notification_preferences",{p_support:p.support,p_perspective:p.perspective,p_advice:p.advice}),
  notifications:()=>call<Notice[]>("list_community_notifications"),
  markRead:(id:string)=>call<void>("read_community_notification",{p_notification:id}),
};
