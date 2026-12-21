import { test, expect } from '@playwright/test';

import {
    getStagingApiUrl,
    getStagingBaseUrl,
    loadStagingEnv,
} from './helpers/stagingEnv.js';

loadStagingEnv();

const API_URL = getStagingApiUrl();
const SITE_URL = getStagingBaseUrl();
const TEST_USER_EMAIL = process.env.TEST_USER_EMAIL || '';
const TEST_USER_PASSWORD = process.env.TEST_USER_PASSWORD || '';

async function gotoReady(page, path) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await page
        .locator('#preloader')
        .waitFor({ state: 'detached', timeout: 12000 })
        .catch(() => {});
}

async function loginAndAuthorizeBrowser(context, request) {
    expect(
        TEST_USER_EMAIL,
        'Задайте TEST_USER_EMAIL в окружении или в frontend/.env'
    ).toBeTruthy();
    expect(
        TEST_USER_PASSWORD,
        'Задайте TEST_USER_PASSWORD в окружении или в frontend/.env'
    ).toBeTruthy();

    const loginResponse = await request.post(`${API_URL}/api/auth/login`, {
        data: {
            email: TEST_USER_EMAIL,
            password: TEST_USER_PASSWORD,
        },
    });

    expect(
        loginResponse.status(),
        `Не удалось войти тестовым пользователем: ${await loginResponse.text()}`
    ).toBe(204);

    const setCookie = loginResponse.headers()['set-cookie'] || '';
    const match = /(?:^|,\s*)JWT=([^;]+)/.exec(setCookie);

    expect(match, `JWT не найден в Set-Cookie: ${setCookie}`).not.toBeNull();

    await context.addCookies([
        {
            name: 'JWT',
            value: match[1],
            url: SITE_URL,
            httpOnly: true,
            secure: SITE_URL.startsWith('https://'),
            sameSite: 'Lax',
        },
    ]);

    return match[1];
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

    // Предпочитаем мероприятие с уникальным названием, чтобы однозначно
    // найти его карточку в каталоге и личном кабинете.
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

test('критический путь на staging: вход → каталог → запись → ЛК → отмена', async ({
    page,
    context,
    request,
}) => {
    const token = await loginAndAuthorizeBrowser(context, request);

    expect(token).toBeTruthy();

    const profileResponse = await context.request.get(`${API_URL}/api/auth/me`);

    expect(profileResponse.status()).toBe(200);

    const profile = await profileResponse.json();

    expect(profile.email).toBe(TEST_USER_EMAIL);

    const eventsResponse = await context.request.get(`${API_URL}/api/events`);

    expect(eventsResponse.status()).toBe(200);

    const events = await eventsResponse.json();
    const event = pickEventForCriticalPath(events, profile);

    expect(
        event,
        'На staging нет доступного активного мероприятия со свободными местами, на которое тестовый пользователь ещё не записан'
    ).toBeTruthy();

    let joining = false;

    try {
        await test.step('личный кабинет открывается под тестовым пользователем', async () => {
            await gotoReady(page, '/lk.html');

            await expect(page.locator('.profile-name')).toBeVisible();
            await expect(page.locator('.profile-info')).toContainText(
                TEST_USER_EMAIL
            );
        });

        await test.step('каталог: поиск мероприятия и запись', async () => {
            await gotoReady(page, '/events.html');

            const searchInput = page.locator('#searchInput');

            await expect(searchInput).toBeVisible();
            await searchInput.fill(event.title);

            const card = page
                .locator('.event-card2', { hasText: event.title })
                .first();

            await expect(card).toBeVisible();
            await card.locator('.card-btn').click();

            await expect(page.locator('.event-modal')).toBeVisible();

            const joinButton = page.locator('#joinEventBtn');

            await expect(joinButton).toBeEnabled();
            await expect(joinButton).toContainText(/Записаться/);
            await joinButton.click();
            joining = true;

            await expect(joinButton).toContainText(/Отменить запись/, {
                timeout: 15000,
            });

            const successNotice = page.locator('.notice-card');

            await expect(successNotice).toBeVisible();
            await expect(successNotice.locator('.notice-text')).toContainText(
                event.title
            );
            await page.locator('.notice-ok').click();
            await expect(successNotice).toHaveCount(0);

            await page.locator('.modal-close').click();
            await expect(page.locator('.event-modal')).toHaveCount(0);
        });

        await test.step('личный кабинет: мероприятие появилось в «Моих мероприятиях»', async () => {
            await gotoReady(page, '/lk.html');

            const myCard = page
                .locator('.my-event-item', { hasText: event.title })
                .first();

            await expect(myCard).toBeVisible();
            await expect(myCard.locator('.my-event-status')).toContainText(
                'Активно'
            );

            await myCard.locator('.card-btn').click();
            await expect(page.locator('.event-modal')).toBeVisible();

            const cancelButton = page.locator('#joinEventBtn');

            await expect(cancelButton).toContainText(/Отменить запись/);
        });

        await test.step('личный кабинет: отмена записи', async () => {
            const cancelButton = page.locator('#joinEventBtn');

            await cancelButton.click();
            joining = false;

            await expect(cancelButton).toContainText(/Записаться/, {
                timeout: 15000,
            });

            const successNotice = page.locator('.notice-card');

            await expect(successNotice).toBeVisible();
            await expect(
                successNotice.locator('.notice-text')
            ).toContainText(event.title);
            await page.locator('.notice-ok').click();
            await expect(successNotice).toHaveCount(0);

            await page.locator('.modal-close').click();
            await expect(page.locator('.event-modal')).toHaveCount(0);

            await expect(
                page.locator('.my-event-item', { hasText: event.title })
            ).toHaveCount(0);
        });

        await test.step('API подтверждает, что запись отменена', async () => {
            const updatedProfileResponse = await context.request.get(
                `${API_URL}/api/auth/me`
            );

            expect(updatedProfileResponse.status()).toBe(200);

            const updatedProfile = await updatedProfileResponse.json();

            expect(
                (updatedProfile.myEvents || []).some(
                    item => Number(item.id) === Number(event.id)
                )
            ).toBe(false);
        });
    } finally {
        // Если тест упал после записи, возвращаем стенду исходное состояние.
        if (joining) {
            await context.request
                .delete(`${API_URL}/api/events/${event.id}/join`)
                .catch(() => {});
        }
    }
});
