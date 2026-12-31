// Demo-only owner image. Only a small, locally regenerated JPEG may be stored;
// original files, EXIF metadata, remote URLs and SVG are never persisted.
export const MAX_PHOTO_BYTES=48_000;
const prefix="data:image/jpeg;base64,";
export function localPhotoAvatar(value:unknown):string|undefined{
 if(typeof value!=="string"||!value.startsWith(prefix)||value.length>prefix.length+Math.ceil(MAX_PHOTO_BYTES/3)*4)return undefined;
 const encoded=value.slice(prefix.length);
 return encoded.startsWith("/9j/")&&encoded.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)?value:undefined;
}
export function hasLocalPhotoAvatar(profile:{photoAvatar?:string}):boolean{return !!localPhotoAvatar(profile.photoAvatar);}
export type PhotoAvatarStyle="soft"|"graphic"|"photo";
export const PHOTO_STYLES=[{id:"soft",label:"Soft illustration"},{id:"graphic",label:"Graphic illustration"},{id:"photo",label:"Photo crop"}] as const;
export type PhotoAvatarEditorProps={saved?:string;onSave:(data:string)=>void;onRemove:()=>void};
