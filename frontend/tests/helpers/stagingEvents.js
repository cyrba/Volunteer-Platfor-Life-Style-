import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { expect } from '@playwright/test';

import { apiFetch, getStagingEvents } from './stagingAuth.js';
import { getStagingBaseUrl } from './stagingEnv.js';

const HELPER_DIR = path.dirname(fileURLToPath(import.meta.url));
const PHOTO_FIXTURE_PATH = path.resolve(
    HELPER_DIR,
    '..',
    '..',
    'images',
    'about.jpg'
);

function pad(value) {
    return String(value).padStart(2, '0');
}

export function buildFutureDate(daysFromNow = 14) {
    const date = new Date();

    date.setDate(date.getDate() + daysFromNow);

    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
        date.getDate()
    )}`;
}

export function buildEventPayload({
    prefix = 'E2E staging',
    daysFromNow = 14,
    ...overrides
} = {}) {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    return {
        title: `${prefix} ${suffix}`,
        description: `Автотест staging ${suffix}`,
        date: buildFutureDate(daysFromNow),
        time: '12:30',
        durationHours: '2',
        maxParticipants: '12',
        location: 'Томск, Главный корпус ТПУ, ауд. 101',
        ...overrides,
    };
}

export function toDateTime(payload) {
    return `${payload.date}T${payload.time}`;
}

export async function createEventViaApi(context, payload) {
    const photo = fs.readFileSync(PHOTO_FIXTURE_PATH);

    const response = await apiFetch(context, '/api/events', {
        method: 'POST',
        multipart: {
            title: payload.title,
            description: payload.description,
            dateTime: toDateTime(payload),
            durationHours: String(payload.durationHours),
            maxParticipants: String(payload.maxParticipants),
            location: payload.location,
            photo: {
                name: 'staging-event.jpg',
                mimeType: 'image/jpeg',
                buffer: photo,
            },
        },
    });

    if (!response.ok()) {
        throw new Error(
            `Не удалось создать мероприятие через API staging: ${response.status()}`
        );
    }

    const created = await response.json();

    expect(created.id, 'API staging не вернул id созданного мероприятия').toBeTruthy();

    return created;
}

export async function findEventByTitle(context, title) {
    const events = await getStagingEvents(context);

    return (
        events
            .filter(event => String(event.title || '') === String(title || ''))
            .sort((a, b) => Number(b.id) - Number(a.id))[0] || null
    );
}

export async function deleteEventQuietly(context, eventId) {
    if (!eventId) return false;

    try {
        const response = await apiFetch(context, `/api/events/${eventId}`, {
            method: 'DELETE',
        });

        return response.ok();
    } catch {
        return false;
    }
}

export async function deleteEventsByTitleQuietly(context, title) {
    try {
        const events = await getStagingEvents(context);
        const matches = events.filter(
            event => String(event.title || '') === String(title || '')
        );

        for (const event of matches) {
            await deleteEventQuietly(context, event.id);
        }
    } catch {
        // Cleanup не должен маскировать исходную ошибку теста.
    }
}

export function getEventPhotoUrl(photoPath) {
    if (!photoPath) return '';

    return new URL(
        String(photoPath).replace(/^\//, ''),
        `${getStagingBaseUrl()}/`
    ).href;
}

export function getRemainingPlaces(event) {
    if (event.remainingPlaces !== undefined && event.remainingPlaces !== null) {
        return Number(event.remainingPlaces);
    }

    if (event.maxParticipants === null || event.maxParticipants === undefined) {
        return Infinity;
    }

    return Number(event.maxParticipants) - Number(event.currentParticipants || 0);
}

export function pickEventForCriticalPath(events, profile) {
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

export function pickUniqueEvent(events, predicate = () => true) {
    const list = Array.isArray(events) ? events : [];
    const titleCounts = new Map();

    for (const event of list) {
        const title = String(event.title || '');
        titleCounts.set(title, (titleCounts.get(title) || 0) + 1);
    }

    const matching = list.filter(predicate);
    const unique = matching.filter(
        event => titleCounts.get(String(event.title || '')) === 1
    );

    return [...(unique.length > 0 ? unique : matching)].sort(
        (a, b) => Date.parse(b.dateTime) - Date.parse(a.dateTime)
    )[0] || null;
}
