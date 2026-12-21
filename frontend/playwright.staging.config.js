import { defineConfig } from '@playwright/test';

import {
    getStagingBaseUrl,
    loadStagingEnv,
} from './tests/helpers/stagingEnv.js';

loadStagingEnv();

export default defineConfig({
    testDir: './tests',
    testMatch: /critical-path\.staging\.spec\.js/,
    timeout: 180000,
    expect: {
        timeout: 15000,
    },
    // Тест меняет запись тестового пользователя, поэтому запускаем его
    // последовательно, без параллельных воркеров.
    fullyParallel: false,
    workers: 1,
    retries: process.env.CI ? 1 : 0,
    reporter: [
        ['list'],
        [
            'html',
            {
                outputFolder: 'playwright-report-staging',
                open: 'never',
            },
        ],
    ],
    use: {
        browserName: 'chromium',
        headless: true,
        baseURL: getStagingBaseUrl(),
        actionTimeout: 15000,
        navigationTimeout: 45000,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
    },
});
