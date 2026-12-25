import {supabase} from "./supabase";
import {validateCommunityDraft,validateCommunityResponse,validateSavedDraft,type CommunityPost,type CommunityResponse,type Invitation,type CommunityBlock,type Notice,type PostDraft,type ResponseType,type Preferences,type SavedDraft,type DraftVersion} from "./community-domain";
import type {MemberMutation} from "./member-mutation";
import {FEED_PAGE_SIZE,sliceFeedPage,type FeedCursor} from "./feed-pages";
import type {IdentityMode} from "./profile-identity";

export const communityConfigured = !!supabase;
async function call<T>(name:string,args:Record<string,unknown>={}):Promise<T> {
  if (!supabase) throw new Error("Connect the development Supabase project to use community features.");
  const {data,error}=await supabase.rpc(name,args);
  if (error) {
    // Expected business-rule messages are safe; do not display SQL or infrastructure details.
    const safe=["Set a username in your profile before posting pseudonymously","Post unavailable","This response type is not invited","This member cannot be invited","Invitation unavailable","Account changed","Content unavailable","Sign in required","Draft unavailable or changed","Post unavailable or changed","Response unavailable"];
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
  async feed(topic:string|null=null,query:string="",before:FeedCursor|null=null){return sliceFeedPage(await call<CommunityPost[]>("search_community_posts_page",{p_topic:topic,p_query:query.trim().slice(0,100),p_before_at:before?.createdAt??null,p_before_id:before?.id??null,p_limit:FEED_PAGE_SIZE+1}));},
  post:(id:string)=>call<CommunityPost|null>("get_community_post",{p_post:id}),
  async drafts(actor:string){await requireCommunityActor(actor);return call<SavedDraft[]>("list_community_drafts",{p_expected_actor:actor});},
  async saveDraft(actor:string,draft:PostDraft,existing:Pick<DraftVersion,"id"|"revision">|null,mutation:MemberMutation){const d=validateSavedDraft(draft);return mutation.run<DraftVersion>(actor,"save_draft",{draft:existing?.id??null,revision:existing?.revision??null,title:d.title??null,body:d.body,topic:d.topic,audience:d.audience,mode:d.identity,allowed:d.allowedResponses});},
  async deleteDraft(actor:string,existing:Pick<DraftVersion,"id"|"revision">){await requireCommunityActor(actor);return call<void>("delete_community_draft",{p_draft:existing.id,p_revision:existing.revision,p_expected_actor:actor});},
  async publish(actor:string,draft:PostDraft,existing:Pick<DraftVersion,"id"|"revision">|null,mutation:MemberMutation){const d=validateCommunityDraft(draft);return mutation.run<string>(actor,"publish_post",{title:d.title??null,body:d.body,topic:d.topic,audience:d.audience,mode:d.identity,allowed:d.allowedResponses,draft:existing?.id??null,revision:existing?.revision??null});},
  async edit(actor:string,post:CommunityPost,draft:Pick<PostDraft,"title"|"body"|"topic">){const d=validateCommunityDraft({...draft,audience:post.audience,identity:post.identityMode,allowedResponses:post.allowedResponses});await requireCommunityActor(actor);return call<number>("edit_community_post",{p_post:post.id,p_revision:post.revision,p_title:d.title??null,p_body:d.body,p_topic:d.topic,p_expected_actor:actor});},
  responses:(id:string)=>call<CommunityResponse[]>("list_community_responses",{p_post:id}),
  async reply(actor:string,post:CommunityPost,body:string,type:ResponseType,mode:IdentityMode,parent:string|null,mutation:MemberMutation){const clean=validateCommunityResponse(body,type,post.allowedResponses);return mutation.run<string>(actor,"publish_response",{post:post.id,body:clean,type,mode,parent});},
  removePost:(id:string)=>call<void>("remove_community_post",{p_post:id}),
  removeResponse:(id:string)=>call<void>("remove_community_response",{p_response:id}),
  invite:(id:string,username:string)=>call<void>("invite_community_member",{p_post:id,p_username:username}),
  invitations:()=>call<Invitation[]>("list_community_invitations"),
  decide:(id:string,decision:"accepted"|"declined"|"revoked")=>call<void>("decide_community_invitation",{p_invitation:id,p_decision:decision}),
  block:(post:string,response:string|null=null)=>call<void>("block_community_author",{p_post:post,p_response:response}),
  async mute(actor:string,post:string,response:string|null=null){await requireCommunityActor(actor);return call<void>("mute_community_author",{p_post:post,p_response:response,p_expected_actor:actor});},
  async mutes(actor:string){await requireCommunityActor(actor);return call<CommunityBlock[]>("list_community_mutes",{p_expected_actor:actor});},
  async unmute(actor:string,id:string){await requireCommunityActor(actor);return call<void>("unmute_community_author",{p_mute:id,p_expected_actor:actor});},
  blocks:()=>call<CommunityBlock[]>("list_community_blocks"),
  unblock:(id:string)=>call<void>("unblock_community_author",{p_block:id}),
  report:(post:string,response:string|null,reason:"harassment"|"safety"|"spam"|"other")=>call<void>("report_community_content",{p_post:post,p_response:response,p_reason:reason}),
  preferences:()=>call<Preferences>("get_community_notification_preferences"),
  savePreferences:(p:Preferences)=>call<void>("set_community_notification_preferences",{p_support:p.support,p_perspective:p.perspective,p_advice:p.advice}),
  notifications:()=>call<Notice[]>("list_community_notifications"),
  markRead:(id:string)=>call<void>("read_community_notification",{p_notification:id}),
};
