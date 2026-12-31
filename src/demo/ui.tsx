import React,{useEffect,useRef,useState} from "react";
import {AccessibilityInfo,Animated,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import {colors} from "../theme";
import {useDemo} from "./context";

// The demo uses the original palette, with deeper ink for clear action contrast.
export const ink="#49326C", mutedInk="#625A69", surface="#FFFDFB";
export const s=StyleSheet.create({
 screen:{flex:1,backgroundColor:colors.background},
 content:{width:"100%",maxWidth:680,alignSelf:"center",paddingHorizontal:17,paddingTop:18,paddingBottom:32,gap:13},
 heading:{fontSize:34,lineHeight:40,fontWeight:"800",letterSpacing:-1.1,color:"#33223E"},
 sub:{fontSize:21,lineHeight:27,fontWeight:"700",letterSpacing:-.3,color:colors.dark},
 body:{fontSize:15,lineHeight:23,color:colors.dark},
 muted:{fontSize:13,lineHeight:19,color:mutedInk},
 card:{padding:16,backgroundColor:surface,borderRadius:20,borderColor:"#E5DDD9",borderWidth:1,gap:10},
 banner:{backgroundColor:"#E8EFE7",borderRadius:10,paddingHorizontal:11,paddingVertical:8,gap:4},
 button:{paddingHorizontal:14,paddingVertical:10,borderRadius:14,backgroundColor:surface,borderWidth:1,borderColor:"#D8CDD9",minHeight:44,justifyContent:"center",alignItems:"center"},
 primary:{backgroundColor:ink,borderColor:ink},buttonText:{fontWeight:"700",color:ink,fontSize:14,lineHeight:20},primaryText:{color:colors.white},
 input:{backgroundColor:colors.white,color:colors.dark,borderWidth:1,borderColor:"#D8CDD9",borderRadius:13,padding:13,fontSize:16,minHeight:48},
 multiline:{minHeight:136,textAlignVertical:"top",lineHeight:24},
 row:{flexDirection:"row",flexWrap:"wrap",gap:8,alignItems:"center"},
 error:{color:"#8A3241"},selected:{borderColor:ink,borderWidth:2,backgroundColor:"#EEE5F5"},
 reply:{paddingLeft:12,borderLeftWidth:2,borderLeftColor:colors.lavender,gap:8},
 rule:{height:1,backgroundColor:"#E5DDD9"},
 section:{backgroundColor:surface,borderRadius:16,borderWidth:1,borderColor:"#E5DDD9",overflow:"hidden"},
 sectionHead:{flexDirection:"row",alignItems:"center",padding:13,gap:10,minHeight:56},
 sectionBody:{paddingHorizontal:13,paddingBottom:13,gap:10},
 sectionSummary:{fontSize:12,lineHeight:17,color:mutedInk},
 quiet:{backgroundColor:"transparent",borderColor:"transparent",alignItems:"flex-start"},
 actionRow:{backgroundColor:"transparent",borderColor:"transparent",borderBottomColor:"#E5DDD9",borderRadius:0,alignItems:"stretch"},
 titleRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:8},
 avatar:{width:42,height:42,borderRadius:21,backgroundColor:"#E9E1F1",alignItems:"center",justifyContent:"center"},
});
export function Screen({title,children,warning="Fictional practice only. Saved in this browser, not uploaded. Never enter real personal information.",tab=false,footer,scrollRef}:{title:string;children:React.ReactNode;warning?:string;tab?:boolean;footer?:React.ReactNode;scrollRef?:React.Ref<React.ComponentRef<typeof ScrollView>>}){
 const {storageNotice}=useDemo();
 const content=<ScrollView ref={scrollRef} style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled"><Text accessibilityRole="header" style={s.heading}>{title}</Text><View style={s.banner}><Text style={[s.muted,{color:"#315640"}]}>{warning}</Text>{!!storageNotice&&<Text accessibilityRole="alert" style={s.error}>{storageNotice}</Text>}</View>{children}</ScrollView>;
 const layout=<View style={s.screen}>{content}{footer&&<View style={{backgroundColor:surface,borderTopWidth:1,borderTopColor:"#E5DDD9"}}><View style={[s.content,{paddingTop:8,paddingBottom:8,gap:6}]}>{footer}</View></View>}</View>;
 return tab?<SafeAreaView style={s.screen} edges={["top"]}>{layout}</SafeAreaView>:layout;
}
export function Button({title,onPress,primary=false,disabled=false,variant="default",label}:{title:string;onPress:()=>void;primary?:boolean;disabled?:boolean;variant?:"default"|"quiet"|"row";label?:string}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label??title} accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={({pressed})=>[s.button,variant==="quiet"&&s.quiet,variant==="row"&&s.actionRow,primary&&s.primary,disabled&&{opacity:.45},pressed&&!disabled&&{opacity:.74}]}><View style={variant==="row"?s.titleRow:undefined}><Text style={[s.buttonText,primary&&s.primaryText,variant==="row"&&{flex:1}]}>{title}</Text>{variant==="row"&&<Text accessibilityElementsHidden importantForAccessibility="no" style={{color:mutedInk,fontSize:23}}>›</Text>}</View></Pressable>;
}
export function Choice({title,selected,onPress,checkbox=false}:{title:string;selected:boolean;onPress:()=>void;checkbox?:boolean}){
 return <Pressable accessibilityRole={checkbox?"checkbox":"radio"} accessibilityLabel={title} accessibilityState={{checked:selected}} aria-checked={selected} onPress={onPress} style={({pressed})=>[s.button,{alignItems:"flex-start"},selected&&s.selected,pressed&&{opacity:.75}]}><Text style={s.buttonText}>{selected?"✓ ":""}{title}</Text></Pressable>;
}
function Reveal({children}:{children:React.ReactNode}){
 const opacity=useRef(new Animated.Value(1)).current;
 useEffect(()=>{let alive=true;let animation:Animated.CompositeAnimation|undefined;
  if(typeof AccessibilityInfo.isReduceMotionEnabled!=="function")return;
  AccessibilityInfo.isReduceMotionEnabled().then(reduced=>{if(alive&&!reduced){opacity.setValue(.45);animation=Animated.timing(opacity,{toValue:1,duration:150,useNativeDriver:true});animation.start();}}).catch(()=>{});
  return()=>{alive=false;animation?.stop();};
 },[opacity]);
 return <Animated.View style={[s.sectionBody,{opacity}]}>{children}</Animated.View>;
}
/** Native/web accessible progressive disclosure. A closed panel is not focusable.
 * Summaries remain visible, including the actual audience/response permissions. */
export function Disclosure({title,summary,children,defaultOpen=false,menu=false,open:controlledOpen,onOpenChange}:{title:string;summary?:string;children:React.ReactNode;defaultOpen?:boolean;menu?:boolean;open?:boolean;onOpenChange?:(open:boolean)=>void}){
 const [internalOpen,setInternalOpen]=useState(defaultOpen);
 const open=controlledOpen??internalOpen;
 function toggle(){if(controlledOpen===undefined)setInternalOpen(!open);onOpenChange?.(!open);}
 return <View style={s.section}>
   <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityHint={summary} accessibilityState={{expanded:open}} aria-expanded={open} onPress={toggle} style={({pressed})=>[s.sectionHead,pressed&&{backgroundColor:"#F1E9F5"}]}>
    <View style={{flex:1,minWidth:0,gap:2}}><Text style={s.buttonText}>{menu?"•••  ":""}{title}</Text>{!!summary&&<Text style={s.sectionSummary}>{summary}</Text>}</View>
    <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{width:12,height:12,borderRightWidth:2,borderBottomWidth:2,borderColor:ink,marginRight:4,transform:[{rotate:open?"225deg":"45deg"}]}}/>
   </Pressable>
   {open&&<Reveal>{children}</Reveal>}
 </View>;
}
export function Field({label,value,onChange,max=100,multiline=false,disabled=false,placeholder}:{label:string;value:string;onChange:(v:string)=>void;max?:number;multiline?:boolean;disabled?:boolean;placeholder?:string}){
 return <View style={{gap:5}}><Text style={[s.buttonText,{color:colors.dark}]}>{label}</Text><TextInput accessibilityLabel={label} placeholder={placeholder} placeholderTextColor={mutedInk} value={value} onChangeText={onChange} maxLength={max} editable={!disabled} multiline={multiline} style={[s.input,multiline&&s.multiline]} autoCorrect={false}/></View>;
}
export function Message({text}:{text:string}){return text?<View style={s.banner}><Text accessibilityRole="alert" style={s.body}>{text}</Text></View>:null;}
export function dateLabel(iso:string){return new Date(iso).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});}

