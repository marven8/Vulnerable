import {REGISTRATION_REDIRECT_URL} from "./registration";
import {RECOVERY_REDIRECT_URL} from "./account-access";
export function authRedirect(platform:string,origin:string|undefined,recovery=false):string {
 if(platform!=="web")return recovery?RECOVERY_REDIRECT_URL:REGISTRATION_REDIRECT_URL;
 if(!origin)throw new Error("Browser origin unavailable.");
 const url=new URL(origin);
 if(url.origin!==origin||!(url.protocol==="https:"||(url.protocol==="http:"&&["localhost","127.0.0.1","[::1]"].includes(url.hostname))))throw new Error("Browser authentication requires HTTPS or localhost.");
 return url.origin+"/auth/callback"+(recovery?"?type=recovery":"");
}
export function currentAuthRedirect(platform:string,recovery=false){return authRedirect(platform,typeof window==="undefined"?undefined:window.location.origin,recovery);}
