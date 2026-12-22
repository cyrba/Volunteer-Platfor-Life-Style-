
import { AUTH_API } from './apiConfig.js';

function createApiError(message, status) {
    const error = new Error(message);
    error.status = status;
    return error;
}

export async function getCurrentProfile() {
    const response = await fetch(`${AUTH_API}/me`, {
        method: 'GET',
        credentials: 'include',
    });

    if (response.status === 401) {
        return null;
    }

    if (!response.ok) {
        throw createApiError(
            `Ошибка проверки авторизации: ${response.status}`,
            response.status
        );
    }

    return await response.json();
}

export async function getAdminAccess() {
    const response = await fetch(`${AUTH_API}/admin-access`, {
        method: 'GET',
        credentials: 'include',
    });

    if (response.status === 200 || response.status === 204) {
        return true;
    }

    if (response.status === 401 || response.status === 403) {
        return false;
    }

    throw createApiError(
        `Ошибка проверки прав организатора: ${response.status}`,
        response.status
    );
}

export async function getAuthState() {
    try {
        const profile = await getCurrentProfile();
        const isOrganizer = profile ? await getAdminAccess() : false;

        return {
            profile,
            isOrganizer,
            status: profile ? 'authenticated' : 'unauthenticated',
        };
    } catch (error) {
        console.error('Ошибка проверки авторизации:', error);

        return {
            profile: null,
            isOrganizer: false,
            status: 'error',
        };
    }
}

export async function logout() {
    const response = await fetch(`${AUTH_API}/logout`, {
        method: 'POST',
        credentials: 'include',
    });

    if (!response.ok) {
        throw createApiError(
            `Ошибка выхода: ${response.status}`,
            response.status
        );
    }
}

export async function updateProfile(formData) {
    const response = await fetch(`${AUTH_API}/me`, {
        method: 'PATCH',
        credentials: 'include',
        body: formData,
    });

    if (response.status === 401) {
        throw createApiError(
            'Сессия истекла. Войдите в аккаунт заново.',
            401
        );
    }

    if (response.status === 403) {
        throw createApiError('Недостаточно прав для изменения профиля', 403);
    }

    if (!response.ok) {
        const error = await response.json().catch(() => null);
        throw createApiError(
            error?.message || 'Не удалось сохранить профиль',
            response.status
        );
    }

    return await response.json();
}
