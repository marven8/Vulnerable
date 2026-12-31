// Only finite, bundled fictional illustrations may be shared. No image URL,
// real name, photo, device data or inferred emotion is used.
import type {IdentityMode} from "../profile-identity";
export const CHARACTERS = ["maya","jordan","ellis"] as const;
export const EXPRESSIONS = ["Calm","Happy","Neutral","Angry","Frustrated","Annoyed","Sad","Upset","Exhausted","Worried","Confused","Confident"] as const;
export const AVATAR_COLORS = [
 {id:"lavender",label:"Lavender",hex:"#DCCFE8"},
 {id:"sage",label:"Sage",hex:"#DCE8DF"},
 {id:"rose",label:"Rose",hex:"#F2DCE5"},
 {id:"sand",label:"Sand",hex:"#F2E5D2"},
 {id:"plum",label:"Plum",hex:"#A88CC3"}
] as const;
export type Character=typeof CHARACTERS[number];
export type Expression=typeof EXPRESSIONS[number];
export type AvatarColor=typeof AVATAR_COLORS[number]["id"];
export const AVATAR_STYLES=[
 {id:"realistic",label:"Signature Realistic",description:"Lifelike and expressive"},
 {id:"vibrant",label:"Vibrant Illustrated",description:"Rich color and painted detail"}
] as const;
export const AVATAR_FRAMES=[{id:"classic",label:"Subtle rim"},{id:"bold",label:"Bold rim"},{id:"none",label:"No rim"}] as const;
export type AvatarStyle=typeof AVATAR_STYLES[number]["id"];
export type AvatarFrame=typeof AVATAR_FRAMES[number]["id"];
// Old four-part keys remain valid and retain their original artwork.
export type Portrait={character:Character;expression:Expression;color:AvatarColor;style?:AvatarStyle;frame?:AvatarFrame};
export const defaultPortrait:Portrait={character:"maya",expression:"Neutral",color:"lavender",style:"realistic"};
export const characterName=(v:Character)=>v[0].toUpperCase()+v.slice(1);
export function avatarKey(p:Portrait){return "portrait:"+p.character+":"+p.expression+":"+p.color+(p.style||p.frame?":"+(p.style??"legacy"):"")+(p.frame?":"+p.frame:"");}
export function parsePortrait(value:unknown):Portrait|null{
 if(typeof value!=="string")return null;
 const parts=value.split(":");if(parts.length<4||parts.length>6||parts[0]!=="portrait")return null;
 const [,character,expression,color,style,frame]=parts;
 if(parts.length>=5&&style!=="legacy"&&!AVATAR_STYLES.some(x=>x.id===style))return null;
 if(parts.length===6&&!AVATAR_FRAMES.some(x=>x.id===frame))return null;
 if(style==="legacy"&&!frame)return null;
 return (CHARACTERS as readonly string[]).includes(character)&&(EXPRESSIONS as readonly string[]).includes(expression)&&AVATAR_COLORS.some(x=>x.id===color)?{character:character as Character,expression:expression as Expression,color:color as AvatarColor,...(style&&style!=="legacy"?{style:style as AvatarStyle}:{}),...(frame?{frame:frame as AvatarFrame}:{})}:null;
}
// Existing practice accounts used one of fifteen symbols. Retain the visual
// character of those selections via an illustrated neutral portrait. No
// expression is inferred from an old symbol, an account name or a mood.
const legacyPortraits:Record<string,Portrait>={
 "♡":{character:"maya",expression:"Neutral",color:"rose"},
 "☀":{character:"ellis",expression:"Neutral",color:"sand"},
 "✿":{character:"maya",expression:"Neutral",color:"sage"},
 "★":{character:"maya",expression:"Neutral",color:"plum"},
 "🐢":{character:"jordan",expression:"Neutral",color:"sage"},
 "🦊":{character:"ellis",expression:"Neutral",color:"plum"},
 "🐱":{character:"jordan",expression:"Neutral",color:"lavender"},
 "🦉":{character:"ellis",expression:"Neutral",color:"lavender"},
 "🐻":{character:"jordan",expression:"Neutral",color:"sand"},
 "🦋":{character:"maya",expression:"Neutral",color:"lavender"},
 "🐼":{character:"ellis",expression:"Neutral",color:"sage"},
 "🐬":{character:"jordan",expression:"Neutral",color:"plum"},
 "🐰":{character:"ellis",expression:"Neutral",color:"rose"},
 "🐶":{character:"maya",expression:"Neutral",color:"sand"},
 "🦁":{character:"jordan",expression:"Neutral",color:"rose"},
};
export function profilePortrait(value:unknown):string{
 const existing=parsePortrait(value);
 return avatarKey(existing??(typeof value==="string"&&Object.prototype.hasOwnProperty.call(legacyPortraits,value)?legacyPortraits[value]:defaultPortrait));
}
export function initialProfilePortrait(accountNumber=1):string{
 const index=Number.isSafeInteger(accountNumber)&&accountNumber>0?accountNumber-1:0;
 return avatarKey({...defaultPortrait,character:CHARACTERS[index%CHARACTERS.length],color:AVATAR_COLORS[index%AVATAR_COLORS.length].id});
}
export function portraitLabel(value:unknown){const p=parsePortrait(value);return p?characterName(p.character)+" · "+p.expression:null;}
export function shareableAvatar(profile:{avatar:string;shareAvatar?:boolean},mode:IdentityMode){
 return mode!=="anonymous"&&profile.shareAvatar===true&&parsePortrait(profile.avatar)?profile.avatar:undefined;
}
export function visibleAvatar(mode:IdentityMode|undefined,label:string,value?:string,fixture?:string){
 // Both guards protect old posts/replies where mode or avatar was never stored.
 if(mode==="anonymous"||label==="Anonymous")return undefined;
 if(parsePortrait(value))return value;
 if(fixture==="hope")return avatarKey({character:"ellis",expression:"Calm",color:"rose"});
 if(fixture==="river")return avatarKey({character:"jordan",expression:"Neutral",color:"sage"});
 return undefined;
}

