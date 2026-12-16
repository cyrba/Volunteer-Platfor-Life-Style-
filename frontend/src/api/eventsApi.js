const EVENTS_API = 'https://voltpu.ru/api/events';

async function changeParticipation(eventId, method) {
    const response = await fetch(`${EVENTS_API}/${eventId}/join`, {
        method,
        credentials: 'include',
        headers: {
            Accept: 'application/json',
        },
    });

    if (response.status === 401 || response.status === 403) {
        throw new Error('Сессия истекла. Войдите в аккаунт заново.');
    }

    if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(text || 'Не удалось изменить запись на мероприятие');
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
        throw new Error('Не удалось загрузить мероприятия');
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
        throw new Error(errorText || 'Не удалось сохранить мероприятие');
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
        throw new Error(errorText || 'Не удалось сохранить мероприятие');
    }

    return await response.json();
}

export async function deleteEvent(eventId) {
    const response = await fetch(`${EVENTS_API}/${eventId}`, {
        method: 'DELETE',
        credentials: 'include',
    });

    if (!response.ok) {
        throw new Error('Не удалось удалить мероприятие');
    }
}

export async function fetchEventParticipants(eventId) {
    const response = await fetch(`${EVENTS_API}/${eventId}/participants`, {
        method: 'GET',
        credentials: 'include',
    });

    if (!response.ok) {
        throw new Error('Не удалось загрузить участников');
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
        throw new Error('Не удалось удалить участника');
    }
}
