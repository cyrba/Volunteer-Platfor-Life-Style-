import { test, expect } from '@playwright/test';

const SITE_URL = 'https://voltpu.ru';
const LOGIN_URL = `${SITE_URL}/api/auth/tpu`;
const OAUTH_URL = 'https://oauth.tpu.ru/authorize';

test.describe('Авторизация через ТПУ (удалённый стенд)', () => {
    test('неавторизованный пользователь видит кнопку входа и получает 401', async ({
        page,
    }) => {
        // Открываем сайт в чистом браузерном контексте.
        await page.goto(SITE_URL, { waitUntil: 'domcontentloaded' });

        const loginButton = page.locator('.btn-profile');

        await expect(loginButton).toBeVisible();
        await expect(loginButton).toHaveAttribute('href', LOGIN_URL);

        // Проверяем API текущего пользователя из браузера,
        // чтобы запрос шёл с теми же cookie, что и у страницы.
        const authResponse = await page.evaluate(async () => {
            const response = await fetch('/api/auth/me', {
                method: 'GET',
                credentials: 'include',
            });

            return {
                status: response.status,
                body: response.status === 200
                    ? await response.json()
                    : null,
            };
        });

        // В чистой сессии пользователь не должен быть авторизован.
        expect(authResponse.status).toBe(401);
        expect(authResponse.body).toBeNull();
    });

    test('вход через ТПУ перенаправляет на OAuth-страницу', async ({
        request,
    }) => {
        const response = await request.get(LOGIN_URL, {
            maxRedirects: 0,
        });

        expect([302, 303, 307]).toContain(response.status());

        const location = response.headers().location;

        expect(location).toBeTruthy();

        const oauthUrl = new URL(location);

        expect(`${oauthUrl.origin}${oauthUrl.pathname}`).toBe(OAUTH_URL);
        expect(oauthUrl.searchParams.get('client_id')).toBeTruthy();
        expect(oauthUrl.searchParams.get('response_type')).toBe('code');
        expect(oauthUrl.searchParams.get('redirect_uri')).toBe(
            `${SITE_URL}/api/auth/tpu/callback`
        );
        expect(oauthUrl.searchParams.get('state')).toBeTruthy();
    });

    test('OAuth callback отклоняет запрос с неверным state', async ({
        request,
    }) => {
        const response = await request.get(
            `${SITE_URL}/api/auth/tpu/callback?code=invalid&state=invalid`,
            { maxRedirects: 0 }
        );

        // Без сохранённого в сессии state callback не должен авторизовать.
        expect([400, 401, 403]).toContain(response.status());
    });

    test('защищённые эндпоинты недоступны без авторизации', async ({
        request,
    }) => {
        const profileResponse = await request.get(
            `${SITE_URL}/api/auth/me`
        );

        expect(profileResponse.status()).toBe(401);

        const adminResponse = await request.get(
            `${SITE_URL}/api/auth/admin-access`
        );

        expect([401, 403]).toContain(adminResponse.status());

        const logoutResponse = await request.post(
            `${SITE_URL}/api/auth/logout`
        );

        expect(logoutResponse.status()).toBe(401);
    });

    test('недействительный JWT не даёт доступ к профилю', async ({
        request,
    }) => {
        const response = await request.get(`${SITE_URL}/api/auth/me`, {
            headers: {
                Cookie: 'JWT=invalid-token',
            },
        });

        expect(response.status()).toBe(401);
    });
});
