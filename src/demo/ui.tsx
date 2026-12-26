import React from "react";
import {Pressable,ScrollView,StyleSheet,Text,TextInput,View} from "react-native";
import {colors,spacing,radius} from "../theme";
import {useDemo} from "./context";
export const s=StyleSheet.create({screen:{flex:1,backgroundColor:colors.background},content:{width:"100%",maxWidth:760,alignSelf:"center",padding:spacing.xl,paddingBottom:spacing.xxl,gap:spacing.md},heading:{fontSize:29,fontWeight:"700",color:colors.dark},sub:{fontSize:19,fontWeight:"700",color:colors.dark},body:{fontSize:15,lineHeight:22,color:colors.dark},muted:{fontSize:13,lineHeight:19,color:colors.muted},card:{padding:spacing.lg,backgroundColor:colors.white,borderRadius:radius.large,borderColor:colors.border,borderWidth:1,gap:spacing.sm},banner:{backgroundColor:colors.sage,borderRadius:radius.medium,padding:spacing.md,gap:spacing.sm},button:{padding:spacing.md,borderRadius:radius.medium,backgroundColor:colors.lavender,minHeight:44,justifyContent:"center"},primary:{backgroundColor:colors.purple},buttonText:{fontWeight:"700",color:colors.dark,fontSize:15},primaryText:{color:colors.white},input:{backgroundColor:colors.white,color:colors.dark,borderWidth:1,borderColor:colors.border,borderRadius:radius.medium,padding:spacing.md,fontSize:16},multiline:{minHeight:120,textAlignVertical:"top"},row:{flexDirection:"row",flexWrap:"wrap",gap:spacing.sm,alignItems:"center"},error:{color:colors.danger},selected:{borderColor:colors.purple,borderWidth:2},reply:{paddingLeft:spacing.md,borderLeftWidth:2,borderLeftColor:colors.lavender,gap:spacing.sm}});
export function Screen({title,children,warning="Fictional practice only. Saved in this browser, not uploaded. Never enter real personal information."}:{title:string;children:React.ReactNode;warning?:string}){
 const {storageNotice}=useDemo();
 return <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled"><Text accessibilityRole="header" style={s.heading}>{title}</Text><View style={s.banner}><Text style={s.body}>{warning}</Text>{!!storageNotice&&<Text accessibilityRole="alert" style={s.error}>{storageNotice}</Text>}</View>{children}</ScrollView>;
}
export function Button({title,onPress,primary=false,disabled=false}:{title:string;onPress:()=>void;primary?:boolean;disabled?:boolean}){
 return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={[s.button,primary&&s.primary,disabled&&{opacity:.5}]}><Text style={[s.buttonText,primary&&s.primaryText]}>{title}</Text></Pressable>;
}
export function Choice({title,selected,onPress,checkbox=false}:{title:string;selected:boolean;onPress:()=>void;checkbox?:boolean}){
 return <Pressable accessibilityRole={checkbox?"checkbox":"radio"} accessibilityLabel={title} accessibilityState={{checked:selected}} aria-checked={selected} onPress={onPress} style={[s.button,selected&&s.selected]}><Text style={s.buttonText}>{selected?"✓ ":""}{title}</Text></Pressable>;
}
export function Field({label,value,onChange,max=100,multiline=false,disabled=false}:{label:string;value:string;onChange:(v:string)=>void;max?:number;multiline?:boolean;disabled?:boolean}){
 return <View style={{gap:4}}><Text style={s.buttonText}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={onChange} maxLength={max} editable={!disabled} multiline={multiline} style={[s.input,multiline&&s.multiline]} autoCorrect={false}/></View>;
}
export function Message({text}:{text:string}){return text?<Text accessibilityRole="alert" style={s.body}>{text}</Text>:null;}
export function dateLabel(iso:string){return new Date(iso).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});}
