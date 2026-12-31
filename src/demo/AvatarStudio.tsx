import React from "react";
import {Image,Pressable,Text,View} from "react-native";
import {AVATAR_COLORS,AVATAR_STYLES,AVATAR_FRAMES,CHARACTERS,EXPRESSIONS,avatarKey,characterName,defaultPortrait,parsePortrait,portraitLabel,type Portrait} from "./avatar-domain";
import {localPhotoAvatar} from "./local-photo-avatar";
import {Button,Choice,ink,s} from "./ui";
const legacySheets={maya:require("../../assets/avatars/maya.jpg"),jordan:require("../../assets/avatars/jordan.jpg"),ellis:require("../../assets/avatars/ellis.jpg")} as const;
const styleSheets={
 realistic:{maya:require("../../assets/avatars/maya-realistic.jpg"),jordan:require("../../assets/avatars/jordan-realistic.jpg"),ellis:require("../../assets/avatars/ellis-realistic.jpg")},
 vibrant:{maya:require("../../assets/avatars/maya-vibrant.jpg"),jordan:require("../../assets/avatars/jordan-vibrant.jpg"),ellis:require("../../assets/avatars/ellis-vibrant.jpg")}
} as const;
export function AvatarPortrait({value,size=48,anonymous=false}:{value?:string;size?:number;anonymous?:boolean}){
 const portrait=anonymous?null:parsePortrait(value);
 const rim=portrait?AVATAR_COLORS.find(c=>c.id===portrait.color)!.hex:"#E9E1F1";
 const inset=portrait?.frame==="none"?0:portrait?.frame==="bold"?Math.max(3,Math.round(size*.07)):2;
 const content=size-inset*2;
 if(!portrait)return <View accessibilityLabel="Generic avatar" style={{width:size,height:size,borderRadius:size/2,backgroundColor:"#E9E1F1",alignItems:"center",justifyContent:"center"}}>
 <View style={{width:size*.26,height:size*.26,borderRadius:size*.13,backgroundColor:"#87729F"}}/><View style={{width:size*.49,height:size*.25,borderTopLeftRadius:size*.24,borderTopRightRadius:size*.24,backgroundColor:"#87729F",marginTop:2}}/></View>;
 const i=EXPRESSIONS.indexOf(portrait.expression),row=Math.floor(i/3),col=i%3;
 return <View accessible accessibilityLabel={"Avatar: "+portraitLabel(value)} style={{width:size,height:size,borderRadius:size/2,backgroundColor:rim,padding:inset,justifyContent:"center",alignItems:"center"}}>
  <View style={{width:content,height:content,borderRadius:content/2,overflow:"hidden"}}>
   <Image accessible={false} source={(portrait.style?styleSheets[portrait.style]:legacySheets)[portrait.character]} resizeMode="stretch" style={{position:"absolute",width:content*3,height:content*4,left:-col*content,top:-row*content}}/>
  </View>
 </View>;
}
// Own-account display only. Community and public projections continue using
// AvatarPortrait with a finite illustrated key.
export function OwnProfileAvatar({avatar,photoAvatar,size=48}:{avatar:string;photoAvatar?:string;size?:number}){
 const photo=localPhotoAvatar(photoAvatar);
 if(!photo)return <AvatarPortrait value={avatar} size={size}/>;
 return <View accessible accessibilityLabel="Private photo avatar" style={{width:size,height:size,borderRadius:size/2,padding:2,backgroundColor:"#DCCFE8",overflow:"hidden"}}><Image accessible={false} source={{uri:photo}} resizeMode="cover" style={{width:size-4,height:size-4,borderRadius:(size-4)/2}}/></View>;
}
export function AvatarStudio({value,onChange,sharing,onSharing,onSave}:{value:string;onChange:(v:string)=>void;sharing:boolean;onSharing:(v:boolean)=>void;onSave:()=>void}){
 const p=parsePortrait(value)??defaultPortrait;
 const choose=(next:Partial<Portrait>)=>onChange(avatarKey({...p,...next}));
 return <View style={{gap:14}} testID="avatar-studio">
 <Text style={s.sub}>Avatar Studio</Text><Text style={s.muted}>Choose a fictional portrait. No photo needed.</Text>
 <View style={{alignItems:"center",gap:7,paddingVertical:8}}><AvatarPortrait value={avatarKey(p)} size={140}/><Text style={s.sub}>{characterName(p.character)} · {p.expression}</Text></View>
 <Text style={s.buttonText}>Portrait style</Text>
 <View style={{flexDirection:"row",gap:8}}>{AVATAR_STYLES.map(style=><Pressable key={style.id} accessibilityRole="radio" accessibilityLabel={style.label} accessibilityState={{checked:p.style===style.id}} aria-checked={p.style===style.id} onPress={()=>choose({style:style.id})} style={[s.button,{flex:1,paddingHorizontal:6,paddingVertical:12,gap:6},p.style===style.id&&s.selected]}>
  <AvatarPortrait value={avatarKey({...p,style:style.id})} size={82}/><Text style={[s.buttonText,{textAlign:"center"}]}>{style.label}</Text><Text style={[s.muted,{textAlign:"center",fontSize:11}]}>{style.description}</Text>
 </Pressable>)}</View>
 {!p.style&&<Text style={s.muted}>Your original portrait is still saved. Select either new style when you want to upgrade.</Text>}
 <Text style={s.buttonText}>Choose a character</Text>
 <View style={{flexDirection:"row",gap:8}}>{CHARACTERS.map(character=><Pressable key={character} accessibilityRole="radio" accessibilityLabel={characterName(character)+" character"} accessibilityState={{checked:!!parsePortrait(value)&&p.character===character}} aria-checked={!!parsePortrait(value)&&p.character===character} onPress={()=>choose({character})} style={[s.button,{flex:1,paddingHorizontal:4,gap:4},p.character===character&&s.selected]}><AvatarPortrait value={avatarKey({...p,character,expression:"Neutral"})} size={60}/><Text style={s.buttonText}>{characterName(character)}</Text></Pressable>)}</View>
 <Text style={s.sub}>Your expression</Text><Text style={s.muted}>Choose how your character looks. Your mood check-in stays separate.</Text>
 <View style={{flexDirection:"row",flexWrap:"wrap",gap:7}}>{EXPRESSIONS.map(expression=><Pressable key={expression} accessibilityRole="radio" accessibilityLabel={expression+" expression"} accessibilityState={{checked:!!parsePortrait(value)&&p.expression===expression}} aria-checked={!!parsePortrait(value)&&p.expression===expression} onPress={()=>choose({expression})} style={[s.button,{flexBasis:"30%",flexGrow:1,paddingHorizontal:3,paddingVertical:8,gap:4,minHeight:98},p.expression===expression&&s.selected]}><AvatarPortrait value={avatarKey({...p,expression})} size={67}/><Text style={{fontSize:12,color:ink,fontWeight:"700"}}>{expression}</Text></Pressable>)}</View>
 <Text style={s.buttonText}>Avatar accent</Text><View style={s.row}>{AVATAR_COLORS.map(color=><Pressable key={color.id} accessibilityRole="radio" accessibilityLabel={color.label+" avatar accent"} accessibilityState={{checked:p.color===color.id}} aria-checked={p.color===color.id} onPress={()=>choose({color:color.id})} style={{height:44,width:44,borderRadius:22,backgroundColor:color.hex,borderWidth:p.color===color.id?3:1,borderColor:p.color===color.id?ink:"#D8CDD9",alignItems:"center",justifyContent:"center"}}>{p.color===color.id&&<Text style={{color:ink,fontWeight:"800"}}>✓</Text>}</Pressable>)}</View>
 <Text style={s.buttonText}>Frame</Text><View style={s.row}>{AVATAR_FRAMES.map(frame=><Choice key={frame.id} title={frame.label} selected={(p.frame??"classic")===frame.id} onPress={()=>choose({frame:frame.id})}/>)}</View>
 <Choice checkbox title="Show my chosen avatar on identified posts and replies" selected={sharing} onPress={()=>onSharing(!sharing)}/>
 <Text style={s.muted}>Anonymous posts always use a generic avatar. Identified posts keep the avatar selected when they were published; changing your expression does not reveal past anonymous activity.</Text>
 <Button title="Save avatar" primary onPress={()=>{if(!parsePortrait(value))onChange(avatarKey(p));onSave();}} disabled={!parsePortrait(value)}/>
 </View>;
}


