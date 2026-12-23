import fs from 'node:fs';
import path from 'node:path';

import { test, expect } from '@playwright/test';

function loadEnvFile(filename) {
    const candidates = [
        path.resolve(process.cwd(), filename),
        path.resolve(process.cwd(), 'frontend', filename),
    ];
    const file = candidates.find(candidate => fs.existsSync(candidate));

    if (!file) return;

    for (const rawLine of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
        const line = rawLine.trim();

        if (!line || line.startsWith('#')) continue;

        const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(
            line
        );

        if (!match || process.env[match[1]] !== undefined) continue;

        let value = match[2].trim();

        if (
            (value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))
        ) {
            value = value.slice(1, -1);
        }

        process.env[match[1]] = value;
    }
}

for (const filename of ['.env.staging', '.env']) {
    loadEnvFile(filename);
}

const SITE_URL = (
    process.env.STAGING_BASE_URL ||
    process.env.STAGING_URL ||
    'https://voltpu.ru'
).replace(/\/+$/, '');
const API_URL = (process.env.STAGING_API_URL || SITE_URL).replace(/\/+$/, '');
const SITE_ORIGIN = new URL(SITE_URL).origin;

const USERNAME_SELECTORS = [
    '#loginform-username',
    'input[name="username"]',
    'input[name="login"]',
    'input[name="email"]',
    'input[id*="username" i]',
    'input[id*="login" i]',
    'input[id*="email" i]',
    'input[autocomplete="username"]',
    'input[type="text"]',
    'input:not([type])',
];

const PASSWORD_SELECTORS = [
    '#loginform-password',
    'input[name="password"]',
    'input[id*="password" i]',
    'input[autocomplete="current-password"]',
    'input[type="password"]',
];

const LOGIN_BUTTON_SELECTORS = [
    '#loginform-submit',
    'button[type="submit"]',
    'input[type="submit"]',
    'button:has-text("Войти")',
    'button:has-text("Вход")',
    'button:has-text("Продолжить")',
    'button:has-text("Sign in")',
    'button:has-text("Login")',
];

const CONSENT_BUTTON_SELECTORS = [
    'button:has-text("Разрешить")',
    'button:has-text("Подтвердить")',
    'button:has-text("Продолжить")',
    'button:has-text("Allow")',
    'button:has-text("Approve")',
    'button:has-text("Continue")',
];

function getUserCredentials() {
    return {
        email: process.env.TEST_USER_EMAIL || '',
        password: process.env.TEST_USER_PASSWORD || '',
        missingMessage:
            'Задайте TEST_USER_EMAIL и TEST_USER_PASSWORD в окружении или в frontend/.env',
    };
}

function isTransientNetworkError(error) {
    return /ERR_CONNECTION|ERR_HTTP2|ERR_QUIC|ERR_TIMED_OUT|ECONNRESET|ECONNREFUSED|page\.(?:goto|waitForURL): Timeout|net::ERR_/i.test(
        String(error?.message || '')
    );
}

async function gotoReady(page, urlPath) {
    let lastError;

    for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
            await page.goto(urlPath, { waitUntil: 'domcontentloaded' });
            lastError = null;
            break;
        } catch (error) {
            lastError = error;

            if (!isTransientNetworkError(error) || attempt === 2) {
                throw error;
            }

            await page.waitForTimeout(1000 * (attempt + 1));
        }
    }

    if (lastError) throw lastError;

    const preloader = page.locator('#preloader');
    const detached = await preloader
        .waitFor({ state: 'detached', timeout: 6000 })
        .then(() => true)
        .catch(() => false);

    if (!detached) {
        await page.evaluate(() => {
            document.getElementById('preloader')?.remove();
        });
    }
}

async function findVisibleField(page, selectors, timeout = 30000) {
    const startedAt = Date.now();

    while (Date.now() - startedAt < timeout) {
        for (const selector of selectors) {
            const field = page.locator(selector).first();

            if (await field.isVisible().catch(() => false)) {
                return field;
            }
        }

        await page.waitForTimeout(250);
    }

    throw new Error(
        `На странице авторизации ТПУ не найдено поле: ${selectors.join(', ')}`
    );
}

async function clickFirstVisible(page, selectors, timeout = 30000) {
    const button = await findVisibleField(page, selectors, timeout);

    await button.evaluate(element => element.click());
}

async function waitForSiteReturn(page, timeout = 60000) {
    await page.waitForURL(
        url =>
            url.origin === SITE_ORIGIN &&
            !url.pathname.startsWith('/api/auth/'),
        { timeout, waitUntil: 'commit' }
    );
}

async function loginThroughTpuOnce(page, credentials) {
    await gotoReady(page, '/');

    const loginLink = page.locator('.btn-profile');

    await expect(loginLink).toBeVisible();
    await expect(loginLink).toHaveAttribute('href', /\/api\/auth\/tpu\/?$/);
    await expect(loginLink).toContainText(/Войти/);

    await Promise.all([
        page.waitForURL(url => url.hostname === 'oauth.tpu.ru', {
            timeout: 60000,
            waitUntil: 'commit',
        }),
        loginLink.evaluate(element => element.click()),
    ]);

    const usernameField = await findVisibleField(page, USERNAME_SELECTORS);

    await usernameField.fill(credentials.email);

    const passwordField = await findVisibleField(page, PASSWORD_SELECTORS);

    await passwordField.fill(credentials.password);
    await clickFirstVisible(page, LOGIN_BUTTON_SELECTORS);

    try {
        await waitForSiteReturn(page, 60000);
    } catch (error) {
        const consentButton = await findVisibleField(
            page,
            CONSENT_BUTTON_SELECTORS,
            1000
        ).catch(() => null);

        if (!consentButton) throw error;

        await consentButton.evaluate(element => element.click());
        await waitForSiteReturn(page);
    }

    await expect(page.locator('.btn-profile')).toContainText('Профиль');
}

async function loginThroughTpu(page, credentials) {
    expect(credentials?.email, credentials?.missingMessage).toBeTruthy();
    expect(credentials?.password, credentials?.missingMessage).toBeTruthy();

    for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
            await loginThroughTpuOnce(page, credentials);
            return;
        } catch (error) {
            if (!isTransientNetworkError(error) || attempt === 2) {
                throw error;
            }

            await page.waitForTimeout(1500 * (attempt + 1));
            await page.context().clearCookies().catch(() => {});
        }
    }
}

async function waitForAuthenticatedHeader(page) {
    await expect(page.locator('.btn-profile')).toContainText('Профиль');
}

async function loginAsUser(page) {
    await loginThroughTpu(page, getUserCredentials());
}

async function apiFetch(context, urlPath, options = {}) {
    const url = /^https?:\/\//i.test(urlPath)
        ? urlPath
        : `${API_URL}${urlPath.startsWith('/') ? '' : '/'}${urlPath}`;
    let lastError;

    for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
            return await context.request.fetch(url, options);
        } catch (error) {
            lastError = error;

            await new Promise(resolve =>
                setTimeout(resolve, 500 * (attempt + 1))
            );
        }
    }

    throw lastError;
}

async function getCurrentProfile(context) {
    const response = await apiFetch(context, '/api/auth/me');

    expect(response.status()).toBe(200);

    return response.json();
}

async function getStagingEvents(context) {
    const response = await apiFetch(context, '/api/events');

    expect(response.status()).toBe(200);

    const events = await response.json();

    expect(Array.isArray(events)).toBeTruthy();

    return events;
}

async function expectNotice(page, text, { timeout = 15000 } = {}) {
    const notice = page.locator('.notice-card');

    await expect(notice).toBeVisible({ timeout });

    if (text) {
        await expect(notice.locator('.notice-text')).toContainText(text, {
            timeout,
        });
    }

    return notice;
}

async function closeNotice(page) {
    const notice = page.locator('.notice-card');

    await notice.locator('.notice-ok', { hasText: /^OK$/ }).click();
    await expect(notice).toHaveCount(0);
}

async function answerConfirm(page, label) {
    const notice = page.locator('.notice-card');

    await expect(notice).toBeVisible();
    await notice.locator('.notice-ok', { hasText: label }).click();
    await expect(
        page.locator('.notice-card .notice-ok', { hasText: label })
    ).toHaveCount(0);
}

function getRemainingPlaces(event) {
    if (event.remainingPlaces !== undefined && event.remainingPlaces !== null) {
        return Number(event.remainingPlaces);
    }

    if (event.maxParticipants === null || event.maxParticipants === undefined) {
        return Infinity;
    }

    return Number(event.maxParticipants) - Number(event.currentParticipants || 0);
}

function pickEventForCriticalPath(events, profile) {
    const joinedIds = new Set(
        (profile.myEvents || []).map(item => Number(item.id))
    );
    const now = Date.now();

    const available = (Array.isArray(events) ? events : []).filter(event => {
        const status = String(event.status || '').toUpperCase();

        if (status !== 'ACTIVE') return false;
        if (joinedIds.has(Number(event.id))) return false;
        if (getRemainingPlaces(event) <= 0) return false;

        const startsAt = Date.parse(event.dateTime);

        return Number.isFinite(startsAt) && startsAt > now;
    });

    if (available.length === 0) return null;

    const titleCounts = new Map();

    for (const event of events) {
        const title = String(event.title || '');
        titleCounts.set(title, (titleCounts.get(title) || 0) + 1);
    }

    const uniqueByTitle = available.filter(
        event => titleCounts.get(String(event.title || '')) === 1
    );

    const pool = uniqueByTitle.length > 0 ? uniqueByTitle : available;

    return pool.sort(
        (a, b) => Date.parse(b.dateTime) - Date.parse(a.dateTime)
    )[0];
}

function pickUniqueEvent(events, predicate = () => true) {
    const list = Array.isArray(events) ? events : [];
    const titleCounts = new Map();

    for (const item of list) {
        const title = String(item.title || '');
        titleCounts.set(title, (titleCounts.get(title) || 0) + 1);
    }

    const matching = list.filter(predicate);
    const unique = matching.filter(
        item => titleCounts.get(String(item.title || '')) === 1
    );

    return (
        [...(unique.length > 0 ? unique : matching)].sort(
            (a, b) => Date.parse(b.dateTime) - Date.parse(a.dateTime)
        )[0] || null
    );
}

test('личный кабинет: профиль, баллы, валидация редактирования и выход', async ({
    page,
    context,
}) => {
    await loginAsUser(page);

    const profile = await getCurrentProfile(context);

    await gotoReady(page, '/lk/');

    await expect(page.locator('.lk-banner-title')).toHaveText(
        'Личный кабинет'
    );
    await waitForAuthenticatedHeader(page);
    await expect(page.locator('.profile-card')).toBeVisible();
    await expect(page.locator('.profile-name')).toContainText(profile.name);
    await expect(page.locator('.profile-name')).toContainText(profile.surname);
    await expect(page.locator('.profile-info')).toContainText(profile.email);

    if (profile.school) {
        await expect(page.locator('.profile-study')).toContainText(
            profile.school
        );
    }

    if (profile.groupUser) {
        await expect(page.locator('.profile-study')).toContainText(
            profile.groupUser
        );
    }

    await expect(page.locator('.volunteer-points')).toContainText(
        'Сумма баллов'
    );
    await expect(
        page.locator('.volunteer-points .my-events-points')
    ).toContainText(String(Number(profile.totalPoints) || 0));

    await test.step('мои мероприятия отображаются в личном кабинете', async () => {
        const myEvents = profile.myEvents || [];

        if (myEvents.length > 0) {
            await expect(page.locator('.my-event-item')).toHaveCount(
                myEvents.length
            );
            await expect(page.locator('.my-event-item').first()).toBeVisible();
            await expect(page.locator('.my-event-status').first()).toContainText(
                /Активно|Идёт|Завершено/
            );
        } else {
            await expect(page.locator('.my-events-empty')).toBeVisible();
        }
    });

    await test.step('редактирование профиля: валидация без сохранения', async () => {
        await page.locator('.profile-edit').click();

        const modal = page.locator('.profile-modal');

        await expect(modal).toBeVisible();
        await expect(page.locator('#pfName')).toHaveValue(profile.name || '');
        await expect(page.locator('#pfSurname')).toHaveValue(
            profile.surname || ''
        );
        await expect(page.locator('#pfEmail')).toHaveValue(profile.email || '');
        await expect(page.locator('#pfEmail')).toBeDisabled();
        await expect(page.locator('#pfRegDate')).toBeDisabled();

        await page.locator('#pfPhone').fill('123');
        await page.locator('.profile-save-btn').click();

        await expectNotice(page, 'Введите российский номер телефона');
        await closeNotice(page);

        await expect(modal).toBeVisible();
        await page.locator('.profile-modal-close').click();
        await expect(modal).toHaveCount(0);
    });

    await test.step('выход из аккаунта', async () => {
        await page.locator('.lk-banner-exit').click();
        await answerConfirm(page, 'Подтвердить');

        await page.waitForURL(
            url =>
                url.origin === SITE_ORIGIN &&
                (url.pathname === '/' || url.pathname === '/index.html'),
            { timeout: 15000, waitUntil: 'commit' }
        );

        await expect(page.locator('.btn-profile')).toContainText(/Войти/);

        const meResponse = await apiFetch(context, '/api/auth/me');

        expect(meResponse.status()).toBe(401);
    });
});
