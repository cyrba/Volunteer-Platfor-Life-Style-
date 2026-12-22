const configuredOrigin = import.meta.env?.VITE_API_ORIGIN;

export const API_ORIGIN = (
    configuredOrigin || 'https://voltpu.ru'
).replace(/\/$/, '');

export const AUTH_API = `${API_ORIGIN}/api/auth`;
export const EVENTS_API = `${API_ORIGIN}/api/events`;
