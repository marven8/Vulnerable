import {supabase} from "./supabase";
import {requireCommunityActor} from "./community-service";
import {messageBody,messageUsername,type MessageThread,type MemberMessage,type MessagePreferences,type MessageReason,type MessageReport} from "./member-message-domain";
import type {MemberMutation} from "./member-mutation";
import {pageArguments,splitCollectionPage,type CollectionCursor} from "./collection-pages";
import {reviewNote} from "./provider-domain";
async function rpc<T>(actor:string,name:string,args:Record<string,unknown>={}):Promise<T>{
 await requireCommunityActor(actor);if(!supabase)throw new Error("Connect the development backend.");
 const {data,error}=await supabase.rpc(name,{...args,p_expected_actor:actor});
 if(error){const safe=["A visible pseudonymous profile is required","Member unavailable for messaging","Conversation unavailable","Message request limit reached","Message send limit reached","Message unavailable","Staff access required","Report unavailable","Account changed"];throw new Error(safe.includes(error.message)?error.message:"Message request could not be completed. Try again.");}
 return data as T;
}
export const memberMessages={
 prefs:(actor:string)=>rpc<MessagePreferences>(actor,"get_member_message_preferences"),
 setPrefs:(actor:string,allow:boolean)=>rpc<void>(actor,"set_member_message_preferences",{p_allow:allow}),
 async threads(actor:string,cursor:CollectionCursor|null=null){return splitCollectionPage(await rpc<MessageThread[]>(actor,"list_member_message_threads_page",{...pageArguments(cursor),p_focus:null}),x=>x.updatedAt);},
 async thread(actor:string,id:string){return (await rpc<MessageThread[]>(actor,"list_member_message_threads_page",{...pageArguments(null),p_focus:id}))[0]??null;},
 request:(actor:string,username:string)=>rpc<string>(actor,"request_member_message",{p_username:messageUsername(username)}),
 decide:(actor:string,thread:string,decision:"accepted"|"declined"|"closed")=>rpc<void>(actor,"decide_member_message",{p_thread:thread,p_decision:decision}),
 async list(actor:string,thread:string,cursor:CollectionCursor|null=null){return splitCollectionPage(await rpc<MemberMessage[]>(actor,"list_member_messages_page",{p_thread:thread,...pageArguments(cursor)}),x=>x.createdAt);},
 send:(actor:string,thread:string,body:string,mutation:MemberMutation)=>mutation.run<string>(actor,"send_message",{thread,body:messageBody(body)}),
 read:(actor:string,thread:string,through:string)=>rpc<void>(actor,"read_member_message_through",{p_thread:thread,p_message:through}),
 block:(actor:string,thread:string)=>rpc<void>(actor,"block_member_message_thread",{p_thread:thread}),
 report:(actor:string,id:string,reason:MessageReason)=>rpc<void>(actor,"report_member_message",{p_message:id,p_reason:reason}),
 async reports(actor:string,cursor:CollectionCursor|null=null){return splitCollectionPage(await rpc<(MessageReport&{createdAt:string})[]>(actor,"list_member_message_reports_page",{p_after_at:cursor?.at??null,p_after_id:cursor?.id??null,p_limit:pageArguments(null).p_limit}),x=>x.createdAt);},
 review:(actor:string,id:string,decision:"dismissed"|"removed",note:string)=>rpc<void>(actor,"review_member_message_report",{p_report:id,p_decision:decision,p_note:reviewNote(note)}),
};
