import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { test, expect } from '@playwright/test';

import {
    SITE_URL,
    answerConfirm,
    apiFetch,
    closeNotice,
    expectNotice,
    getCurrentProfile,
    getStagingEvents,
    gotoReady,
    loginAsOrganizer,
    loginAsUser,
    waitForAuthenticatedHeader,
} from './helpers/stagingAuth.js';
import {
    buildEventPayload,
    createEventViaApi,
    deleteEventQuietly,
    deleteEventsByTitleQuietly,
    findEventByTitle,
    getEventPhotoUrl,
    pickUniqueEvent,
} from './helpers/stagingEvents.js';

const PHOTO_FIXTURE_PATH = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '..',
    'images',
    'about.jpg'
);

test.describe('Критические пути организатора на staging', () => {
    test('вход через ТПУ и доступ к админ-панели', async ({ page, context }) => {
        await loginAsOrganizer(page);

        const profile = await getCurrentProfile(context);

        expect(profile.id).toBeTruthy();

        const adminAccess = await apiFetch(context, '/api/auth/admin-access');

        expect([200, 204]).toContain(adminAccess.status());

        await gotoReady(page, '/admin/');

        await waitForAuthenticatedHeader(page);
        await expect(page.locator('.all-events')).toBeVisible();
        await expect(page.locator('.events-title')).toHaveText(
            'Мероприятия для волонтеров'
        );
        await expect(page.locator('.create-event-btn')).toBeVisible();
        await expect(page.locator('#searchInput')).toBeVisible();
        await expect(page.locator('.event-card2').first()).toBeVisible();

        const events = await getStagingEvents(context);
        const uniqueEvent = pickUniqueEvent(events);

        if (uniqueEvent) {
            await page.locator('#searchInput').fill(uniqueEvent.title);
            await expect(
                page.locator(
                    `.event-card2[data-event-id="${uniqueEvent.id}"]`
                )
            ).toBeVisible();
        }

        expect(new URL(page.url()).pathname).toBe('/admin/');
    });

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

    test('редактирование и удаление мероприятия через админ-панель', async ({
        page,
        context,
    }) => {
        await loginAsOrganizer(page);

        const payload = buildEventPayload({
            prefix: 'E2E staging edit',
        });
        const updated = {
            title: `${payload.title} обновлено`,
            description: `${payload.description} (изменено)`,
            location: 'Томск, НТБ ТПУ, ауд. 208А',
            maxParticipants: '25',
            durationHours: '1.5',
            time: '14:15',
        };

        let fixtureId = null;
        let fixturePhotoPath = '';
        let deleted = false;

        try {
            const created = await createEventViaApi(context, payload);

            fixtureId = created.id;
            fixturePhotoPath = created.photoPath;

            await gotoReady(page, '/admin/');

            await waitForAuthenticatedHeader(page);
            const searchInput = page.locator('#searchInput');

            await searchInput.fill(payload.title);

            const adminCard = page.locator(
                `.event-card2[data-event-id="${fixtureId}"]`
            );

            await expect(adminCard).toBeVisible();
            await adminCard.locator('.card-edit-btn').click();

            const modal = page.locator('.event-modal');

            await expect(modal).toBeVisible();
            await expect(page.locator('#modalTitle')).toHaveText(
                'Редактировать мероприятие'
            );
            await expect(page.locator('#title')).toHaveValue(payload.title);
            await expect(page.locator('#description')).toHaveValue(
                payload.description
            );
            await expect(page.locator('#location')).toHaveValue(
                payload.location
            );
            await expect(page.locator('#date')).toHaveValue(payload.date);
            await expect(page.locator('#time')).toHaveValue(payload.time);
            await expect(page.locator('#maxParticipants')).toHaveValue(
                payload.maxParticipants
            );
            await expect(page.locator('#deleteEventBtn')).toBeVisible();
            await expect(page.locator('#modalSubmit')).toContainText(
                'Сохранить изменения'
            );

            await test.step('редактирование полей мероприятия', async () => {
                await page.locator('#title').fill(updated.title);
                await page.locator('#description').fill(updated.description);
                await page.locator('#location').fill(updated.location);
                await page
                    .locator('#maxParticipants')
                    .fill(updated.maxParticipants);
                await page.locator('#durationHours').fill(updated.durationHours);
                await page.locator('#time').fill(updated.time);

                await page.locator('#modalSubmit').click();

                await expectNotice(page, 'Изменения успешно сохранены!', {
                    timeout: 30000,
                });
                await expect(modal).toHaveCount(0);
                await closeNotice(page);
            });

            const eventsAfterEdit = await getStagingEvents(context);
            const savedEvent = eventsAfterEdit.find(
                event => Number(event.id) === Number(fixtureId)
            );

            expect(savedEvent, 'Отредактированное мероприятие не найдено').toBeTruthy();
            expect(savedEvent.title).toBe(updated.title);
            expect(savedEvent.description).toBe(updated.description);
            expect(savedEvent.location).toBe(updated.location);
            expect(Number(savedEvent.maxParticipants)).toBe(
                Number(updated.maxParticipants)
            );
            expect(Number(savedEvent.durationHours)).toBe(
                Number(updated.durationHours)
            );
            expect(String(savedEvent.dateTime || '')).toContain(
                `${payload.date}T${updated.time}`
            );
            expect(savedEvent.photoPath).toBe(fixturePhotoPath);

            await test.step('обновлённое мероприятие видно в админке и каталоге', async () => {
                await searchInput.fill(updated.title);

                const updatedAdminCard = page.locator(
                    `.event-card2[data-event-id="${fixtureId}"]`
                );

                await expect(updatedAdminCard).toBeVisible();
                await expect(updatedAdminCard).toContainText(updated.title);

                await gotoReady(page, '/events/');
                await waitForAuthenticatedHeader(page);
                await page.locator('#searchInput').fill(updated.title);

                const publicCard = page
                    .locator('.event-card2', { hasText: updated.title })
                    .first();

                await expect(publicCard).toBeVisible();
                await expect(publicCard).toContainText(updated.description);
                await expect(publicCard).toContainText(updated.location);

                await publicCard.locator('.card-btn').click();

                await expect(page.locator('.event-modal')).toBeVisible();
                await expect(page.locator('#viewTitle')).toHaveValue(
                    updated.title
                );
                await expect(page.locator('#viewDescription')).toHaveValue(
                    updated.description
                );
                await expect(page.locator('#viewLocation')).toHaveValue(
                    updated.location
                );

                await page.locator('.modal-close').click();
                await expect(page.locator('.event-modal')).toHaveCount(0);
            });

            await test.step('отмена подтверждения и удаление мероприятия', async () => {
                await gotoReady(page, '/admin/');
                await waitForAuthenticatedHeader(page);
                await searchInput.fill(updated.title);

                const cardToDelete = page.locator(
                    `.event-card2[data-event-id="${fixtureId}"]`
                );

                await expect(cardToDelete).toBeVisible();
                await cardToDelete.locator('.card-edit-btn').click();

                await expect(modal).toBeVisible();
                await expect(page.locator('#modalTitle')).toHaveText(
                    'Редактировать мероприятие'
                );

                const deleteButton = page.locator('#deleteEventBtn');

                await expect(deleteButton).toBeVisible();

                await deleteButton.click();
                await expectNotice(
                    page,
                    'Вы действительно хотите удалить это мероприятие?'
                );
                await answerConfirm(page, 'Отмена');

                await expect(modal).toBeVisible();

                const eventsAfterCancel = await getStagingEvents(context);

                expect(
                    eventsAfterCancel.some(
                        event => Number(event.id) === Number(fixtureId)
                    )
                ).toBeTruthy();

                await deleteButton.click();
                await expectNotice(
                    page,
                    'Вы действительно хотите удалить это мероприятие?'
                );
                await answerConfirm(page, 'Подтвердить');

                await expectNotice(page, 'Мероприятие успешно удалено!', {
                    timeout: 15000,
                });
                await expect(modal).toHaveCount(0);
                await closeNotice(page);

                deleted = true;

                await expect(cardToDelete).toHaveCount(0);

                const eventsAfterDelete = await getStagingEvents(context);

                expect(
                    eventsAfterDelete.some(
                        event => Number(event.id) === Number(fixtureId)
                    )
                ).toBeFalsy();
            });
        } finally {
            if (fixtureId && !deleted) {
                await deleteEventQuietly(context, fixtureId);
                await deleteEventsByTitleQuietly(context, updated.title);
            }
        }
    });

    test('список участников мероприятия: просмотр и снятие записи', async ({
        page,
        context,
        browser,
    }) => {
        await loginAsOrganizer(page);

        const payload = buildEventPayload({
            prefix: 'E2E staging participants',
        });
        const created = await createEventViaApi(context, payload);
        const eventId = created.id;

        let userContext = null;
        let participantJoined = false;

        try {
            userContext = await browser.newContext({ baseURL: SITE_URL });

            const userPage = await userContext.newPage();

            await loginAsUser(userPage);

            const userProfile = await getCurrentProfile(userContext);
            const joinResponse = await apiFetch(
                userContext,
                `/api/events/${eventId}/join`,
                { method: 'POST' }
            );

            expect(joinResponse.status(), await joinResponse.text()).toBe(200);
            participantJoined = true;

            const profileAfterJoin = await getCurrentProfile(userContext);

            expect(
                (profileAfterJoin.myEvents || []).some(
                    item => Number(item.id) === Number(eventId)
                )
            ).toBeTruthy();

            await gotoReady(page, '/admin/');
            await waitForAuthenticatedHeader(page);
            await page.locator('#searchInput').fill(payload.title);

            const adminCard = page.locator(
                `.event-card2[data-event-id="${eventId}"]`
            );

            await expect(adminCard).toBeVisible();
            await adminCard.locator('.card-edit-btn').click();

            const modal = page.locator('.event-modal');

            await expect(modal).toBeVisible();
            await page.locator('#listEventBtn').click();

            const participantsView = page.locator('.participants-view');

            await expect(participantsView).toBeVisible();
            await expect(page.locator('#participantsCount')).toContainText(
                `Записано участников: 1 из ${payload.maxParticipants}`
            );

            const row = page
                .locator('.participants-table tbody tr')
                .filter({ hasText: userProfile.email });

            await expect(row).toBeVisible();
            await expect(row).toContainText(userProfile.name);
            await expect(row).toContainText(userProfile.surname);

            await row.locator('.participant-delete-btn').click();
            await expectNotice(
                page,
                'Вы действительно хотите удалить участника из мероприятия?'
            );
            await answerConfirm(page, 'Подтвердить');

            await expect(page.locator('#participantsCount')).toContainText(
                `Записано участников: 0 из ${payload.maxParticipants}`
            );
            await expect(page.locator('#participantsEmpty')).toBeVisible();
            await expect(row).toHaveCount(0);

            participantJoined = false;

            const profileAfterRemove = await getCurrentProfile(userContext);

            expect(
                (profileAfterRemove.myEvents || []).some(
                    item => Number(item.id) === Number(eventId)
                )
            ).toBeFalsy();

            await page.locator('#participantsClose').click();
            await expect(modal).toHaveCount(0);
        } finally {
            if (participantJoined && userContext) {
                await apiFetch(userContext, `/api/events/${eventId}/join`, {
                    method: 'DELETE',
                }).catch(() => {});
            }

            await deleteEventQuietly(context, eventId);

            if (userContext) {
                await userContext.close();
            }
        }
    });
});
