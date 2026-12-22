import React from 'react';
import ReactDOM from 'react-dom/client';
import {
    initPreloader,
    registerPreloaderTask,
} from './utils/preloader.js';
import App from './App.jsx';
import {
    HomeAdvantagesButton,
    HomeEventsLink,
} from './pages/home/HomeAuthLinks.jsx';
import HomeEventCarousel from './pages/home/HomeEventCarousel.jsx';
import EventsCatalog from './pages/events/EventsCatalog.jsx';
import AdminEvents from './pages/admin/AdminEvents.jsx';
import Header from './components/layout/Header.jsx';
import Footer from './components/layout/Footer.jsx';
import { getAuthState } from './api/authApi.js';
import { redirectAfterLoginIfNeeded } from './utils/navigation.js';
import { initPageScroll } from './utils/pageScroll.js';
import { initHeroPlaques } from './utils/heroPlaques.js';
import { initResponsiveScale } from './utils/responsiveScale.js';

const headerRoot = document.getElementById('header-root');
const footerRoot = document.getElementById('footer-root');
const lkRoot = document.getElementById('lk-root');
const homepageEventsRoot = document.getElementById('mainEventList');
const homeEventsLinkRoot = document.getElementById('home-events-link-root');
const homeAdvantagesRoot = document.getElementById('home-advantages-root');
const eventsRoot = document.getElementById('events-root');
const adminRoot = document.getElementById('admin-root');

const page = lkRoot
    ? 'lk'
    : eventsRoot
        ? 'events'
        : adminRoot
            ? 'admin'
            : 'home';

// Кэшируем загруженные фотографии между страницами и визитами
if ('serviceWorker' in navigator) {
    navigator.serviceWorker
        .register('./sw.js')
        .catch(error => {
            console.warn('Не удалось зарегистрировать кэш фотографий:', error);
        });
}

// Запускаем заставку до монтирования React-компонентов
initPreloader({ page });

async function getAuthStateWithLoginRedirect() {
    const auth = await getAuthState();

    if (auth.profile) {
        redirectAfterLoginIfNeeded();
    }

    return auth;
}

const authPromise = page === 'lk'
    ? undefined
    : registerPreloaderTask(getAuthStateWithLoginRedirect());

initResponsiveScale();
initPageScroll();
initHeroPlaques();

function mountLayout(root, element) {
    if (!root) return;

    if (root.hasChildNodes()) {
        ReactDOM.hydrateRoot(root, element);
    } else {
        ReactDOM.createRoot(root).render(element);
    }
}

mountLayout(
    headerRoot,
    <React.StrictMode>
        <Header page={page} authPromise={authPromise} />
    </React.StrictMode>
);

mountLayout(
    footerRoot,
    <React.StrictMode>
        <Footer />
    </React.StrictMode>
);

if (lkRoot) {
    ReactDOM.createRoot(lkRoot).render(
        <React.StrictMode>
            <App />
        </React.StrictMode>
    );
}

if (homepageEventsRoot) {
    ReactDOM.createRoot(homepageEventsRoot).render(
        <React.StrictMode>
            <HomeEventCarousel authPromise={authPromise} />
        </React.StrictMode>
    );
}

if (homeEventsLinkRoot) {
    ReactDOM.createRoot(homeEventsLinkRoot).render(
        <React.StrictMode>
            <HomeEventsLink authPromise={authPromise} />
        </React.StrictMode>
    );
}

if (homeAdvantagesRoot) {
    ReactDOM.createRoot(homeAdvantagesRoot).render(
        <React.StrictMode>
            <HomeAdvantagesButton authPromise={authPromise} />
        </React.StrictMode>
    );
}

if (eventsRoot) {
    ReactDOM.createRoot(eventsRoot).render(
        <React.StrictMode>
            <EventsCatalog authPromise={authPromise} />
        </React.StrictMode>
    );
}

if (adminRoot) {
    ReactDOM.createRoot(adminRoot).render(
        <React.StrictMode>
            <AdminEvents authPromise={authPromise} />
        </React.StrictMode>
    );
}
