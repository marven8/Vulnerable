import {supabase} from "./supabase";
import {requireCommunityActor} from "./community-service";
import {pageArguments,splitCollectionPage,type CollectionCursor} from "./collection-pages";
import type {RequestKind,TimePreference,RequestStatus,ProviderRequest,RequestSettings} from "./provider-request-domain";
async function rpc<T>(actor:string,name:string,args:Record<string,unknown>={}):Promise<T>{
 await requireCommunityActor(actor);if(!supabase)throw new Error("Connect the development backend.");
 const {data,error}=await supabase.rpc(name,{...args,p_expected_actor:actor});
 if(error){const safe=["Provider unavailable","Request unavailable","An open request already exists","Request limit reached","Account changed","Invalid request"];throw new Error(safe.includes(error.message)?error.message:"The support request could not be completed. Try again.");}
 return data as T;
}
export const supportRequests={
 settings:(actor:string)=>rpc<RequestSettings>(actor,"provider_request_settings"),
 setSettings:(actor:string,allow:boolean)=>rpc<void>(actor,"set_provider_request_settings",{p_allow:allow}),
 create:(actor:string,provider:string,kind:RequestKind,time:TimePreference)=>rpc<string>(actor,"request_provider_support",{p_provider:provider,p_kind:kind,p_time:time}),
 async list(actor:string,cursor:CollectionCursor|null=null){return splitCollectionPage(await rpc<ProviderRequest[]>(actor,"list_provider_support_requests_page",pageArguments(cursor)),x=>x.updatedAt);},
 decide:(actor:string,id:string,status:Exclude<RequestStatus,"pending">)=>rpc<void>(actor,"decide_provider_support_request",{p_request:id,p_decision:status})
};
