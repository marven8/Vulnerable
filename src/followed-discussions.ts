import {supabase} from "./supabase";
import {requireCommunityActor} from "./community-service";
export type FollowedDiscussion={postId:string;title:string|null;topic:string|null;followedAt:string;unread:number;through:string|null};
async function call<T>(actor:string,name:string,args:Record<string,unknown>={}):Promise<T>{
 await requireCommunityActor(actor);
 if(!supabase)throw new Error("Connect the development backend.");
 const {data,error}=await supabase.rpc(name,{...args,p_expected_actor:actor});
 if(error)throw new Error(["Post unavailable","Follow limit reached","Account changed"].includes(error.message)?error.message:"Could not update followed discussions. Try again.");
 return data as T;
}
export const followedDiscussions={
 list:(actor:string)=>call<FollowedDiscussion[]>(actor,"list_followed_discussions"),
 has:(actor:string,id:string)=>call<boolean>(actor,"get_discussion_follow",{p_post:id}),
 set:(actor:string,id:string,follow:boolean)=>call<void>(actor,"set_discussion_follow",{p_post:id,p_follow:follow}),
 read:(actor:string,id:string,through:string)=>call<void>(actor,"read_followed_discussion",{p_post:id,p_through:through})
};
