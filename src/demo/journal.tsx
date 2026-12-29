import React,{useEffect,useState} from "react";
import {Switch,Text,View} from "react-native";
import {JOURNAL_PROMPTS} from "../recovered-screen-content";
import {useDemo} from "./context";
import type {Journal} from "./domain";
import {Button,Choice,Disclosure,Field,Message,Screen,dateLabel,s} from "./ui";
type Entry=Omit<Journal,"createdAt"|"updatedAt">;
const categories=["Reflection","Gratitude","Personal growth","Other"];
export function DemoJournal(){
 const {state,dispatch}=useDemo();const [draft,setDraft]=useState<Entry|null>(null),[query,setQuery]=useState(""),[favoriteOnly,setFavoriteOnly]=useState(false),[auto,setAuto]=useState(false),[notice,setNotice]=useState(""),[confirm,setConfirm]=useState<string|null>(null);
 function start(prompt=""){setDraft({id:"journal-"+Date.now()+"-"+state.next,title:"",body:prompt?prompt+"\n\n":"",category:"Reflection",favorite:false,status:"draft"});setNotice("");}
 function change(v:Partial<Entry>){setDraft(d=>d?{...d,...v}:d);}
 function save(status:"saved"|"draft"){if(!draft)return;if(!draft.body.trim()&&status==="saved"){setNotice("Write a few fictional words before saving.");return;}if(!draft.body.trim()&&!draft.title.trim()){setNotice("Add a title or some writing.");return;}dispatch({kind:"journal",entry:{...draft,status}});setDraft(null);setNotice(status==="saved"?"Practice entry saved.":"Practice draft saved.");}
 useEffect(()=>{if(!auto||!draft||(!draft.title.trim()&&!draft.body.trim()))return;const timer=setTimeout(()=>{dispatch({kind:"journal",entry:{...draft,status:draft.status}});setNotice("Practice writing autosaved.");},650);return()=>clearTimeout(timer);},[auto,draft,dispatch]);
 const visible=state.journal.filter(j=>(!favoriteOnly||j.favorite)&&[j.title,j.body,j.category].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
 return <Screen title="Your demo journal" tab warning="Fictional writing only. Entries are saved separately for each practice account in this browser, not encrypted or uploaded. Never put private information here.">
 {draft?<View style={s.card}><Text style={s.sub}>Practice reflection</Text><Field label="Entry title (optional)" value={draft.title} onChange={title=>change({title})}/><Field label="Fictional journal entry" value={draft.body} onChange={body=>change({body})} multiline max={5000}/><Text style={s.muted}>{draft.body.length}/5000 characters</Text>
 <Disclosure title="Entry options" summary={draft.category+(draft.favorite?" · Favorite":"")+(auto?" · Autosave on":"")}><Text style={s.muted}>Category</Text><View style={s.row}>{categories.map(c=><Choice key={c} title={c} selected={draft.category===c} onPress={()=>change({category:c})}/>)}</View>
 <Choice title="Favorite entry" checkbox selected={draft.favorite} onPress={()=>change({favorite:!draft.favorite})}/>
 <View style={s.row}><Text style={s.body}>Autosave practice draft</Text><Switch accessibilityLabel="Autosave practice draft" value={auto} onValueChange={setAuto}/></View></Disclosure>
 <Button title="Save practice entry" primary onPress={()=>save("saved")}/><Button title="Save journal draft" onPress={()=>save("draft")}/><Button title="Close editor" onPress={()=>{setDraft(null);setNotice("Editor closed. Previously saved practice entries remain.");}}/></View>:<>
 <View style={[s.card,{backgroundColor:"#E7EFE5",borderColor:"#DCE8DF"}]}><Text style={s.sub}>A moment just for you.</Text><Text style={s.muted}>No audience. No expectation.</Text><Button title="Write a journal entry" primary onPress={()=>start()}/></View><Disclosure title="Reflection prompts" summary="Need a place to start?">{JOURNAL_PROMPTS.map(prompt=><Button key={prompt} title={prompt} variant="row" onPress={()=>start(prompt)}/>)}</Disclosure>
 <Text style={s.sub}>Your entries ({state.journal.length})</Text><Field label="Search journal entries" value={query} onChange={setQuery}/>
 <Choice title="Favorites only" checkbox selected={favoriteOnly} onPress={()=>setFavoriteOnly(v=>!v)}/>
 {visible.length===0&&<Text style={s.body}>No matching practice entries.</Text>}
 {visible.map(j=><View key={j.id} style={s.card}><Text style={s.muted}>{dateLabel(j.updatedAt)}{j.updatedAt!==j.createdAt?" · Edited":""} · {j.category} · {j.status==="draft"?"Draft":"Saved"}</Text>{!!j.title&&<Text style={s.sub}>{j.title}</Text>}<Text numberOfLines={4} style={s.body}>{j.body}</Text>
 <View style={s.row}><Button title="Edit entry" variant="quiet" onPress={()=>{setDraft({id:j.id,title:j.title,body:j.body,category:j.category,favorite:j.favorite,status:j.status});setNotice("");}}/>{j.favorite&&<Text style={s.muted}>★ Favorite</Text>}</View><Disclosure title="Entry actions" menu><Button title={j.favorite?"Remove favorite":"Favorite entry"} variant="row" onPress={()=>dispatch({kind:"journal",entry:{...j,favorite:!j.favorite}})}/><Button title="Delete practice entry" variant="row" onPress={()=>setConfirm(j.id)}/>{confirm===j.id&&<><Text style={s.body}>Delete this fictional entry?</Text><Button title="Confirm delete entry" onPress={()=>{dispatch({kind:"deleteJournal",id:j.id});setConfirm(null);}}/><Button title="Cancel delete" onPress={()=>setConfirm(null)}/></>}</Disclosure></View>)}
 </>}<Message text={notice}/>
 </Screen>;
}
