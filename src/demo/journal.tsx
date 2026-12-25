import React,{useEffect,useState} from "react";
import {Switch,Text,View} from "react-native";
import {JOURNAL_PROMPTS} from "../recovered-screen-content";
import {useDemo} from "./context";
import type {Journal} from "./domain";
import {Button,Choice,Field,Message,Screen,dateLabel,s} from "./ui";
type Entry=Omit<Journal,"createdAt"|"updatedAt">;
const categories=["Reflection","Gratitude","Personal growth","Other"];
export function DemoJournal(){
 const {state,dispatch}=useDemo();const [draft,setDraft]=useState<Entry|null>(null),[query,setQuery]=useState(""),[favoriteOnly,setFavoriteOnly]=useState(false),[auto,setAuto]=useState(false),[notice,setNotice]=useState(""),[confirm,setConfirm]=useState<string|null>(null);
 function start(prompt=""){setDraft({id:"journal-"+Date.now()+"-"+state.next,title:"",body:prompt?prompt+"\n\n":"",category:"Reflection",favorite:false,status:"draft"});setNotice("");}
 function change(v:Partial<Entry>){setDraft(d=>d?{...d,...v}:d);}
 function save(status:"saved"|"draft"){if(!draft)return;if(!draft.body.trim()&&status==="saved"){setNotice("Write a few fictional words before saving.");return;}if(!draft.body.trim()&&!draft.title.trim()){setNotice("Add a title or some writing.");return;}dispatch({kind:"journal",entry:{...draft,status}});setDraft(null);setNotice(status==="saved"?"Practice entry saved.":"Practice draft saved.");}
 useEffect(()=>{if(!auto||!draft||(!draft.title.trim()&&!draft.body.trim()))return;const timer=setTimeout(()=>{dispatch({kind:"journal",entry:{...draft,status:draft.status}});setNotice("Practice writing autosaved in session memory.");},650);return()=>clearTimeout(timer);},[auto,draft,dispatch]);
 const visible=state.journal.filter(j=>(!favoriteOnly||j.favorite)&&[j.title,j.body,j.category].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
 return <Screen title="Your demo journal" warning="Fictional writing only. Practice entries are held in session memory, not encrypted or uploaded; they disappear on exit or reload. Never put private information here.">
 {draft?<View style={s.card}><Text style={s.sub}>Practice reflection</Text><Field label="Entry title (optional)" value={draft.title} onChange={title=>change({title})}/><Field label="Fictional journal entry" value={draft.body} onChange={body=>change({body})} multiline max={5000}/><Text style={s.muted}>{draft.body.length}/5000 characters</Text>
 <Text style={s.sub}>Category</Text><View style={s.row}>{categories.map(c=><Choice key={c} title={c} selected={draft.category===c} onPress={()=>change({category:c})}/>)}</View>
 <Choice title="Favorite entry" checkbox selected={draft.favorite} onPress={()=>change({favorite:!draft.favorite})}/>
 <View style={s.row}><Text style={s.body}>Autosave practice draft</Text><Switch accessibilityLabel="Autosave practice draft" value={auto} onValueChange={setAuto}/></View>
 <Button title="Save practice entry" primary onPress={()=>save("saved")}/><Button title="Save journal draft" onPress={()=>save("draft")}/><Button title="Close editor" onPress={()=>{setDraft(null);setNotice("Editor closed. Previously saved practice entries remain.");}}/></View>:<>
 <Button title="Write a journal entry" primary onPress={()=>start()}/><Text style={s.sub}>Reflection prompts</Text>{JOURNAL_PROMPTS.map(prompt=><Button key={prompt} title={prompt} onPress={()=>start(prompt)}/>)}
 <Text style={s.sub}>Your entries ({state.journal.length})</Text><Field label="Search journal entries" value={query} onChange={setQuery}/>
 <Choice title="Favorites only" checkbox selected={favoriteOnly} onPress={()=>setFavoriteOnly(v=>!v)}/>
 {visible.length===0&&<Text style={s.body}>No matching practice entries.</Text>}
 {visible.map(j=><View key={j.id} style={s.card}><Text style={s.muted}>{dateLabel(j.updatedAt)}{j.updatedAt!==j.createdAt?" · Edited":""} · {j.category} · {j.status==="draft"?"Draft":"Saved"}</Text>{!!j.title&&<Text style={s.sub}>{j.title}</Text>}<Text numberOfLines={4} style={s.body}>{j.body}</Text>
 <Button title={j.favorite?"Remove favorite":"Favorite entry"} onPress={()=>dispatch({kind:"journal",entry:{...j,favorite:!j.favorite}})}/><Button title="Edit entry" onPress={()=>{setDraft({id:j.id,title:j.title,body:j.body,category:j.category,favorite:j.favorite,status:j.status});setNotice("");}}/><Button title="Delete practice entry" onPress={()=>setConfirm(j.id)}/>{confirm===j.id&&<><Text style={s.body}>Delete this fictional entry?</Text><Button title="Confirm delete entry" onPress={()=>{dispatch({kind:"deleteJournal",id:j.id});setConfirm(null);}}/><Button title="Cancel delete" onPress={()=>setConfirm(null)}/></>}</View>)}
 </>}<Message text={notice}/>
 </Screen>;
}
