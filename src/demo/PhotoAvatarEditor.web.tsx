import React,{useEffect,useRef,useState} from "react";
import {Image,Text,View} from "react-native";
import {useIsFocused} from "expo-router";
import {Button,Choice,Message,s} from "./ui";
import {localPhotoAvatar,PHOTO_STYLES,type PhotoAvatarEditorProps,type PhotoAvatarStyle} from "./local-photo-avatar";

const dimension=192;
const accepted=["image/jpeg","image/png","image/webp"];
const maxInputBytes=12*1024*1024;

// A deterministic browser-only portrait filter, not an AI or facial analysis
// service. Only the center crop is re-encoded; the original is not retained.
async function renderPhoto(file:File,style:PhotoAvatarStyle):Promise<string>{
 if(!accepted.includes(file.type)||file.size>maxInputBytes||file.size===0)throw new Error("Choose a JPEG, PNG or WebP image up to 12 MB.");
 const url=URL.createObjectURL(file);
 try{
  const img=new window.Image();
  await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(new Error("This image could not be opened. Try another JPEG, PNG or WebP."));img.src=url;});
  const {naturalWidth:w,naturalHeight:h}=img;
  if(w<64||h<64||w*h>50_000_000)throw new Error("Choose an image at least 64 × 64 pixels and no larger than 50 megapixels.");
  const canvas=document.createElement("canvas");canvas.width=canvas.height=dimension;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)throw new Error("Photo preview is unavailable in this browser.");
  const side=Math.min(w,h);
  ctx.fillStyle="#EDE4F2";ctx.fillRect(0,0,dimension,dimension);
  ctx.imageSmoothingQuality="high";
  ctx.drawImage(img,(w-side)/2,(h-side)/2,side,side,0,0,dimension,dimension);
  if(style!=="photo"){
   const image=ctx.getImageData(0,0,dimension,dimension),src=new Uint8ClampedArray(image.data),out=image.data;
   const step=style==="graphic"?32:18,edgeWeight=style==="graphic"?.32:.13;
   const brightness=(i:number)=>src[i]*.299+src[i+1]*.587+src[i+2]*.114;
   for(let y=0;y<dimension;y++)for(let x=0;x<dimension;x++){
    const i=(y*dimension+x)*4;
    const left=(y*dimension+Math.max(0,x-1))*4,right=(y*dimension+Math.min(dimension-1,x+1))*4;
    const up=(Math.max(0,y-1)*dimension+x)*4,down=(Math.min(dimension-1,y+1)*dimension+x)*4;
    const edge=Math.min(1,(Math.abs(brightness(left)-brightness(right))+Math.abs(brightness(up)-brightness(down)))/100);
    for(let ch=0;ch<3;ch++){
     const softened=(src[i+ch]*4+src[left+ch]+src[right+ch]+src[up+ch]+src[down+ch])/8;
     const tone=Math.round(softened/step)*step;
     out[i+ch]=Math.min(255,Math.max(0,(tone*.88+softened*.12)*(1-edge*edgeWeight)+3));
    }
    out[i+3]=255;
   }
   ctx.putImageData(image,0,0);
  }
  const result=localPhotoAvatar(canvas.toDataURL("image/jpeg",.82));
  if(!result)throw new Error("This browser was unable to create the small portrait preview.");
  return result;
 }finally{URL.revokeObjectURL(url);}
}

export function PhotoAvatarEditor({saved,onSave,onRemove}:PhotoAvatarEditorProps){
 const focused=useIsFocused();
 const picker=useRef<HTMLInputElement>(null),selected=useRef<File|null>(null),generation=useRef(0);
 const [style,setStyle]=useState<PhotoAvatarStyle>("soft"),[preview,setPreview]=useState<string>(),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const clear=()=>{generation.current++;selected.current=null;if(picker.current)picker.current.value="";setPreview(undefined);setBusy(false);};
 useEffect(()=>()=>{generation.current++;selected.current=null;},[]);
 useEffect(()=>{if(!focused){clear();setNotice("");}},[focused]);
 async function generate(file:File,next:PhotoAvatarStyle){
  const job=++generation.current;
  setBusy(true);setPreview(undefined);setNotice("");
  try{const result=await renderPhoto(file,next);if(job===generation.current)setPreview(result);}
  catch(e){if(job===generation.current){selected.current=null;setNotice(e instanceof Error?e.message:"Could not create a preview.");}}
  finally{if(job===generation.current)setBusy(false);}
 }
 const shown=preview??localPhotoAvatar(saved);
 return <View style={[s.card,{backgroundColor:"#FAF5FC"}]} testID="photo-avatar-editor">
  <Text style={s.sub}>Photo and AI avatar</Text>
  <Text style={s.body}>AI photo-to-avatar generation is not connected in this practice demo. Use the Avatar Studio for real, pre-generated portraits, or import a sample image for a private local preview.</Text>
  <Text style={s.muted}>No image is uploaded. The original file is discarded when you save or leave this editor. A saved preview is visible only on your own demo Home and Profile, but it is not encrypted on this browser. Do not use private photos or images of other people without permission.</Text>
  <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Photo file" style={{display:"none"}} onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value="";if(file){selected.current=file;void generate(file,style);}}}/>
  <Button title="Choose photo" onPress={()=>picker.current?.click()} disabled={busy}/>
  {selected.current&&<><Text style={s.buttonText}>Local preview filter (not AI)</Text><View style={s.row}>{PHOTO_STYLES.map(option=><Choice key={option.id} title={option.label} selected={style===option.id} onPress={()=>{setStyle(option.id);if(selected.current)void generate(selected.current,option.id);}}/>)}</View></>}
  {busy&&<Text accessibilityRole="alert" style={s.muted}>Creating your local preview…</Text>}
  {!!shown&&<View style={{alignItems:"center",gap:6}}><Image accessibilityLabel="Private photo portrait preview" source={{uri:shown}} style={{width:144,height:144,borderRadius:72,borderWidth:3,borderColor:"#DCCFE8"}}/><Text style={s.muted}>{preview?"Not saved yet":"Saved private preview"}</Text></View>}
  {!!preview&&<><Button title="Save private photo avatar" primary disabled={busy} onPress={()=>{onSave(preview);clear();setNotice("Photo avatar saved privately on this browser.");}}/><Button title="Discard photo preview" variant="quiet" onPress={()=>{clear();setNotice("Unsaved photo discarded.");}}/></>}
  {!!saved&&<Button title="Remove private photo avatar" variant="row" onPress={()=>{clear();onRemove();setNotice("Private photo avatar removed.");}}/>}
  <Message text={notice}/>
  <Text style={s.muted}>The two studio styles below contain original generated portraits. They do not transform your uploaded photo. Custom hairstyles, clothing and accessories on a personal photo require an authenticated AI image service.</Text>
 </View>;
}

