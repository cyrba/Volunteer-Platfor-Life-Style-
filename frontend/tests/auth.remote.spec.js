
import { test, expect } from '@playwright/test';

const SITE_URL = 'https://voltpu.ru';
const LOGIN_URL = `${SITE_URL}/api/auth/tpu`;

test('проверка начального состояния авторизации пользователя', async ({ page }) => {
    // Открываем сайт в чистом браузерном контексте
    await page.goto(SITE_URL, { waitUntil: 'domcontentloaded' });

    // Проверяем, что кнопка входа ведёт на авторизацию ТПУ
    const loginButton = page.locator('.btn-profile');

    await expect(loginButton).toHaveAttribute('href', LOGIN_URL);

    // Проверяем API текущего пользователя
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

    // В чистой сессии пользователь не должен быть авторизован
    expect(authResponse.status).toBe(401);

    console.log('Кнопка входа:', await loginButton.getAttribute('href'));
    console.log('Статус авторизации:', authResponse.status);
});

