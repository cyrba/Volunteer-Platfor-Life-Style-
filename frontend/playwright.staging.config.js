import { defineConfig } from '@playwright/test';

import {
    getStagingBaseUrl,
    loadStagingEnv,
} from './tests/helpers/stagingEnv.js';

loadStagingEnv();

export default defineConfig({
    testDir: './tests',
    testMatch: /\.staging\.spec\.js$/,
    timeout: 240000,
    expect: {
        timeout: 15000,
    },
    // Тест меняет запись тестового пользователя, поэтому запускаем его
    // последовательно, без параллельных воркеров.
    fullyParallel: false,
    workers: 1,
    // Staging иногда обрывает отдельные соединения, поэтому даём один повтор.
    retries: 1,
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
        actionTimeout: 20000,
        navigationTimeout: 90000,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
    },
});
