import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'e2e',workers:1,use:{baseURL:'http://127.0.0.1:4173',browserName:'chromium',headless:true},timeout:45000,webServer:{command:'npm run demo',url:'http://127.0.0.1:4173',reuseExistingServer:false,timeout:30000}});
