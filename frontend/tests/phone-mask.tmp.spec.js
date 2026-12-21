import { test, expect } from '@playwright/test';

const PROFILE = {
    id: 1,
    name: 'Иван',
    surname: 'Иванов',
    email: 'ivan@tpu.ru',
    phoneNumber: '+7 900 000-00-00',
    registeredDate: '2026-09-01',
    birthDate: '2004-01-01',
    school: 'ИЯТШ (Инженерная школа ядерных технологий)',
    degree: 'Бакалавриат',
    groupUser: '8Б91',
    direction: 'Ядерные физика и технологии',
    totalPoints: 250,
    recentPointsTransactions: [],
    photoPath: '',
    myEvents: [],
};

async function setupRoutes(page) {
    await page.route('https://voltpu.ru/**', async route => {
        const request = route.request();
        const url = new URL(request.url());
        const method = request.method().toUpperCase();
        const origin = request.headers()['origin'] || 'http://localhost:5500';
        const cors = {
            'Access-Control-Allow-Origin': origin,
            'Access-Control-Allow-Credentials': 'true',
            'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type,Accept',
        };
        const json = data =>
            route.fulfill({
                status: 200,
                headers: cors,
                contentType: 'application/json; charset=utf-8',
                body: JSON.stringify(data),
            });

        if (method === 'OPTIONS') {
            return route.fulfill({ status: 204, headers: cors, body: '' });
        }
        if (url.pathname === '/api/auth/me') {
            return json(PROFILE);
        }
        if (url.pathname === '/api/auth/admin-access') {
            return route.fulfill({ status: 403, headers: cors, body: '' });
        }
        if (url.pathname === '/api/events') {
            return json([]);
        }
        return json({});
    });
}

test('phone input mask behavior', async ({ page }) => {
    await setupRoutes(page);
    await page.goto('/lk.html', { waitUntil: 'domcontentloaded' });
    await page.locator('.profile-edit').click();

    const phone = page.locator('#pfPhone');
    await expect(phone).toBeVisible();
    await expect(phone).toHaveValue('+7 900 000-00-00');
    await expect(phone).toHaveAttribute('placeholder', '+7 900 000-00-00');

    await phone.fill('89991234567');
    await expect(phone).toHaveValue('+7 999 123-45-67');

    await phone.fill('+7 (999) 123-45-67');
    await expect(phone).toHaveValue('+7 999 123-45-67');

    await phone.fill('+1 999 123-45-67');
    await expect(phone).toHaveValue('');

    await phone.click();
    await phone.pressSequentially('9991234567');
    await expect(phone).toHaveValue('+7 999 123-45-67');

    await phone.fill('+7 999 abc 12');
    await expect(phone).toHaveValue('+7 999 12');

    await phone.fill('');
    await phone.blur();
    await expect(phone).toHaveValue('');

    await phone.fill('99912');
    const dialogPromise = page.waitForEvent('dialog');
    await page.locator('.profile-save-btn').click();
    const dialog = await dialogPromise;
    expect(dialog.message()).toContain('+7 XXX XXX-XX-XX');
    await dialog.dismiss();
    await expect(page.locator('.profile-modal')).toBeVisible();
});
