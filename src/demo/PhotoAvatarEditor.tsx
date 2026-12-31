import React from "react";
import {Text,View} from "react-native";
import type {PhotoAvatarEditorProps} from "./local-photo-avatar";
import {s} from "./ui";

// The public demo is web-first; the Expo native build does not upload photos.
export function PhotoAvatarEditor(_props:PhotoAvatarEditorProps){
 return <View style={s.card}><Text style={s.buttonText}>Photo and AI avatar</Text><Text style={s.muted}>Try the local photo preview in the mobile web demo. AI photo-based avatar generation is not connected yet. Use the fictional Avatar Studio below.</Text></View>;
}

