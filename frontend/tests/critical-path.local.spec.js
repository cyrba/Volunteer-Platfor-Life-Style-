import { execFileSync } from 'node:child_process';

import { test, expect } from '@playwright/test';

const API_URL = process.env.LOCAL_API_URL || 'http://localhost:8080';
const FRONTEND_URL = process.env.LOCAL_FRONTEND_URL || 'http://localhost:5500';

const PSQL_BIN = process.env.PSQL_BIN || 'psql';
const PGHOST = process.env.PGHOST || '127.0.0.1';
const PGPORT = process.env.PGPORT || '5432';
const PGUSER = process.env.PGUSER || 'postgres';
const PGPASSWORD = process.env.PGPASSWORD || '';
const PGDATABASE = process.env.PGDATABASE || 'volunteer';

function query(sql) {
    return execFileSync(
        PSQL_BIN,
        [
            '-h', PGHOST,
            '-p', PGPORT,
            '-U', PGUSER,
            '-d', PGDATABASE,
            '-tA',
            '-v', 'ON_ERROR_STOP=1',
            '-c', sql,
        ],
        {
            env: { ...process.env, PGPASSWORD },
            encoding: 'utf8',
        }
    ).trim();
}

function escapeSql(value) {
    return String(value).replace(/'/g, "''");
}

function seedEvent({
    hoursFromNow = 24,
    durationHours = 2,
    status = 'ACTIVE',
    maxParticipants = 10,
} = {}) {
    const title = `E2E-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const row = query(`
        INSERT INTO events (
            title,
            description,
            date_time,
            duration_hours,
            location,
            max_participants,
            status,
            created_at,
            updated_at
        )
        VALUES (
            '${escapeSql(title)}',
            'E2E critical path event',
            (now() AT TIME ZONE 'Asia/Tomsk') + interval '${Number(hoursFromNow)} hours',
            ${Number(durationHours)},
            'Tomsk',
            ${Number(maxParticipants)},
            '${escapeSql(status)}',
            now() AT TIME ZONE 'Asia/Tomsk',
            now() AT TIME ZONE 'Asia/Tomsk'
        )
        RETURNING id;
    `);

    return {
        id: Number(row.split(/\s+/)[0]),
        title,
    };
}

async function registerAndLogin(request) {
    const email = `e2e.${Date.now()}.${Math.random().toString(36).slice(2, 8)}@test.local`;
    const password = 'password123';

    const registerResponse = await request.post(`${API_URL}/api/auth/register`, {
        data: { email, password },
    });

    expect(registerResponse.ok(), await registerResponse.text()).toBeTruthy();

    const loginResponse = await request.post(`${API_URL}/api/auth/login`, {
        data: { email, password },
    });

    expect(loginResponse.status()).toBe(204);

    const setCookie = loginResponse.headers()['set-cookie'] || '';
    const match = /(?:^|,\s*)JWT=([^;]+)/.exec(setCookie);

    expect(match, `JWT не найден в Set-Cookie: ${setCookie}`).not.toBeNull();

    return {
        email,
        password,
        token: match[1],
    };
}

async function loginInBrowser(context, user) {
    await context.addCookies([
        {
            name: 'JWT',
            value: user.token,
            url: FRONTEND_URL,
            httpOnly: true,
            sameSite: 'Lax',
        },
    ]);
}

test('критический путь: вход → каталог → запись → ЛК → отмена', async ({
    page,
    context,
    request,
}) => {
    const event = seedEvent();
    const user = await registerAndLogin(request);

    await loginInBrowser(context, user);

    await page.goto('/lk.html', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('.profile-name')).toBeVisible();
    await expect(page.locator('.profile-info')).toContainText(user.email);
    await expect(page.locator('.my-events-empty')).toBeVisible();

    await page.goto('/events.html', { waitUntil: 'domcontentloaded' });

    const catalogCard = page
        .locator('.event-card2', { hasText: event.title })
        .first();

    await expect(catalogCard).toBeVisible();

    await catalogCard.locator('.card-btn').click();

    await expect(page.locator('.event-modal')).toBeVisible();

    const joinButton = page.locator('#joinEventBtn');

    await expect(joinButton).toBeEnabled();
    await joinButton.click();
    await expect(joinButton).toContainText(/Отменить запись/, { timeout: 10000 });

    await page.goto('/lk.html', { waitUntil: 'domcontentloaded' });

    const myCard = page
        .locator('.my-event-item', { hasText: event.title })
        .first();

    await expect(myCard).toBeVisible();
    await expect(myCard.locator('.my-event-status')).toContainText('Активно');

    await myCard.locator('.card-btn').click();

    await expect(page.locator('.event-modal')).toBeVisible();

    const cancelButton = page.locator('#joinEventBtn');

    await expect(cancelButton).toContainText(/Отменить запись/);
    await cancelButton.click();
    await expect(cancelButton).toContainText(/Записаться/, {
        timeout: 10000,
    });

    const successNotice = page.locator('.notice-card');

    await expect(successNotice).toBeVisible();
    await page.locator('.notice-ok').click();
    await expect(successNotice).toHaveCount(0);

    await page.locator('.modal-close').click();

    await expect(page.locator('.my-events-empty')).toBeVisible();
    await expect(
        page.locator('.my-event-item', { hasText: event.title })
    ).toHaveCount(0);

    const profileResponse = await context.request.get(`${API_URL}/api/auth/me`);

    expect(profileResponse.ok()).toBeTruthy();

    const profile = await profileResponse.json();

    expect(
        profile.myEvents.some(item => Number(item.id) === event.id)
    ).toBeFalsy();
});

async function loginAs(request, user) {
    const response = await request.post(`${API_URL}/api/auth/login`, {
        data: { email: user.email, password: user.password },
    });

    expect(response.status()).toBe(204);
}

function countParticipants(eventId) {
    return Number(
        query(
            `SELECT count(*) FROM event_participants WHERE event_id = ${Number(eventId)};`
        )
    );
}

test('критический путь: запись на мероприятие — дубль, нехватка мест, отмена и прошедшее событие', async ({
    request,
}) => {
    const event = seedEvent({ maxParticipants: 1 });
    const closedEvent = seedEvent({ hoursFromNow: -2, durationHours: 1 });

    const guestJoin = await request.post(
        `${API_URL}/api/events/${event.id}/join`
    );

    expect(guestJoin.status()).toBe(401);

    const userA = await registerAndLogin(request);
    const profileA = await request.get(`${API_URL}/api/auth/me`);

    expect(profileA.ok()).toBeTruthy();

    const joinA = await request.post(`${API_URL}/api/events/${event.id}/join`);

    expect(joinA.status()).toBe(200);
    expect(countParticipants(event.id)).toBe(1);

    const duplicateJoin = await request.post(
        `${API_URL}/api/events/${event.id}/join`
    );

    expect(duplicateJoin.status()).toBe(409);
    expect((await duplicateJoin.json()).message).toContain('уже записаны');

    const userB = await registerAndLogin(request);
    const profileB = await (await request.get(`${API_URL}/api/auth/me`)).json();

    expect(profileB.email).toBe(userB.email);

    const fullJoin = await request.post(
        `${API_URL}/api/events/${event.id}/join`
    );

    expect(fullJoin.status()).toBe(409);
    expect((await fullJoin.json()).message).toContain('нет свободных мест');

    const cancelNotJoined = await request.delete(
        `${API_URL}/api/events/${event.id}/join`
    );

    expect(cancelNotJoined.status()).toBe(409);
    expect((await cancelNotJoined.json()).message).toContain('не записаны');

    await loginAs(request, userA);

    const cancelA = await request.delete(
        `${API_URL}/api/events/${event.id}/join`
    );

    expect(cancelA.status()).toBe(204);
    expect(countParticipants(event.id)).toBe(0);

    await loginAs(request, userB);

    const joinB = await request.post(`${API_URL}/api/events/${event.id}/join`);

    expect(joinB.status()).toBe(200);
    expect(countParticipants(event.id)).toBe(1);

    const closedJoin = await request.post(
        `${API_URL}/api/events/${closedEvent.id}/join`
    );

    expect(closedJoin.status()).toBe(409);
    expect((await closedJoin.json()).message).toContain('закрыта');

    const notFound = await request.post(
        `${API_URL}/api/events/999999999/join`
    );

    expect(notFound.status()).toBe(404);
});

test('критический путь: гость — каталог и поиск доступны, запись требует входа, ЛК перенаправляет на авторизацию', async ({
    page,
    context,
}) => {
    const event = seedEvent({ maxParticipants: 5 });

    await page.goto('/events.html', { waitUntil: 'domcontentloaded' });

    const searchInput = page.locator('#searchInput');

    await expect(searchInput).toBeVisible();

    await searchInput.fill(event.title);

    const card = page
        .locator('.event-card2', { hasText: event.title })
        .first();

    await expect(card).toBeVisible();

    await searchInput.fill(`no-such-event-${Date.now()}`);

    await expect(page.locator('.event-card2')).toHaveCount(0);

    await searchInput.fill(event.title);
    await expect(card).toBeVisible();

    await card.locator('.card-btn').click();

    await expect(page.locator('.event-modal')).toBeVisible();

    const joinButton = page.locator('#joinEventBtn');

    await expect(joinButton).toBeEnabled();
    await expect(joinButton).toContainText(/Записаться/);

    await joinButton.click();

    const notice = page.locator('.notice-card');

    await expect(notice).toBeVisible();
    await expect(notice.locator('.notice-text')).toContainText(/авторизоваться/);

    expect(countParticipants(event.id)).toBe(0);

    // Внешний TPU OAuth в локальном стенде недоступен — проверяем только
    // факт перенаправления гостя из ЛК на страницу авторизации.
    await context.route('https://voltpu.ru/**', route =>
        route.fulfill({
            status: 200,
            contentType: 'text/html; charset=utf-8',
            body: '<html><body>TPU OAuth login</body></html>',
        })
    );

    await page.goto('/lk.html', { waitUntil: 'domcontentloaded' });

    await expect(page).toHaveURL('https://voltpu.ru/api/auth/tpu', {
        timeout: 15000,
    });
});

