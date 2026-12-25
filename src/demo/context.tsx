import React,{createContext,useContext,useReducer} from "react";
import {createDemoState,demoReducer,type Action,type DemoState} from "./domain";
const Context=createContext<{state:DemoState;dispatch:React.Dispatch<Action>}|null>(null);
export function DemoProvider({children}:{children:React.ReactNode}){
 const [state,dispatch]=useReducer(demoReducer,undefined,createDemoState);
 return <Context.Provider value={{state,dispatch}}>{children}</Context.Provider>;
}
export function useDemo(){
 const c=useContext(Context);if(!c)throw new Error("Demo provider unavailable");return c;
}
