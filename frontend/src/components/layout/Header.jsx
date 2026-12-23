import { useEffect, useRef } from 'react';

import { initHeaderScroll } from '../../utils/pageScroll.js';
import { useAuthState } from '../../utils/useAuthState.js';
import {
    HOME_URL,
    LOGIN_URL,
    PROFILE_URL,
    rememberLoginReturn,
} from '../../utils/navigation.js';

const HOME_LINKS = [
    { href: '/', label: 'Главная' },
    { href: '/#event', label: 'Мероприятия' },
    { href: '/#about-us', label: 'О нас' },
    { href: '/#advantages', label: 'Преимущества' },
];

const INNER_PAGE_LINKS = [
    { href: '/', label: 'Главная' },
    { href: '/#event', label: 'Мероприятия' },
    { href: '/#about-us', label: 'О нас' },
    { href: '/#advantages', label: 'Преимущества' },
];

const NAV_LINKS = {
    home: HOME_LINKS,
    events: [
        { href: '/', label: 'Главная' },
        { href: '/events/#event-title', label: 'Мероприятия' },
        { href: '/#about-us', label: 'О нас' },
        { href: '/#advantages', label: 'Преимущества' },
    ],
    admin: INNER_PAGE_LINKS,
    lk: INNER_PAGE_LINKS,
};

function Header({ page = 'home', authPromise }) {
    const headerRef = useRef(null);
    const auth = useAuthState(authPromise);

    useEffect(() => {
        return initHeaderScroll(headerRef.current);
    }, []);

    const isProfilePage = page === 'lk';
    const isAuthenticated = Boolean(auth.profile);

    const applicationsHref = isProfilePage
        ? `${PROFILE_URL}#my-applications`
        : isAuthenticated
            ? `${PROFILE_URL}#my-applications`
            : LOGIN_URL;

    const profileHref = isProfilePage
        ? PROFILE_URL
        : isAuthenticated
            ? PROFILE_URL
            : LOGIN_URL;

    const profileLabel = isProfilePage || isAuthenticated
        ? 'Профиль'
        : 'Войти через ТПУ';

    const navLinks = NAV_LINKS[page] ?? HOME_LINKS;

    function handleLoginLinkClick(event) {
        if (event.currentTarget.getAttribute('href') === LOGIN_URL) {
            rememberLoginReturn();
        }
    }

    function handleHomeLinkClick(event) {
        if (page !== 'home') return;

        event.preventDefault();

        if (window.location.hash) {
            history.replaceState(
                history.state,
                '',
                window.location.pathname + window.location.search
            );
        }

        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    return (
        <header ref={headerRef}>
            <div className="header-vector"></div>
            <div className="header-inner">
                <div className="VK-header">
                    <a href="https://vk.ru/votpu">
                        <img src="images/WK.svg" alt="Иконка вк" />
                    </a>
                </div>
                <div className="logo-group">
                    <a href="https://tpu.ru/">
                        <img
                            src="images/TPU.png"
                            alt="Логотип ТПУ"
                            className="header-logo"
                        />
                    </a>
                    <div className="logo-mini-group">
                        <h1>
                            <a href="/" className="mobile-home-link">
                                ВОЛОНТЕРЫ
                            </a>
                        </h1>
                        <p>ТОМСКИЙ ПОЛИТЕХ</p>
                    </div>
                </div>
                <nav>
                    {navLinks.map(link => (
                        <a
                            key={`${page}-${link.href}`}
                            href={link.href}
                            onClick={
                                link.href === HOME_URL
                                    ? handleHomeLinkClick
                                    : undefined
                            }
                        >
                            {link.label}
                        </a>
                    ))}
                </nav>
                <div className="header-buttons">
                    <a
                        href={applicationsHref}
                        className="btn-applications"
                        onClick={handleLoginLinkClick}
                    >
                        Мои заявки
                    </a>
                    <a
                        href={profileHref}
                        className="btn-profile"
                        onClick={handleLoginLinkClick}
                    >
                        {profileLabel}
                    </a>
                </div>
            </div>
        </header>
    );
}

export default Header;
