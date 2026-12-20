import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: './tests',
    testMatch: /critical-path\.local\.spec\.js/,
    timeout: 180000,
    expect: {
        timeout: 10000,
    },
    use: {
        browserName: 'chromium',
        headless: true,
        baseURL: process.env.LOCAL_FRONTEND_URL || 'http://localhost:5500',
    },
    reporter: [
        ['list'],
        ['html', { outputFolder: 'playwright-report-local', open: 'never' }],
    ],
});
