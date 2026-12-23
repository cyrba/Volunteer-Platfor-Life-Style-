import { expect } from '@playwright/test';

import {
    getStagingApiUrl,
    getStagingBaseUrl,
    loadStagingEnv,
} from './stagingEnv.js';

loadStagingEnv();

export const API_URL = getStagingApiUrl();
export const SITE_URL = getStagingBaseUrl();
export const SITE_ORIGIN = new URL(SITE_URL).origin;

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

export function getUserCredentials() {
    return {
        email: process.env.TEST_USER_EMAIL || '',
        password: process.env.TEST_USER_PASSWORD || '',
        missingMessage:
            'Задайте TEST_USER_EMAIL и TEST_USER_PASSWORD в окружении или в frontend/.env',
    };
}

export function getOrganizerCredentials() {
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

async function gotoReady(page, path) {
    let lastError;

    for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
            await page.goto(path, { waitUntil: 'domcontentloaded' });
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
        // На staging заставка иногда зависает до события load и перекрывает
        // клики по интерфейсу. Она декоративная, поэтому убираем её из DOM.
        await page.evaluate(() => {
            document.getElementById('preloader')?.remove();
        });
    }
}

function isTransientNetworkError(error) {
    return /ERR_CONNECTION|ERR_HTTP2|ERR_QUIC|ERR_TIMED_OUT|ECONNRESET|ECONNREFUSED|page\.(?:goto|waitForURL): Timeout|net::ERR_/i.test(
        String(error?.message || '')
    );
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

    // Не ждём событие load после навигации: внешние ресурсы staging
    // иногда не завершают загрузку, хотя страница уже работает.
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

/**
 * Вход через реальную форму OAuth ТПУ.
 * Учётные данные не логируются и не должны попадать в отчёт.
 */
export async function loginThroughTpu(page, credentials) {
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

/**
 * Ждёт, пока после загрузки страницы завершится проверка сессии
 * и шапка переключится на авторизованного пользователя.
 */
export async function waitForAuthenticatedHeader(page) {
    await expect(page.locator('.btn-profile')).toContainText('Профиль');
}

export async function loginAsUser(page) {
    await loginThroughTpu(page, getUserCredentials());
}

export async function loginAsOrganizer(page) {
    await loginThroughTpu(page, getOrganizerCredentials());
}

export async function apiFetch(context, path, options = {}) {
    const url = /^https?:\/\//i.test(path)
        ? path
        : `${API_URL}${path.startsWith('/') ? '' : '/'}${path}`;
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

export async function getCurrentProfile(context) {
    const response = await apiFetch(context, '/api/auth/me');

    expect(response.status()).toBe(200);

    return response.json();
}

export async function getStagingEvents(context) {
    const response = await apiFetch(context, '/api/events');

    expect(response.status()).toBe(200);

    const events = await response.json();

    expect(Array.isArray(events)).toBeTruthy();

    return events;
}

export async function expectNotice(page, text, { timeout = 15000 } = {}) {
    const notice = page.locator('.notice-card');

    await expect(notice).toBeVisible({ timeout });

    if (text) {
        await expect(notice.locator('.notice-text')).toContainText(text, {
            timeout,
        });
    }

    return notice;
}

export async function closeNotice(page) {
    const notice = page.locator('.notice-card');

    await notice.locator('.notice-ok', { hasText: /^OK$/ }).click();
    await expect(notice).toHaveCount(0);
}

export async function answerConfirm(page, label) {
    const notice = page.locator('.notice-card');

    await expect(notice).toBeVisible();
    await notice.locator('.notice-ok', { hasText: label }).click();
    // Не ждём исчезновения всех .notice-card: сразу после подтверждения
    // приложение может показать следующее уведомление об успехе.
    await expect(
        page.locator('.notice-card .notice-ok', { hasText: label })
    ).toHaveCount(0);
}

export { gotoReady };
