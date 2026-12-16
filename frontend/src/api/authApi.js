
const AUTH_API = 'https://voltpu.ru/api/auth';

export async function getCurrentProfile() {
    const response = await fetch(`${AUTH_API}/me`, {
        method: 'GET',
        credentials: 'include',
    });

    if (response.status === 401) {
        return null;
    }

    if (!response.ok) {
        throw new Error(`Ошибка проверки авторизации: ${response.status}`);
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

    throw new Error(`Ошибка проверки прав организатора: ${response.status}`);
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
        throw new Error(`Ошибка выхода: ${response.status}`);
    }
}

export async function updateProfile(formData) {
    const response = await fetch(`${AUTH_API}/me`, {
        method: 'PATCH',
        credentials: 'include',
        body: formData,
    });

    if (response.status === 401 || response.status === 403) {
        throw new Error('Сессия истекла. Войдите в аккаунт заново.');
    }

    if (!response.ok) {
        const error = await response.json().catch(() => null);
        throw new Error(error?.message || 'Не удалось сохранить профиль');
    }

    return await response.json();
}
