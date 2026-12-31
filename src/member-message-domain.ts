export type MessageThread={id:string;label:string;status:"pending"|"accepted"|"declined"|"closed";incoming:boolean;createdAt:string;updatedAt:string;unread:number};
export type MemberMessage={id:string;body:string;isMine:boolean;createdAt:string};
export type MessagePreferences={allowRequests:boolean;eligible:boolean};
export type MessageReason="harassment"|"safety"|"spam"|"other";
export type MessageReport={id:string;reason:MessageReason;createdAt:string;body:string|null;publicLabel:string};
export function messageUsername(value:string){const clean=value.trim().toLowerCase();if(!/^[a-z0-9_]{3,24}$/.test(clean))throw new Error("Enter an exact visible username.");return clean;}
export function messageBody(value:string){if(value.length>1000||!value.trim())throw new Error("Write 1–1,000 characters.");return value.trim();}
