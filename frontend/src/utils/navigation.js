import { API_ORIGIN } from '../api/apiConfig.js';

export const HOME_URL = 'index.html';
export const LOGIN_URL = `${API_ORIGIN}/api/auth/tpu`;
export const LOGIN_RETURN_KEY = 'returnAfterLogin';
export const ACTIVE_SESSION_KEY = 'activeSession';

const ALLOWED_LOGIN_RETURN_TARGETS = new Set(['lk.html']);
let redirecting = false;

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

export function rememberLoginReturn(target = 'lk.html') {
    if (!ALLOWED_LOGIN_RETURN_TARGETS.has(target)) return;

    withSessionStorage(storage => {
        storage.setItem(LOGIN_RETURN_KEY, target);
    });
}

export function getLoginReturnTarget() {
    const target = withSessionStorage(storage =>
        storage.getItem(LOGIN_RETURN_KEY)
    );

    if (ALLOWED_LOGIN_RETURN_TARGETS.has(target)) {
        return target;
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

export function redirectToLogin({ returnTo = 'lk.html' } = {}) {
    rememberLoginReturn(returnTo);
    navigate(LOGIN_URL);
}
