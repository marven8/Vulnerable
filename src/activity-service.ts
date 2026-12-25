import {supabase} from "./supabase";
import {requireCommunityActor} from "./community-service";
export type ActivityPreferences={messages:boolean;providers:boolean};
export async function getActivityPreferences(actor:string):Promise<ActivityPreferences>{
 await requireCommunityActor(actor);if(!supabase)throw new Error("Connect the development backend.");
 const {data,error}=await supabase.rpc("get_activity_preferences",{p_expected_actor:actor});
 if(error)throw new Error("Activity settings could not be loaded.");return data as ActivityPreferences;
}
export async function setActivityPreference(actor:string,kind:keyof ActivityPreferences,enabled:boolean){
 await requireCommunityActor(actor);if(!supabase)throw new Error("Connect the development backend.");
 const {error}=await supabase.rpc("set_activity_preference",{p_expected_actor:actor,p_kind:kind,p_enabled:enabled});
 if(error)throw new Error("Activity preference was not saved.");
}

export type ActivitySummary={responses:number;messages:number;requests:number;support:number};
export async function getActivitySummary(actor:string):Promise<{preferences:ActivityPreferences;summary:ActivitySummary}>{
 await requireCommunityActor(actor);if(!supabase)throw new Error("Connect the development backend.");
 const {data,error}=await supabase.rpc("get_member_activity_summary",{p_expected_actor:actor});
 if(error)throw new Error("Activity could not be loaded. Try again.");return data as {preferences:ActivityPreferences;summary:ActivitySummary};
}
