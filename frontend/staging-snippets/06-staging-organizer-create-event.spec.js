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

const PHOTO_FIXTURE_PATH =
    [
        path.resolve(process.cwd(), 'images', 'about.jpg'),
        path.resolve(process.cwd(), 'frontend', 'images', 'about.jpg'),
    ].find(candidate => fs.existsSync(candidate)) ||
    path.resolve(process.cwd(), 'images', 'about.jpg');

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

function getOrganizerCredentials() {
    return {
        email:
            process.env.TEST_ORGANIZATION_EMAIL ||
            process.env.TEST_ORGANIZER_EMAIL ||
            process.env.TEST_ORGANZATION_EMAIL ||
            '',
        password:
            process.env.TEST_ORGANIZATION_PASSWORD ||
            process.env.TEST_ORGANIZER_PASSWORD ||
            '',
        missingMessage:
            'Задайте TEST_ORGANIZATION_EMAIL и TEST_ORGANIZATION_PASSWORD в окружении или в frontend/.env',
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

async function loginAsOrganizer(page) {
    await loginThroughTpu(page, getOrganizerCredentials());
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

function pad(value) {
    return String(value).padStart(2, '0');
}

function buildFutureDate(daysFromNow = 14) {
    const date = new Date();

    date.setDate(date.getDate() + daysFromNow);

    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
        date.getDate()
    )}`;
}

function buildEventPayload({
    prefix = 'E2E staging',
    daysFromNow = 14,
    ...overrides
} = {}) {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    return {
        title: `${prefix} ${suffix}`,
        description: `Автотест staging ${suffix}`,
        date: buildFutureDate(daysFromNow),
        time: '12:30',
        durationHours: '2',
        maxParticipants: '12',
        location: 'Томск, Главный корпус ТПУ, ауд. 101',
        ...overrides,
    };
}

function toDateTime(payload) {
    return `${payload.date}T${payload.time}`;
}

async function createEventViaApi(context, payload) {
    const photo = fs.readFileSync(PHOTO_FIXTURE_PATH);

    const response = await apiFetch(context, '/api/events', {
        method: 'POST',
        multipart: {
            title: payload.title,
            description: payload.description,
            dateTime: toDateTime(payload),
            durationHours: String(payload.durationHours),
            maxParticipants: String(payload.maxParticipants),
            location: payload.location,
            photo: {
                name: 'staging-event.jpg',
                mimeType: 'image/jpeg',
                buffer: photo,
            },
        },
    });

    if (!response.ok()) {
        throw new Error(
            `Не удалось создать мероприятие через API staging: ${response.status()}`
        );
    }

    const created = await response.json();

    expect(created.id, 'API staging не вернул id созданного мероприятия').toBeTruthy();

    return created;
}

async function findEventByTitle(context, title) {
    const events = await getStagingEvents(context);

    return (
        events
            .filter(event => String(event.title || '') === String(title || ''))
            .sort((a, b) => Number(b.id) - Number(a.id))[0] || null
    );
}

async function deleteEventQuietly(context, eventId) {
    if (!eventId) return false;

    try {
        const response = await apiFetch(context, `/api/events/${eventId}`, {
            method: 'DELETE',
        });

        return response.ok();
    } catch {
        return false;
    }
}

async function deleteEventsByTitleQuietly(context, title) {
    try {
        const events = await getStagingEvents(context);
        const matches = events.filter(
            event => String(event.title || '') === String(title || '')
        );

        for (const event of matches) {
            await deleteEventQuietly(context, event.id);
        }
    } catch {
        // Cleanup не должен маскировать исходную ошибку теста.
    }
}

function getEventPhotoUrl(photoPath) {
    if (!photoPath) return '';

    return new URL(
        String(photoPath).replace(/^\//, ''),
        `${SITE_URL}/`
    ).href;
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

test('создание мероприятия с фотографией и публикация в каталоге', async ({
    page,
    context,
}) => {
    await loginAsOrganizer(page);

    const payload = buildEventPayload({
        prefix: 'E2E staging create',
    });

    let createdId = null;

    try {
        await gotoReady(page, '/admin/');

        await waitForAuthenticatedHeader(page);
        await page.locator('.create-event-btn').click();

        const modal = page.locator('.event-modal');

        await expect(modal).toBeVisible();
        await expect(page.locator('#modalTitle')).toHaveText(
            'Добавить мероприятие'
        );

        await page.locator('#title').fill(payload.title);
        await page.locator('#description').fill(payload.description);
        await page.locator('#date').fill(payload.date);
        await page.locator('#time').fill(payload.time);
        await page.locator('#durationHours').fill(payload.durationHours);
        await page
            .locator('#maxParticipants')
            .fill(payload.maxParticipants);
        await page.locator('#location').fill(payload.location);

        await expect(page.locator('#previewTitle')).toHaveText(
            payload.title
        );
        await expect(page.locator('#previewDescription')).toHaveText(
            payload.description
        );
        await expect(page.locator('#previewLocation')).toHaveText(
            payload.location
        );

        await test.step('без фотографии мероприятие не создаётся', async () => {
            await page.locator('#modalSubmit').click();

            await expectNotice(
                page,
                'Пожалуйста, добавьте фотографию мероприятия!'
            );
            await closeNotice(page);
            await expect(modal).toBeVisible();
        });

        await test.step('загрузка фото и создание мероприятия', async () => {
            await page.locator('#photo').setInputFiles(PHOTO_FIXTURE_PATH);

            await expect(page.locator('#previewPhoto')).toHaveAttribute(
                'src',
                /^blob:/
            );

            await page.locator('#modalSubmit').click();

            await expectNotice(
                page,
                'Мероприятие успешно создано!',
                { timeout: 30000 }
            );
            await expect(modal).toHaveCount(0);
            await closeNotice(page);
        });

        const created = await findEventByTitle(context, payload.title);

        expect(
            created,
            'Созданное через админку мероприятие не найдено в API staging'
        ).toBeTruthy();

        createdId = created.id;

        expect(created.description).toBe(payload.description);
        expect(created.location).toBe(payload.location);
        expect(Number(created.durationHours)).toBe(
            Number(payload.durationHours)
        );
        expect(Number(created.maxParticipants)).toBe(
            Number(payload.maxParticipants)
        );
        expect(Number(created.currentParticipants ?? 0)).toBe(0);
        expect(String(created.status || '').toUpperCase()).toBe('ACTIVE');
        expect(String(created.dateTime || '')).toContain(
            `${payload.date}T${payload.time}`
        );
        expect(created.photoPath).toBeTruthy();

        const photoResponse = await apiFetch(
            context,
            getEventPhotoUrl(created.photoPath)
        );

        expect(photoResponse.status()).toBe(200);
        expect(photoResponse.headers()['content-type'] || '').toContain(
            'image'
        );

        await test.step('мероприятие видно в админ-панели', async () => {
            await page.locator('#searchInput').fill(payload.title);

            const adminCard = page.locator(
                `.event-card2[data-event-id="${created.id}"]`
            );

            await expect(adminCard).toBeVisible();
            await expect(adminCard).toContainText(payload.title);
        });

        await test.step('мероприятие опубликовано в каталоге', async () => {
            await gotoReady(page, '/events/');
            await waitForAuthenticatedHeader(page);

            await page.locator('#searchInput').fill(payload.title);

            const publicCard = page
                .locator('.event-card2', { hasText: payload.title })
                .first();

            await expect(publicCard).toBeVisible();
            await expect(publicCard).toContainText(payload.location);

            await publicCard.locator('.card-btn').click();

            await expect(page.locator('.event-modal')).toBeVisible();
            await expect(page.locator('#viewTitle')).toHaveValue(
                payload.title
            );
            await expect(page.locator('#viewDescription')).toHaveValue(
                payload.description
            );
            await expect(page.locator('#viewLocation')).toHaveValue(
                payload.location
            );
            await expect(page.locator('#viewParticipantsCount')).toContainText(
                '0'
            );
            await expect(page.locator('#viewParticipantsCount')).toContainText(
                String(payload.maxParticipants)
            );

            const joinButton = page.locator('#joinEventBtn');

            await expect(joinButton).toBeEnabled();
            await expect(joinButton).toContainText(/Записаться/);

            await page.locator('.modal-close').click();
            await expect(page.locator('.event-modal')).toHaveCount(0);
        });
    } finally {
        if (createdId) {
            await deleteEventQuietly(context, createdId);
        } else {
            await deleteEventsByTitleQuietly(context, payload.title);
        }
    }
});
