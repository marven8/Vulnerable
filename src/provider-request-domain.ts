export const REQUEST_KINDS={availability:"Ask about availability",introductory_consultation:"Request an introductory conversation"} as const;
export const TIME_PREFERENCES={flexible:"Flexible",weekday:"Weekdays preferred",weekend:"Weekends preferred"} as const;
export type RequestKind=keyof typeof REQUEST_KINDS;
export type TimePreference=keyof typeof TIME_PREFERENCES;
export type RequestStatus="pending"|"accepted"|"declined"|"cancelled";
export type ProviderRequest={id:string;direction:"incoming"|"outgoing";displayName:string;kind:RequestKind;timePreference:TimePreference;status:RequestStatus;createdAt:string;updatedAt:string};
export type RequestSettings={eligible:boolean;allowRequests:boolean};
export function canTransition(status:RequestStatus,direction:"incoming"|"outgoing",decision:Exclude<RequestStatus,"pending">){
 return decision==="cancelled"?status==="pending"||status==="accepted":direction==="incoming"&&status==="pending"&&(decision==="accepted"||decision==="declined");
}
