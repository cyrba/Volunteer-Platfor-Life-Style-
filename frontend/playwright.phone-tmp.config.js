import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: './tests',
    testMatch: /phone-mask\.tmp\.spec\.js/,
    timeout: 60000,
    expect: { timeout: 10000 },
    use: {
        browserName: 'chromium',
        headless: true,
        baseURL: 'http://localhost:5500',
    },
    reporter: [['list']],
});
