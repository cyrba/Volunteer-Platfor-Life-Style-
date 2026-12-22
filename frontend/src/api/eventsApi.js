import { EVENTS_API } from './apiConfig.js';

function createApiError(message, status) {
    const error = new Error(message);
    error.status = status;
    return error;
}

async function changeParticipation(eventId, method) {
    const response = await fetch(`${EVENTS_API}/${eventId}/join`, {
        method,
        credentials: 'include',
        headers: {
            Accept: 'application/json',
        },
    });

    if (response.status === 401) {
        throw createApiError(
            'Сессия истекла. Войдите в аккаунт заново.',
            401
        );
    }

    if (response.status === 403) {
        throw createApiError(
            'Недостаточно прав для изменения записи на мероприятие.',
            403
        );
    }

    if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw createApiError(
            text || 'Не удалось изменить запись на мероприятие',
            response.status
        );
    }

    if (method === 'DELETE') {
        return null;
    }

    return await response.json();
}

export function joinEvent(eventId) {
    return changeParticipation(eventId, 'POST');
}

export function leaveEvent(eventId) {
    return changeParticipation(eventId, 'DELETE');
}


export async function fetchEvents() {
    const response = await fetch(EVENTS_API, {
        method: 'GET',
        credentials: 'include',
    });

    if (!response.ok) {
        throw createApiError('Не удалось загрузить мероприятия', response.status);
    }

    return await response.json();
}

export async function createEvent(formData) {
    const response = await fetch(EVENTS_API, {
        method: 'POST',
        credentials: 'include',
        body: formData,
    });

    if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        throw createApiError(
            errorText || 'Не удалось сохранить мероприятие',
            response.status
        );
    }

    return await response.json();
}

export async function updateEvent(eventId, formData) {
    const response = await fetch(`${EVENTS_API}/${eventId}`, {
        method: 'PATCH',
        credentials: 'include',
        body: formData,
    });

    if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        throw createApiError(
            errorText || 'Не удалось сохранить мероприятие',
            response.status
        );
    }

    return await response.json();
}

export async function deleteEvent(eventId) {
    const response = await fetch(`${EVENTS_API}/${eventId}`, {
        method: 'DELETE',
        credentials: 'include',
    });

    if (!response.ok) {
        throw createApiError('Не удалось удалить мероприятие', response.status);
    }
}

export async function fetchEventParticipants(eventId) {
    const response = await fetch(`${EVENTS_API}/${eventId}/participants`, {
        method: 'GET',
        credentials: 'include',
    });

    if (!response.ok) {
        throw createApiError('Не удалось загрузить участников', response.status);
    }

    return await response.json();
}

export async function removeEventParticipant(eventId, userId) {
    const response = await fetch(
        `${EVENTS_API}/${eventId}/participants/${userId}`,
        {
            method: 'DELETE',
            credentials: 'include',
        }
    );

    if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        console.error(
            'Ответ сервера при удалении:',
            response.status,
            errorText
        );
        throw createApiError('Не удалось удалить участника', response.status);
    }
}
