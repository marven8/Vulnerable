import React,{createContext,useCallback,useContext,useEffect,useMemo,useReducer,useRef,useState} from "react";
import {Platform} from "react-native";
import {createDemoState,demoReducer,DEMO_EMAIL,type Action,type DemoState} from "./domain";
import {applyWorkspaceAction,closeAccount,createWorkspace,DEMO_STORAGE_KEY,openAccount,parseWorkspace,projectWorkspace,loginEmail,suggestedEmail,type DemoWorkspace} from "./workspace";
type ContextValue={state:DemoState;dispatch:React.Dispatch<Action>;workspace:DemoWorkspace;ready:boolean;storageNotice:string;open:(email:string,mode:"register"|"sign-in"|"quick")=>string;exit:()=>void;nextEmail:string;lastEmail:string};
const Context=createContext<ContextValue|null>(null);
export function DemoProvider({children,enabled=true}:{children:React.ReactNode;enabled?:boolean}){
 const [workspace,setWorkspace]=useState(createWorkspace),ref=useRef(workspace);
 const [ready,setReady]=useState(!enabled),[storageNotice,setStorageNotice]=useState("");
 const writable=useRef(false);
 const [recovery,recoveryDispatch]=useReducer(demoReducer,undefined,createDemoState);
 const commit=useCallback((next:DemoWorkspace)=>{
  ref.current=next;setWorkspace(next);
  if(writable.current){try{window.localStorage.setItem(DEMO_STORAGE_KEY,JSON.stringify(next));}catch{writable.current=false;setStorageNotice("Browser storage is full or unavailable. New changes are session-only; saved changes may not survive reload.");}}
 },[]);
 useEffect(()=>{
  if(!enabled){setReady(true);return;}
  if(Platform.OS!=="web"||typeof window==="undefined"){setStorageNotice("Persistent practice accounts are supported in the web demo. On this device practice data is session-only.");setReady(true);return;}
  try{
   const raw=window.localStorage.getItem(DEMO_STORAGE_KEY),stored=parseWorkspace(raw);
   if(raw&&!stored){setStorageNotice("Saved practice data could not be read. This session will not overwrite it.");setReady(true);return;}
   let next=stored??createWorkspace();
   if(!stored&&window.localStorage.getItem("vulnerable.demo.session.v1")==="1")next=openAccount(next,DEMO_EMAIL,"quick").workspace;
   ref.current=next;setWorkspace(next);
   window.localStorage.setItem(DEMO_STORAGE_KEY,JSON.stringify(next));window.localStorage.removeItem("vulnerable.demo.session.v1");writable.current=true;
  }catch{setStorageNotice("Browser storage is unavailable. New practice data will be available only for this session.");}
  setReady(true);
  const sync=(e:StorageEvent)=>{if(e.key!==DEMO_STORAGE_KEY||!writable.current)return;const next=parseWorkspace(e.newValue);if(next){ref.current=next;setWorkspace(next);}else if(e.newValue===null){const blank=createWorkspace();ref.current=blank;setWorkspace(blank);}else{writable.current=false;setStorageNotice("Saved practice data changed in another tab and could not be read. New changes are session-only.");}};
  window.addEventListener("storage",sync);return()=>window.removeEventListener("storage",sync);
 },[enabled]);
 const open=useCallback((email:string,mode:"register"|"sign-in"|"quick")=>{
  if(!enabled||!ready)return "The demo is still preparing. Try again.";
  const result=openAccount(ref.current,email,mode);if(!result.error){recoveryDispatch({kind:"reset"});commit(result.workspace);}return result.error;
 },[enabled,ready,commit]);
 const exit=useCallback(()=>{if(enabled){recoveryDispatch({kind:"reset"});commit(closeAccount(ref.current));}},[enabled,commit]);
 const owner=workspace.active;
 const dispatch=useCallback<React.Dispatch<Action>>(action=>{
  if(!enabled||!ready||ref.current.active!==owner)return;
  if(action.kind.startsWith("practiceReset")){recoveryDispatch(action);return;}
  const next=applyWorkspaceAction(ref.current,action);if(next!==ref.current)commit(next);
 },[enabled,ready,owner,commit]);
 const state=useMemo(()=>({...projectWorkspace(workspace),practiceReset:recovery.practiceReset}),[workspace,recovery.practiceReset]);
 return <Context.Provider value={{state,dispatch,workspace,ready,storageNotice,open,exit,nextEmail:suggestedEmail(workspace),lastEmail:loginEmail(workspace)}}>{children}</Context.Provider>;
}
export function useDemo(){const c=useContext(Context);if(!c)throw new Error("Demo provider unavailable");return c;}
