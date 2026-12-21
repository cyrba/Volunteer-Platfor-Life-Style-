import { test, expect } from '@playwright/test';

import {
    getStagingApiUrl,
    getStagingBaseUrl,
    loadStagingEnv,
} from './helpers/stagingEnv.js';

loadStagingEnv();

const API_URL = getStagingApiUrl();
const SITE_URL = getStagingBaseUrl();
const SITE_ORIGIN = new URL(SITE_URL).origin;
const TEST_USER_EMAIL = process.env.TEST_USER_EMAIL || '';
const TEST_USER_PASSWORD = process.env.TEST_USER_PASSWORD || '';

const USERNAME_SELECTORS = [
    'input[name="username"]',
    'input[name="login"]',
    'input[name="email"]',
    'input[id*="username" i]',
    'input[id*="login" i]',
    'input[id*="email" i]',
    'input[formcontrolname="username"]',
    'input[formcontrolname="login"]',
    'input[formcontrolname="email"]',
    'input[autocomplete="username"]',
    'input[type="email"]',
    'input[placeholder*="Логин" i]',
    'input[placeholder*="Email" i]',
    'input[placeholder*="Почта" i]',
    'input[aria-label*="Логин" i]',
    'input[aria-label*="Email" i]',
    'input[type="text"]',
    'input:not([type])',
];

const PASSWORD_SELECTORS = [
    'input[name="password"]',
    'input[id*="password" i]',
    'input[formcontrolname="password"]',
    'input[autocomplete="current-password"]',
    'input[placeholder*="Пароль" i]',
    'input[aria-label*="Пароль" i]',
    'input[type="password"]',
];

const NEXT_BUTTON_SELECTORS = [
    'button[type="submit"]',
    'input[type="submit"]',
    'button:has-text("Далее")',
    'button:has-text("Продолжить")',
    'button:has-text("Next")',
    'button:has-text("Continue")',
];

const LOGIN_BUTTON_SELECTORS = [
    'button[type="submit"]',
    'input[type="submit"]',
    'button:has-text("Войти")',
    'button:has-text("Вход")',
    'button:has-text("Продолжить")',
    'button:has-text("Sign in")',
    'button:has-text("Login")',
    'button:has-text("Log in")',
];

const CONSENT_BUTTON_SELECTORS = [
    'button:has-text("Разрешить")',
    'button:has-text("Подтвердить")',
    'button:has-text("Продолжить")',
    'button:has-text("Allow")',
    'button:has-text("Approve")',
    'button:has-text("Continue")',
];

async function gotoReady(page, path) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await page
        .locator('#preloader')
        .waitFor({ state: 'detached', timeout: 12000 })
        .catch(() => {});
}

async function findVisibleField(page, selectors, timeout = 15000) {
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

async function clickFirstVisible(page, selectors, timeout = 10000) {
    const button = await findVisibleField(page, selectors, timeout);

    await button.click();
}

async function waitForSiteReturn(page, timeout = 60000) {
    await page.waitForURL(
        url =>
            url.origin === SITE_ORIGIN &&
            !url.pathname.startsWith('/api/auth/'),
        { timeout }
    );
}

async function loginThroughTpu(page) {
    expect(
        TEST_USER_EMAIL,
        'Задайте TEST_USER_EMAIL в окружении или в frontend/.env'
    ).toBeTruthy();
    expect(
        TEST_USER_PASSWORD,
        'Задайте TEST_USER_PASSWORD в окружении или в frontend/.env'
    ).toBeTruthy();

    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });

    const loginLink = page.locator('.btn-profile');

    await expect(loginLink).toBeVisible();
    await expect(loginLink).toHaveAttribute('href', /\/api\/auth\/tpu\/?$/);

    await Promise.all([
        page.waitForURL(
            url => url.hostname === 'oauth.tpu.ru',
            { timeout: 60000 }
        ),
        loginLink.click(),
    ]);

    const usernameField = await findVisibleField(page, USERNAME_SELECTORS);

    await usernameField.fill(TEST_USER_EMAIL);

    // Часть SSO-форм сначала просит логин, а пароль показывает на втором шаге.
    let passwordField = await findVisibleField(
        page,
        PASSWORD_SELECTORS,
        2000
    ).catch(() => null);

    if (!passwordField) {
        await clickFirstVisible(page, NEXT_BUTTON_SELECTORS);
        passwordField = await findVisibleField(page, PASSWORD_SELECTORS, 20000);
    }

    await passwordField.fill(TEST_USER_PASSWORD);
    await clickFirstVisible(page, LOGIN_BUTTON_SELECTORS);

    // На некоторых OAuth-провайдерах после входа показывается экран согласия.
    try {
        await waitForSiteReturn(page, 30000);
    } catch (error) {
        const consentButton = await findVisibleField(
            page,
            CONSENT_BUTTON_SELECTORS,
            1000
        ).catch(() => null);

        if (!consentButton) throw error;

        await consentButton.click();
        await waitForSiteReturn(page);
    }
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

test('критический путь на staging: вход через ТПУ → каталог → запись → ЛК → отмена', async ({
    page,
    context,
}) => {
    await test.step('вход через авторизацию ТПУ', async () => {
        await loginThroughTpu(page);

        await gotoReady(page, '/lk.html');

        await expect(page.locator('.profile-name')).toBeVisible();
    });

    const profileResponse = await context.request.get(`${API_URL}/api/auth/me`);

    expect(profileResponse.status()).toBe(200);

    const profile = await profileResponse.json();

    expect(profile.id).toBeTruthy();
    expect(profile.myEvents).toBeDefined();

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

            await expect(page.locator('.profile-card')).toBeVisible();
            await expect(page.locator('.profile-name')).toBeVisible();

            if (profile.email) {
                await expect(page.locator('.profile-info')).toContainText(
                    profile.email
                );
            }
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
