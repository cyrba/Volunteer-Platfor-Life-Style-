import { useAuthState } from '../../utils/useAuthState.js';
import {
    LOGIN_URL,
    rememberLoginReturn,
} from '../../utils/navigation.js';

export function HomeEventsLink({ authPromise }) {
    const auth = useAuthState(authPromise);
    const eventsHref = auth.isOrganizer ? 'admin.html' : 'events.html';

    return (
        <a href={eventsHref} className="arrow-link">
            <img
                className="arrow"
                src="images/arrow.svg"
                alt={
                    auth.isOrganizer
                        ? 'Панель админа'
                        : 'Мероприятия'
                }
            />
        </a>
    );
}

export function HomeAdvantagesButton({ authPromise }) {
    const auth = useAuthState(authPromise);
    const isAuthenticated = Boolean(auth.profile);
    const accountHref = isAuthenticated ? 'lk.html' : LOGIN_URL;

    return (
        <a
            href={accountHref}
            className="advantages-button"
            onClick={() => {
                if (!isAuthenticated) rememberLoginReturn('lk.html');
            }}
        >
            {isAuthenticated
                ? 'Перейти в профиль'
                : 'Войти через ТПУ'}
        </a>
    );
}
