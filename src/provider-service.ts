import {supabase} from "./supabase";
import {requireCommunityActor} from "./community-service";
import {validateProviderDraft,reviewNote,reviewExpiry,type ProviderCategory,type Provider,type ProviderDraft,type Application,type Capabilities,type Report} from "./provider-domain";
export const providersConfigured=!!supabase;
async function rpc<T>(name:string,args:Record<string,unknown>={}):Promise<T>{
 if(!supabase)throw new Error("Connect the development Supabase project first.");
 const {data,error}=await supabase.rpc(name,args);
 if(error){const safe=["Sign in required","Staff access required","Account changed","Provider unavailable","Application unavailable","Report unavailable","Suspended applications require staff review"];throw new Error(safe.includes(error.message)?error.message:"Could not complete the request. Check your connection and try again.");}
 return data as T;
}
export const providers={
 list:(category:ProviderCategory|null,search:string,accepting:boolean,saved:boolean)=>rpc<Provider[]>("list_verified_providers",{p_category:category,p_search:search.trim()||null,p_accepting_only:accepting,p_saved_only:saved}),
 async own(actor:string){await requireCommunityActor(actor);return rpc<Application|null>("get_own_provider_application");},
 async submit(actor:string,input:ProviderDraft){const d=validateProviderDraft(input);await requireCommunityActor(actor);return rpc<string>("submit_provider_application",{p_category:d.category,p_name:d.displayName,p_focus:d.focus,p_location:d.location,p_accepting:d.acceptingNew,p_contact_url:d.contactUrl||null,p_credential:d.credentialReference,p_expected_actor:actor});},
 async save(actor:string,id:string,saved:boolean){await requireCommunityActor(actor);return rpc<void>("set_saved_provider",{p_provider:id,p_saved:saved,p_expected_actor:actor});},
 async capabilities(actor:string){await requireCommunityActor(actor);return rpc<Capabilities>("get_platform_capabilities");},
 async applications(actor:string){await requireCommunityActor(actor);return rpc<Application[]>("list_provider_review_queue");},
 async reports(actor:string){await requireCommunityActor(actor);return rpc<Report[]>("list_moderation_queue");},
 async reviewApplication(actor:string,id:string,decision:"approved"|"rejected"|"suspended",expiry:string,note:string){const clean=reviewNote(note);const until=decision==="approved"?reviewExpiry(expiry):null;await requireCommunityActor(actor);return rpc<void>("review_provider_application",{p_application:id,p_decision:decision,p_verified_until:until,p_evidence_note:clean,p_expected_actor:actor});},
 async reviewReport(actor:string,id:string,decision:"dismissed"|"removed",note:string){const clean=reviewNote(note);await requireCommunityActor(actor);return rpc<void>("review_community_report",{p_report:id,p_decision:decision,p_note:clean,p_expected_actor:actor});},
};
