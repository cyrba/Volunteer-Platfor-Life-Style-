import { test, expect } from '@playwright/test';

const PROFILE = {
    id: 1,
    name: 'Иван',
    surname: 'Петров',
    email: 'ivan@tpu.ru',
    phoneNumber: '+7 900 000-00-00',
    registeredDate: '2026-09-01',
    birthDate: '2004-01-01',
    school: 'ИШИТР (Инженерная школа информационных технологий и робототехники)',
    degree: 'Бакалавриат',
    groupUser: '8В61',
    direction: 'Информатика и вычислительная техника',
    totalPoints: 250,
    recentPointsTransactions: [],
    photoPath: 'uploads/profile/avatar.svg',
    myEvents: [],
};

const SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="#ff7729"/></svg>';

async function setupRoutes(
    page,
    { isOrganizer = false, profilePatchStatus = 200 } = {}
) {
    await page.route('https://voltpu.ru/**', async route => {
        const request = route.request();
        const url = new URL(request.url());
        const method = request.method().toUpperCase();
        const origin = request.headers()['origin'] || 'http://127.0.0.1:5173';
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
            if (method === 'PATCH' && profilePatchStatus !== 200) {
                return route.fulfill({
                    status: profilePatchStatus,
                    headers: cors,
                    contentType: 'application/json; charset=utf-8',
                    body: JSON.stringify({
                        message: 'Не удалось сохранить профиль',
                    }),
                });
            }

            return json(PROFILE);
        }

        if (url.pathname === '/api/auth/admin-access') {
            return route.fulfill({
                status: isOrganizer ? 200 : 403,
                headers: cors,
                body: '',
            });
        }

        if (url.pathname === '/api/events') {
            return json([]);
        }

        if (url.pathname === '/api/auth/tpu') {
            return route.fulfill({
                status: 200,
                contentType: 'text/html; charset=utf-8',
                body: '<!doctype html><title>TPU</title>',
            });
        }

        if (
            url.pathname.startsWith('/uploads/') ||
            url.pathname.startsWith('/images/')
        ) {
            return route.fulfill({
                status: 200,
                headers: {
                    ...cors,
                    'Cache-Control': 'public, max-age=3600',
                },
                contentType: 'image/svg+xml',
                body: SVG,
            });
        }

        return json({});
    });
}

async function gotoReady(page, path) {
    await page.goto(path);
    await page
        .locator('#preloader')
        .waitFor({ state: 'detached', timeout: 12000 })
        .catch(() => {});
}

test('шапка высокая сверху и сжимается при прокрутке', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await setupRoutes(page);
    await gotoReady(page, '/index.html');

    const header = page.locator('header');
    const topHeight = await header.evaluate(el => el.getBoundingClientRect().height);

    await page.evaluate(() => window.scrollTo(0, 400));
    await expect
        .poll(() => header.evaluate(el => el.getBoundingClientRect().height))
        .toBeLessThan(topHeight);

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect
        .poll(() => header.evaluate(el => el.getBoundingClientRect().height))
        .toBe(topHeight);
});

test('линия на главной не увеличивается при наведении', async ({ page }) => {
    await setupRoutes(page);
    await gotoReady(page, '/index.html');

    const line = page.locator('.hero-line');
    await expect(line).toBeVisible();
    await expect(line).toHaveCSS('pointer-events', 'none');

    const box = await line.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(300);

    await expect
        .poll(() => line.evaluate(element => getComputedStyle(element).scale))
        .toBe('none');
});

test('фото профиля видно в окне редактирования, оранжевый текст не перекрашивается', async ({
    page,
}) => {
    await setupRoutes(page);
    await gotoReady(page, '/lk.html');

    await expect(page.locator('.profile-avatar-image')).toHaveClass(/loaded/);
    await page.locator('.profile-edit').click();

    const modalPhoto = page.locator('.profile-modal-avatar img');
    await expect(modalPhoto).toBeVisible();
    await expect(modalPhoto).toHaveClass(/loaded/);
    await expect
        .poll(() => modalPhoto.evaluate(element => getComputedStyle(element).opacity))
        .toBe('1');

    const photoLinkText = page.locator('.profile-photo-link span');
    await photoLinkText.hover();
    await expect
        .poll(() =>
            photoLinkText.evaluate(element => getComputedStyle(element).color)
        )
        .toBe('rgb(255, 137, 69)');

    const saveText = page.locator('.profile-save-btn span');
    await saveText.hover();
    await expect
        .poll(() => saveText.evaluate(element => getComputedStyle(element).color))
        .toBe('rgb(255, 119, 41)');
});

test('в ЛК при сохранении профиля показывается кастомное уведомление', async ({
    page,
}) => {
    await setupRoutes(page);
    await gotoReady(page, '/lk.html');

    await page.locator('.profile-edit').click();
    await page.locator('.profile-save-btn').click();

    const notice = page.locator('.notice-card');
    await expect(notice).toBeVisible();
    await expect(notice.locator('.notice-text')).toHaveText(
        'Изменения успешно сохранены!'
    );
    await expect(page.locator('.profile-modal')).toHaveCount(0);

    await page.locator('.notice-ok').click();
    await expect(notice).toHaveCount(0);
});

test('в ЛК ошибка сохранения профиля выводится кастомным уведомлением', async ({
    page,
}) => {
    await setupRoutes(page, { profilePatchStatus: 400 });
    await gotoReady(page, '/lk.html');

    await page.locator('.profile-edit').click();
    await page.locator('.profile-save-btn').click();

    const notice = page.locator('.notice-card');
    await expect(notice).toBeVisible();
    await expect(notice.locator('.notice-text')).toHaveText(
        'Не удалось сохранить профиль'
    );
    await expect(page.locator('.profile-modal')).toBeVisible();

    await page.locator('.notice-ok').click();
    await expect(notice).toHaveCount(0);
    await expect(page.locator('.profile-modal')).toBeVisible();
});

test('оранжевый текст в админском окне не перекрашивается', async ({ page }) => {
    await setupRoutes(page, { isOrganizer: true });
    await gotoReady(page, '/admin.html');

    await page.locator('.create-event-btn').click();

    const submitText = page.locator('#modalSubmitText');
    await expect(submitText).toBeVisible();
    await submitText.hover();

    await expect
        .poll(() =>
            submitText.evaluate(element => getComputedStyle(element).color)
        )
        .toBe('rgb(255, 119, 41)');
});
