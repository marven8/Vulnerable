import React from "react";
import {Text,View} from "react-native";
import {router} from "expo-router";
import {useAuth} from "../src/auth-context";
import {Button,Screen,s} from "../src/demo/ui";
import {supabase} from "../src/supabase";
export default function DemoHelp(){
 const {demoActive,enterDemo}=useAuth();
 return <Screen title="Demo help and support">
 <View style={s.card}><Text style={s.sub}>Using the demo</Text><Text style={s.body}>You do not need a real account, staff approval, payment or email. Use the supplied fictional account details or the direct demo entry. Saved fictional accounts, posts, chats and preferences persist on this browser. Switch accounts to experience another member’s view. Journal entries are local and unencrypted; use fictional writing only. Other devices do not share this data.</Text>{!supabase&&!demoActive&&<Button title="Start interactive demo" onPress={()=>{enterDemo();router.replace("/(tabs)");}}/>}</View>
 <View style={s.card}><Text style={s.sub}>Privacy and community safety</Text><Text style={s.body}>In a fictional conversation you can report a post or response, mute or block a sample member, and manage limited-audience invitations. No report is sent to staff; no real person is notified.</Text>{demoActive&&<><Button title="Practice community safety" onPress={()=>router.push("/community-settings")}/><Button title="Practice moderation and provider review" onPress={()=>router.push("/practice-review")}/></>}</View>
 <View style={s.card}><Text style={s.sub}>Finding support</Text><Text style={s.body}>This demonstration is not a monitored support or emergency service. Provider profiles are fictional and cannot offer care, appointments or messages. If you need immediate help, contact local emergency services or a trusted person who can help you access support.</Text>{demoActive&&<Button title="Explore fictional support options" onPress={()=>router.push("/providers")}/>}</View>
 <Text style={s.muted}>Demo build: {process.env.EXPO_PUBLIC_DEMO_REVISION?.slice(0,12)||"local preview"}</Text>
 <Button title="Return home" onPress={()=>router.replace("/(tabs)")}/>
 </Screen>;
}
