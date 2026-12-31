import React from "react";
import {ActivityIndicator,Text,View} from "react-native";
import {Button,s} from "./demo/ui";
export function CollectionControls({loading,error,pageError,hasMore,loadingMore,disabled=false,retry,more,label="Load more"}:{loading:boolean;error:string;pageError:string;hasMore:boolean;loadingMore:boolean;disabled?:boolean;retry:()=>void;more:()=>void;label?:string}){
 if(loading)return <ActivityIndicator accessibilityLabel="Loading items"/>;
 if(!error&&!pageError&&!hasMore)return null;
 return <View style={{gap:8}}>
 {error?<><Text accessibilityRole="alert" style={s.body}>{error}</Text><Button title="Try again" disabled={disabled} onPress={retry}/></>:<>
 {!!pageError&&<Text accessibilityRole="alert" style={s.body}>{pageError} Previously loaded items are still available.</Text>}
 {hasMore&&<Button title={loadingMore?"Loading…":pageError?"Retry "+label.toLowerCase():label} disabled={disabled||loadingMore} onPress={more}/>}
 </>}
 </View>;
}
