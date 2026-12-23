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

test('каталог: поиск, пагинация и карточка завершённого мероприятия', async ({
    page,
    context,
}) => {
    await loginAsUser(page);

    const events = await getStagingEvents(context);
    const activeEvent = pickUniqueEvent(
        events,
        event => String(event.status || '').toUpperCase() === 'ACTIVE'
    );
    const completedEvent =
        pickUniqueEvent(
            events,
            event => String(event.status || '').toUpperCase() === 'COMPLETED'
        ) || pickUniqueEvent(events);

    expect(activeEvent, 'На staging должно быть хотя бы одно мероприятие').toBeTruthy();

    await gotoReady(page, '/events/');

    const cards = page.locator('.event-card2');
    const searchInput = page.locator('#searchInput');

    await expect(searchInput).toBeVisible();
    await waitForAuthenticatedHeader(page);
    await expect(cards.first()).toBeVisible();
    await expect(page.locator('.events-title')).toHaveText(
        'Мероприятия для волонтеров'
    );

    await test.step('пагинация каталога', async () => {
        const totalPages = Math.max(1, Math.ceil(events.length / 8));

        if (totalPages > 1) {
            const firstPageId = await cards.first().getAttribute('data-event-id');

            await expect(page.locator('#nextPage')).toBeVisible();
            await expect(page.locator('.page-number')).toHaveCount(totalPages);

            await page.locator('#nextPage').click();
            await expect(page.locator('.page-number.active')).toHaveText('2');
            expect(await cards.first().getAttribute('data-event-id')).not.toBe(
                firstPageId
            );

            await page.locator('#prevPage').click();
            await expect(page.locator('.page-number.active')).toHaveText('1');
        } else {
            await expect(page.locator('.page-number')).toHaveCount(1);
        }
    });

    await test.step('поиск и просмотр карточки мероприятия', async () => {
        await searchInput.fill(activeEvent.title);

        const card = page
            .locator('.event-card2', { hasText: activeEvent.title })
            .first();

        await expect(card).toBeVisible();
        await card.locator('.card-btn').click();

        const modal = page.locator('.event-modal');

        await expect(modal).toBeVisible();
        await expect(page.locator('#viewTitle')).toHaveValue(activeEvent.title);
        await expect(page.locator('#viewDescription')).toHaveValue(
            activeEvent.description || ''
        );
        await expect(page.locator('#viewDate')).toHaveValue(
            String(activeEvent.dateTime || '').split('T')[0]
        );
        await expect(page.locator('#viewTime')).toHaveValue(
            String(activeEvent.dateTime || '').split('T')[1]?.slice(0, 5) || ''
        );
        await expect(page.locator('#viewLocation')).toHaveValue(
            activeEvent.location || ''
        );
        await expect(page.locator('#viewParticipantsCount')).toContainText(
            String(activeEvent.currentParticipants ?? 0)
        );
        await expect(page.locator('#viewParticipantsCount')).toContainText(
            String(activeEvent.maxParticipants ?? '—')
        );

        await page.locator('.modal-close').click();
        await expect(modal).toHaveCount(0);
    });

    await test.step('пустой результат поиска и сброс фильтра', async () => {
        await searchInput.fill(`no-such-event-${Date.now()}`);
        await expect(cards).toHaveCount(0);

        await searchInput.fill('');
        await expect(cards.first()).toBeVisible();
    });

    if (completedEvent) {
        await test.step('завершённое мероприятие нельзя выбрать для записи', async () => {
            await searchInput.fill(completedEvent.title);

            const card = page
                .locator('.event-card2', { hasText: completedEvent.title })
                .first();

            await expect(card).toBeVisible();
            await card.locator('.card-btn').click();

            const modal = page.locator('.event-modal');
            const joinButton = page.locator('#joinEventBtn');

            await expect(modal).toBeVisible();
            await expect(page.locator('#viewTitle')).toHaveValue(
                completedEvent.title
            );
            await expect(joinButton).toContainText(/Запись закрыта/);
            await expect(joinButton).toBeDisabled();

            await page.locator('.modal-close').click();
            await expect(modal).toHaveCount(0);
        });
    }
});
