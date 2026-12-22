import { useAuthState } from '../../utils/useAuthState.js';
import {
    LOGIN_URL,
    PROFILE_URL,
    rememberLoginReturn,
} from '../../utils/navigation.js';

export function HomeEventsLink({ authPromise }) {
    const auth = useAuthState(authPromise);
    const eventsHref = auth.isOrganizer ? '/admin/' : '/events/';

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
    const accountHref = isAuthenticated ? PROFILE_URL : LOGIN_URL;

    return (
        <a
            href={accountHref}
            className="advantages-button"
            onClick={() => {
                if (!isAuthenticated) rememberLoginReturn(PROFILE_URL);
            }}
        >
            {isAuthenticated
                ? 'Перейти в профиль'
                : 'Войти через ТПУ'}
        </a>
    );
}
