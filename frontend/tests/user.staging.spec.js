import { test, expect } from '@playwright/test';

import {
    SITE_ORIGIN,
    apiFetch,
    closeNotice,
    expectNotice,
    getCurrentProfile,
    getStagingEvents,
    gotoReady,
    loginAsUser,
    waitForAuthenticatedHeader,
    answerConfirm,
} from './helpers/stagingAuth.js';
import {
    pickEventForCriticalPath,
    pickUniqueEvent,
} from './helpers/stagingEvents.js';

test.describe('Критические пути волонтёра на staging', () => {
    test('вход через ТПУ → каталог → запись → личный кабинет → отмена', async ({
        page,
        context,
    }) => {
        await test.step('вход через OAuth ТПУ', async () => {
            await loginAsUser(page);

            await gotoReady(page, '/lk/');

            await expect(page.locator('.profile-name')).toBeVisible();
        });

        const profile = await getCurrentProfile(context);

        expect(profile.id).toBeTruthy();
        expect(profile.myEvents).toBeDefined();

        const events = await getStagingEvents(context);
        const event = pickEventForCriticalPath(events, profile);

        expect(
            event,
            'На staging нет доступного активного мероприятия со свободными местами, на которое тестовый пользователь ещё не записан'
        ).toBeTruthy();

        let joining = false;

        try {
            await test.step('личный кабинет открывается под тестовым пользователем', async () => {
                await gotoReady(page, '/lk/');

                await expect(page.locator('.profile-card')).toBeVisible();
                await expect(page.locator('.profile-name')).toBeVisible();

                if (profile.email) {
                    await expect(page.locator('.profile-info')).toContainText(
                        profile.email
                    );
                }
            });

            await test.step('каталог: поиск мероприятия, карточка и запись', async () => {
                await gotoReady(page, '/events/');

                const searchInput = page.locator('#searchInput');

                await expect(searchInput).toBeVisible();
                await waitForAuthenticatedHeader(page);
                await searchInput.fill(event.title);

                const card = page
                    .locator('.event-card2', { hasText: event.title })
                    .first();

                await expect(card).toBeVisible();
                await card.locator('.card-btn').click();

                await expect(page.locator('.event-modal')).toBeVisible();
                await expect(page.locator('#viewTitle')).toHaveValue(event.title);

                const joinButton = page.locator('#joinEventBtn');

                await expect(joinButton).toBeEnabled();
                await expect(joinButton).toContainText(/Записаться/);
                await joinButton.click();
                joining = true;

                await expect(joinButton).toContainText(/Отменить запись/, {
                    timeout: 15000,
                });

                const successNotice = await expectNotice(
                    page,
                    'Вы успешно записались на мероприятие:'
                );

                await expect(successNotice.locator('.notice-text')).toContainText(
                    event.title
                );
                await closeNotice(page);

                await page.locator('.modal-close').click();
                await expect(page.locator('.event-modal')).toHaveCount(0);
            });

            await test.step('личный кабинет: мероприятие появилось в «Моих мероприятиях»', async () => {
                await gotoReady(page, '/lk/');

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
                await expect(page.locator('#viewTitle')).toHaveValue(event.title);
            });

            await test.step('личный кабинет: отмена записи', async () => {
                const cancelButton = page.locator('#joinEventBtn');

                await cancelButton.click();
                joining = false;

                await expect(cancelButton).toContainText(/Записаться/, {
                    timeout: 15000,
                });

                const successNotice = await expectNotice(
                    page,
                    'Вы отменили запись на мероприятие:'
                );

                await expect(
                    successNotice.locator('.notice-text')
                ).toContainText(event.title);
                await closeNotice(page);

                await page.locator('.modal-close').click();
                await expect(page.locator('.event-modal')).toHaveCount(0);
                await expect(
                    page.locator('.my-event-item', { hasText: event.title })
                ).toHaveCount(0);
            });

            await test.step('API подтверждает, что запись отменена', async () => {
                const updatedProfile = await getCurrentProfile(context);

                expect(
                    (updatedProfile.myEvents || []).some(
                        item => Number(item.id) === Number(event.id)
                    )
                ).toBe(false);
            });
        } finally {
            // Если тест упал после записи, возвращаем стенду исходное состояние.
            if (joining) {
                await apiFetch(context, `/api/events/${event.id}/join`, {
                    method: 'DELETE',
                }).catch(() => {});
            }
        }
    });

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

    test('личный кабинет: профиль, баллы, валидация редактирования и выход', async ({
        page,
        context,
    }) => {
        await loginAsUser(page);

        const profile = await getCurrentProfile(context);

        await gotoReady(page, '/lk/');

        await expect(page.locator('.lk-banner-title')).toHaveText(
            'Личный кабинет'
        );
        await waitForAuthenticatedHeader(page);
        await expect(page.locator('.profile-card')).toBeVisible();
        await expect(page.locator('.profile-name')).toContainText(profile.name);
        await expect(page.locator('.profile-name')).toContainText(profile.surname);
        await expect(page.locator('.profile-info')).toContainText(profile.email);

        if (profile.school) {
            await expect(page.locator('.profile-study')).toContainText(
                profile.school
            );
        }

        if (profile.groupUser) {
            await expect(page.locator('.profile-study')).toContainText(
                profile.groupUser
            );
        }

        await expect(page.locator('.volunteer-points')).toContainText(
            'Сумма баллов'
        );
        await expect(
            page.locator('.volunteer-points .my-events-points')
        ).toContainText(String(Number(profile.totalPoints) || 0));

        await test.step('мои мероприятия отображаются в личном кабинете', async () => {
            const myEvents = profile.myEvents || [];

            if (myEvents.length > 0) {
                await expect(page.locator('.my-event-item')).toHaveCount(
                    myEvents.length
                );
                await expect(page.locator('.my-event-item').first()).toBeVisible();
                await expect(page.locator('.my-event-status').first()).toContainText(
                    /Активно|Идёт|Завершено/
                );
            } else {
                await expect(page.locator('.my-events-empty')).toBeVisible();
            }
        });

        await test.step('редактирование профиля: валидация без сохранения', async () => {
            await page.locator('.profile-edit').click();

            const modal = page.locator('.profile-modal');

            await expect(modal).toBeVisible();
            await expect(page.locator('#pfName')).toHaveValue(profile.name || '');
            await expect(page.locator('#pfSurname')).toHaveValue(
                profile.surname || ''
            );
            await expect(page.locator('#pfEmail')).toHaveValue(profile.email || '');
            await expect(page.locator('#pfEmail')).toBeDisabled();
            await expect(page.locator('#pfRegDate')).toBeDisabled();

            await page.locator('#pfPhone').fill('123');
            await page.locator('.profile-save-btn').click();

            await expectNotice(page, 'Введите российский номер телефона');
            await closeNotice(page);

            await expect(modal).toBeVisible();
            await page.locator('.profile-modal-close').click();
            await expect(modal).toHaveCount(0);
        });

        await test.step('выход из аккаунта', async () => {
            await page.locator('.lk-banner-exit').click();
            await answerConfirm(page, 'Подтвердить');

            await page.waitForURL(
                url =>
                    url.origin === SITE_ORIGIN &&
                    (url.pathname === '/' || url.pathname === '/index.html'),
                { timeout: 15000, waitUntil: 'commit' }
            );

            await expect(page.locator('.btn-profile')).toContainText(/Войти/);

            const meResponse = await apiFetch(context, '/api/auth/me');

            expect(meResponse.status()).toBe(401);
        });
    });

    test('волонтёр не получает доступ к админ-панели', async ({
        page,
        context,
    }) => {
        await loginAsUser(page);

        const adminAccess = await apiFetch(context, '/api/auth/admin-access');

        expect(adminAccess.status()).toBe(403);

        await gotoReady(page, '/admin/');

        await page.waitForURL(
            url =>
                url.origin === SITE_ORIGIN &&
                (url.pathname === '/' || url.pathname === '/index.html'),
            { timeout: 15000, waitUntil: 'commit' }
        );

        await expect(page.locator('.create-event-btn')).toHaveCount(0);
        await expect(page.locator('.event-card2')).toHaveCount(0);
        await expect(page.locator('.btn-profile')).toContainText('Профиль');

        const meResponse = await apiFetch(context, '/api/auth/me');

        expect(meResponse.status()).toBe(200);
    });
});
