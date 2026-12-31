import React from "react";
import {Text,View} from "react-native";
import type {PhotoAvatarEditorProps} from "./local-photo-avatar";
import {s} from "./ui";

// The public demo is web-first; the Expo native build does not upload photos.
export function PhotoAvatarEditor(_props:PhotoAvatarEditorProps){
 return <View style={s.card}><Text style={s.buttonText}>Create from a photo</Text><Text style={s.muted}>Try the local photo preview in the mobile web demo. Native photo-based avatar generation is not connected yet.</Text></View>;
}
