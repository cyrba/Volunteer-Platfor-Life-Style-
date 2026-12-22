import { API_ORIGIN } from '../api/apiConfig.js';

export const HOME_URL = '/';
export const PROFILE_URL = '/lk/';
export const EVENTS_URL = '/events/';
export const ADMIN_URL = '/admin/';
export const LOGIN_URL = `${API_ORIGIN}/api/auth/tpu`;
export const LOGIN_RETURN_KEY = 'returnAfterLogin';
export const ACTIVE_SESSION_KEY = 'activeSession';

const ALLOWED_LOGIN_RETURN_PATHS = new Set([
    HOME_URL,
    PROFILE_URL,
    EVENTS_URL,
    ADMIN_URL,
]);
const LEGACY_LOGIN_RETURN_PATHS = {
    '/index.html': HOME_URL,
    '/lk.html': PROFILE_URL,
    '/events.html': EVENTS_URL,
    '/admin.html': ADMIN_URL,
};
let redirecting = false;

function getCurrentPageTarget() {
    return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

function normalizeLoginReturnTarget(target) {
    if (typeof target !== 'string' || !target) return null;

    try {
        const url = new URL(target, window.location.origin);

        if (url.origin !== window.location.origin) return null;

        let pathname =
            LEGACY_LOGIN_RETURN_PATHS[url.pathname] ?? url.pathname;

        if (!pathname.endsWith('/')) {
            pathname = `${pathname}/`;
        }

        if (!ALLOWED_LOGIN_RETURN_PATHS.has(pathname)) return null;

        return `${pathname}${url.search}${url.hash}`;
    } catch {
        return null;
    }
}

function withSessionStorage(action) {
    try {
        return action(window.sessionStorage);
    } catch {
        // sessionStorage может быть недоступен в приватном режиме.
        return null;
    }
}

function navigate(url) {
    let target = url;

    try {
        target = new URL(url, window.location.href).href;
    } catch {
        // Оставляем исходный относительный адрес.
    }

    if (redirecting || target === window.location.href) {
        return;
    }

    redirecting = true;
    window.location.replace(target);
}

export function rememberLoginReturn(target = getCurrentPageTarget()) {
    const normalizedTarget = normalizeLoginReturnTarget(target);

    if (!normalizedTarget) return;

    withSessionStorage(storage => {
        storage.setItem(LOGIN_RETURN_KEY, normalizedTarget);
    });
}

export function getLoginReturnTarget() {
    const target = withSessionStorage(storage =>
        storage.getItem(LOGIN_RETURN_KEY)
    );
    const normalizedTarget = normalizeLoginReturnTarget(target);

    if (normalizedTarget) {
        return normalizedTarget;
    }

    if (target) {
        clearLoginReturnTarget();
    }

    return null;
}

export function clearLoginReturnTarget() {
    withSessionStorage(storage => {
        storage.removeItem(LOGIN_RETURN_KEY);
    });
}

export function consumeLoginReturnTarget() {
    const target = getLoginReturnTarget();

    if (target) {
        clearLoginReturnTarget();
    }

    return target;
}

export function redirectAfterLoginIfNeeded() {
    const target = consumeLoginReturnTarget();

    if (!target) return false;

    let targetUrl = target;

    try {
        targetUrl = new URL(target, window.location.origin).href;
    } catch {
        return false;
    }

    if (targetUrl === window.location.href) {
        return false;
    }

    navigate(target);
    return true;
}

export function markActiveSession() {
    withSessionStorage(storage => {
        storage.setItem(ACTIVE_SESSION_KEY, '1');
    });
}

export function hasActiveSession() {
    return withSessionStorage(
        storage => storage.getItem(ACTIVE_SESSION_KEY) === '1'
    ) === true;
}

export function clearSessionState() {
    withSessionStorage(storage => {
        storage.removeItem(ACTIVE_SESSION_KEY);
        storage.removeItem(LOGIN_RETURN_KEY);
    });
}

export function redirectToHome() {
    clearSessionState();
    navigate(HOME_URL);
}

export function redirectToLogin({ returnTo } = {}) {
    rememberLoginReturn(returnTo ?? getCurrentPageTarget());
    navigate(LOGIN_URL);
}
