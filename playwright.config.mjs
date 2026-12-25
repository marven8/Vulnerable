import {defineConfig} from "@playwright/test";
export default defineConfig({
 testDir:"./browser-tests",workers:1,retries:0,timeout:30000,
 use:{baseURL:"http://127.0.0.1:4173",browserName:"chromium",viewport:{width:390,height:844}},
 webServer:{command:"python3 scripts/serve-web.py",url:"http://127.0.0.1:4173",timeout:30000,reuseExistingServer:false},
});
