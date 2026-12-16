<<<<<<< HEAD
=======
// Убираем якорь только при обновлении страницы
const navEntries = performance.getEntriesByType('navigation');
const isReload = navEntries.length > 0 && navEntries[0].type === 'reload';

if (isReload && window.location.hash) {
    history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
    );

    window.scrollTo(0, 0);
}

// ВОЗВРАТ В НАЧАЛО ПРИ ОБНОВЛЕНИИ
if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
}

window.addEventListener('pageshow', function () {
    const navigation = performance.getEntriesByType('navigation')[0];

    if (navigation?.type === 'reload' && !window.location.hash) {
        window.scrollTo(0, 0);
    }
});

// ПЕРЕХОД К РАЗДЕЛУ ПО ЯКОРЮ
function scrollToHash() {
    if (!window.location.hash) return;

    const target = document.querySelector(window.location.hash);

    if (target) {
        target.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    }
}

window.addEventListener('load', () => {
    setTimeout(scrollToHash, 300);
});

>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
//ШАПКА САЙТА

const header = document.querySelector('header');

if (header) {
    window.addEventListener('scroll', function () {
        header.classList.toggle('scrolled', window.scrollY > 50);
    });
}


<<<<<<< HEAD
// проверка авторизации: профиль и «Мои заявки» только для вошедших
function isLoggedIn() {
    const token = localStorage.getItem('token');
    if (!token) return false;

    try {
        const payload = JSON.parse(
            atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
        );

        if (payload.exp && payload.exp * 1000 < Date.now()) {
            localStorage.removeItem('token');
            return false;
        }
        return true;
    } catch (e) {
        localStorage.removeItem('token');
=======
// ПРОВЕРКА АВТОРИЗАЦИИ ЧЕРЕЗ COOKIE
const AUTH_API = 'https://voltpu.ru/api/auth';
let authState = false;
let currentProfile = null;
let authStatus = 'checking';

async function checkAuth() {
    try {
        const response = await fetch(`${AUTH_API}/me`, {
            method: 'GET',
            credentials: 'include'
        });
        console.log('Статус /api/auth/me:', response.status);
        console.log('Cookie-запрос выполнен');

        if (response.status === 401) {
            authState = false;
            currentProfile = null;
            authStatus = 'unauthenticated';
            return false;
        }

        if (response.status === 403) {
            throw new Error('Сервер запретил доступ к профилю (403)');
        }

        if (!response.ok) {
            throw new Error(`Ошибка проверки авторизации: ${response.status}`);
        }

        currentProfile = await response.json();
        authState = true;
        authStatus = 'authenticated';
        fillProfile(currentProfile);

        return true;

    } catch (error) {
        console.error('Ошибка проверки авторизации:', error);
        authState = false;
        currentProfile = null;
        authStatus = 'error';
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
        return false;
    }
}

<<<<<<< HEAD
// кнопка в шапке: Вход и Профиль
document.querySelectorAll('.btn-profile').forEach(function (btn) {
    if (isLoggedIn()) {
        btn.textContent = 'Профиль';
        btn.setAttribute('href', 'lk.html');
    } else {
        btn.textContent = 'Вход';
        btn.setAttribute('href', 'avtorisation.html');
    }
});

document.querySelectorAll('.advantages-button').forEach(function (btn) {
    if (isLoggedIn()) {
        btn.textContent = 'Перейти в профиль';
        btn.href = 'lk.html';
    } else {
        btn.textContent = 'Зарегистрироваться';
        btn.href = 'reg.html';
    }
});


if (
    window.location.pathname.endsWith('reg.html') &&
    isLoggedIn()
) {
    window.location.replace('lk.html');
}


// клик по кнопкам «Профиль» и «Мои заявки» в шапке
document.querySelectorAll('.btn-profile, .btn-applications').forEach(function (btn) {
    btn.addEventListener('click', function (event) {
        if (!isLoggedIn()) {
            event.preventDefault();
            window.location.href = 'avtorisation.html';
        }
    });
});

// если открыли lk.html напрямую по адресу, не войдя - тоже отправляем на вход
if (window.location.pathname.endsWith('lk.html') && !isLoggedIn()) {
    window.location.replace('avtorisation.html');
}

// ПЕРЕХОД К РАЗДЕЛАМ С ДРУГОЙ СТРАНИЦЫ

window.addEventListener('load', function () {
    const hash = window.location.hash;

    if (!hash) return;

    const target = document.querySelector(hash);

    if (target) {
        setTimeout(() => {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }, 300);
    }
});

loadMainEvents().then(() => {
    if (!window.location.hash) return;

    const target = document.querySelector(window.location.hash);

    if (target) {
        target.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    }
});
=======
const authCheckPromise = checkAuth();

async function checkOrganizerAccess() {
    try {
        const response = await fetch(`${AUTH_API}/admin-access`, {
            method: 'GET',
            credentials: 'include'
        });

        if (!response.ok) return false;

        const result = await response.json();
        return result.isOrganizer === true;

    } catch {
        return false;
    }
}

// Обновление кнопок после проверки авторизации
async function updateAuthInterface() {
    await authCheckPromise;
    console.log('Данные пользователя:', currentProfile);
    console.log('Роль пользователя:', currentProfile?.role);
    console.log('Все поля профиля:', JSON.stringify(currentProfile, null, 2));
    console.log(
        'Количество ссылок:',
        document.querySelectorAll('.arrow-link').length
    );

    document.querySelectorAll('.btn-profile').forEach(btn => {
        btn.textContent = authState ? 'Профиль' : 'Войти через ТПУ';
        btn.href = authState
            ? 'lk.html'
            : 'https://voltpu.ru/api/auth/tpu';
    });

    document.querySelectorAll('.advantages-button').forEach(btn => {
        btn.textContent = authState
            ? 'Перейти в профиль'
            : 'Войти через ТПУ';

        btn.href = authState
            ? 'lk.html'
            : 'https://voltpu.ru/api/auth/tpu';
    });

    // Ссылка на мероприятия: для организатора — админ-панель
    let isOrganizer = false;

    const eventsLinks = document.querySelectorAll('.arrow-link');

    if (authState && eventsLinks.length > 0) {
        isOrganizer = await checkOrganizerAccess();
    }

    eventsLinks.forEach(eventsLink => {
        const img = eventsLink.querySelector('img');

        if (authState && isOrganizer) {
            eventsLink.href = 'admin.html';
            img?.setAttribute('alt', 'Панель админа');
        } else {
            eventsLink.href = 'events.html';
            img?.setAttribute('alt', 'Мероприятия');
        }
    });

    eventsLinks.forEach(eventsLink => {
        const img = eventsLink.querySelector('img');

        if (authState && isOrganizer) {
            eventsLink.href = 'admin.html';

            img?.setAttribute('alt', 'Панель админа');
        } else {
            eventsLink.href = 'events.html';

            img?.setAttribute('alt', 'Мероприятия');
        }
    });

    if (
        window.location.pathname.endsWith('lk.html') &&
        authStatus === 'unauthenticated'
    ) {
        window.location.replace('https://voltpu.ru/api/auth/tpu');
    }
}
updateAuthInterface();

// Клик по кнопкам «Профиль» и «Мои заявки»
document.querySelectorAll('.btn-profile, .btn-applications')
    .forEach(btn => {
        btn.addEventListener('click', async function (event) {
            await authCheckPromise;

            if (!authState) {
                event.preventDefault();
                window.location.href = 'https://voltpu.ru/api/auth/tpu';
            }
        });
    });

>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f

//ПРОКРУТКА КАРТОЧЕК НА ГЛАВНОЙ

const eventList = document.querySelector('.event-list');
const eventWrapper = document.querySelector('.event-wrapper');

if (eventList && eventWrapper) {

    eventList.addEventListener('wheel', function (event) {
        if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
            event.preventDefault();
            eventList.scrollLeft += event.deltaY * 3;
        }
    }, { passive: false });

    function updateGradient() {
        const atStart = eventList.scrollLeft <= 2;

        const atEnd =
            eventList.scrollLeft + eventList.clientWidth >=
            eventList.scrollWidth - 2;

        eventWrapper.classList.toggle('scrolled', !atStart);
        eventWrapper.classList.toggle('at-end', atEnd);
    }

    eventList.addEventListener('scroll', updateGradient);
    window.addEventListener('resize', updateGradient);

    updateGradient();
}

//ПОИСК И ПАГИНАЦИЯ МЕРОПРИЯТИЙ

const eventsGrid = document.querySelector('.events-grid');
const mainEventList = document.querySelector('#mainEventList');

if (eventsGrid) {

    const pagination = document.querySelector('.pagination');
    const prevPage = document.getElementById('prevPage');
    const nextPage = document.getElementById('nextPage');
    const searchInput = document.getElementById('searchInput');
    const searchButton = document.querySelector('.search-submit-btn');

    const cardsPerPage = 8;

    let currentPage = 1;
    let eventCards = [];
    let filteredCards = [];
    let pageHeight = 0;

    // Получаем карточки из сетки
    function updateCards() {
        eventCards = Array.from(
            eventsGrid.querySelectorAll(':scope > .event-card2')
        );

        filteredCards = eventCards.filter(card => {
            const searchText = searchInput
                ? searchInput.value.trim().toLowerCase()
                : '';

            return card.textContent.toLowerCase().includes(searchText);
        });
    }

    // Рассчитываем высоту первых восьми карточек
    function calculatePageHeight() {

        eventCards.forEach(card => {
            card.style.display = '';
        });

        const firstPageCards = eventCards.slice(0, cardsPerPage);

        if (firstPageCards.length === 0) {
            pageHeight = 0;
            return;
        }

        const firstTop = firstPageCards[0].getBoundingClientRect().top;

        const lastBottom = Math.max(
            ...firstPageCards.map(card =>
                card.getBoundingClientRect().bottom
            )
        );

        pageHeight = lastBottom - firstTop;
    }

    // Создаём номера страниц автоматически
    function createPageNumbers(totalPages) {

        if (!pagination) return;

        pagination.querySelectorAll('.page-number').forEach(button => {
            button.remove();
        });

        for (let i = 1; i <= totalPages; i++) {

            const button = document.createElement('button');

            button.className = 'page-number';
            button.dataset.page = i;
            button.textContent = i;

            if (i === currentPage) {
                button.classList.add('active');
            }

            button.addEventListener('click', () => {
                changePage(i);
            });

            pagination.querySelector('.pagination-controls').insertBefore(button, nextPage);
        }
    }

    // Переключение страниц
    function changePage(page) {

        const totalPages = Math.max(
            1,
            Math.ceil(filteredCards.length / cardsPerPage)
        );

        if (page < 1 || page > totalPages) return;

        currentPage = page;

        // Скрываем все карточки
        eventCards.forEach(card => {
            card.style.display = 'none';
        });

        // Показываем карточки выбранной страницы
        const startIndex = (currentPage - 1) * cardsPerPage;

        const cardsToShow = filteredCards.slice(
            startIndex,
            startIndex + cardsPerPage
        );

        cardsToShow.forEach(card => {
            card.style.display = '';
        });

        // Сохраняем одинаковое пространство под карточки
        eventsGrid.style.minHeight = `${pageHeight}px`;

        // Обновляем номера страниц
        createPageNumbers(totalPages);
    }

    // Обновление поиска и пагинации
    function refreshEvents() {

        updateCards();
        calculatePageHeight();

        const totalPages = Math.max(1, Math.ceil(filteredCards.length / cardsPerPage));

        if (currentPage > totalPages) {
            currentPage = totalPages;
        }

        changePage(currentPage);
    }

    // Поиск при вводе текста
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            currentPage = 1;
            refreshEvents();
        });
    }

    // Поиск по нажатию на кнопку
    if (searchButton) {
        searchButton.addEventListener('click', () => {
            currentPage = 1;
            refreshEvents();
        });
    }

    // Стрелка вправо
    if (nextPage) {
        nextPage.addEventListener('click', () => {
            changePage(currentPage + 1);
        });
    }

    // Стрелка влево
    if (prevPage) {
        prevPage.addEventListener('click', () => {
            changePage(currentPage - 1);
        });
    }

    // Следим за добавлением и удалением карточек
    const observer = new MutationObserver(() => {
        refreshEvents();
    });

    observer.observe(eventsGrid, {
        childList: true
    });

    // Первый запуск
    refreshEvents();
}

//ЗАТЕМНЕНИЕ СТРАНИЦЫ И ОТКРЫТИЕ ФОРМЫ

//Получение элементов HTML
const createButton = document.querySelector('.create-event-btn');
const modal = document.querySelector('.event-modal-overlay');
const modalWindow = document.querySelector('.event-modal');
const deleteEventBtn = document.querySelector('#deleteEventBtn');

let editingEventId = null;
let editingEventStatus = '';
let editingCard = null;

const modalTitle = document.querySelector('#modalTitle');
const modalSubmitText = document.querySelector('#modalSubmitText');
const modalSubmitIcon = document.querySelector('#modalSubmitIcon');

// Элементы окна просмотра мероприятия
const viewEventModal = document.querySelector('#viewEventModal');
const viewEventWindow = viewEventModal?.querySelector('.event-modal');

const viewTitle = document.querySelector('#viewTitle');
const viewDescription = document.querySelector('#viewDescription');
const viewDate = document.querySelector('#viewDate');
const viewTime = document.querySelector('#viewTime');
const viewMaxParticipants = document.querySelector('#viewMaxParticipants');
const viewLocation = document.querySelector('#viewLocation');
const viewPhoto = document.querySelector('#viewPhoto');

// ПЕРЕЛИСТЫВАНИЕ МОИХ МЕРОПРИЯТИЙ

const myEventsTrack = document.querySelector('#myEventsTrack');
const myEventsPrev = document.querySelector('#myEventsPrev');
const myEventsNext = document.querySelector('#myEventsNext');

let myEventsPage = 0;

function updateMyEventsSlider() {
    if (!myEventsTrack || !myEventsPrev || !myEventsNext) return;

<<<<<<< HEAD
=======
    // На мобильном экране десктопный слайдер не работает
    if (window.matchMedia('(max-width: 600px)').matches) return;

>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
    const totalCards = myEventsTrack.querySelectorAll('.event-card2').length;
    const totalPages = Math.ceil(totalCards / 4);

    myEventsPage = Math.min(
        myEventsPage,
        Math.max(0, totalPages - 1)
    );

<<<<<<< HEAD
    const pageWidth = 4 * (260 + 10);;
=======
    const pageWidth = 4 * (260 + 10);
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f

    myEventsTrack.style.transform =
        `translateX(-${myEventsPage * pageWidth}px)`;

    myEventsPrev.disabled = myEventsPage === 0;
<<<<<<< HEAD
    myEventsNext.disabled = myEventsPage >= totalPages - 1;
=======
    myEventsNext.disabled = totalPages <= 1 || myEventsPage >= totalPages - 1;
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
}

if (myEventsPrev && myEventsNext) {

<<<<<<< HEAD
    myEventsPrev.addEventListener('click', function () {
=======
    myEventsPrev.addEventListener('click', function (event) {
        if (window.matchMedia('(max-width: 600px)').matches) return;

        event.preventDefault();

>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
        if (myEventsPage > 0) {
            myEventsPage--;
            updateMyEventsSlider();
        }
    });

<<<<<<< HEAD
    myEventsNext.addEventListener('click', function () {
=======
    myEventsNext.addEventListener('click', function (event) {
        if (window.matchMedia('(max-width: 600px)').matches) return;

        event.preventDefault();

>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
        const totalPages = Math.ceil(
            myEventsTrack.querySelectorAll('.event-card2').length / 4
        );

        if (myEventsPage < totalPages - 1) {
            myEventsPage++;
            updateMyEventsSlider();
        }
    });
}

// ЗАПИСИ ПОЛЬЗОВАТЕЛЯ НА МЕРОПРИЯТИЯ

const joinEventBtn = document.querySelector('#joinEventBtn');

let joinedEventIds = new Set();
let currentViewedEventId = null;
<<<<<<< HEAD
=======
let currentViewedEventData = null;
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f

// ОБНОВЛЕНИЕ ШКАЛЫ БАЛЛОВ ВОЛОНТЁРА

function updateVolunteerPoints(profile) {
    fillProfile(profile);
    const points = Number(profile.totalPoints) || 0;

    const totalPoints = document.querySelector('#totalPoints');
    const volunteerLevel = document.querySelector('#volunteerLevel');
    const nextLevelPoints = document.querySelector('#nextLevelPoints');

    const scaleFill = document.querySelector('#pointsScaleFill');
    const scaleMarker = document.querySelector('#pointsScaleMarker');

    let level;
    let nextPoints;
    let progress;
    let activeLevelIndex;

    if (points < 200) {
        level = 'Новичок';
        nextPoints = 200 - points;
        progress = points / 200 * 33.333;
        activeLevelIndex = 0;

    } else if (points < 600) {
        level = 'Активист';
        nextPoints = 600 - points;
        progress = 33.333 + (points - 200) / 400 * 33.334;
        activeLevelIndex = 1;

    } else if (points < 1200) {
        level = 'Мастер';
        nextPoints = 1200 - points;
        progress = 66.667 + (points - 600) / 600 * 33.333;
        activeLevelIndex = 2;

    } else {
        level = 'Эксперт';
        nextPoints = null;
        progress = 100;
        activeLevelIndex = 3;
    }

    if (totalPoints) {
        totalPoints.textContent = points;
    }

    if (volunteerLevel) {
        volunteerLevel.textContent = level;
    }

    if (nextLevelPoints) {
        nextLevelPoints.textContent =
            nextPoints === null ? 'Максимальный уровень' : nextPoints;
    }

    if (scaleFill) {
        scaleFill.style.width = `${progress}%`;
    }

    if (scaleMarker) {
<<<<<<< HEAD
    const trackWidth = scaleMarker.parentElement.clientWidth;
    const markerWidth = scaleMarker.offsetWidth;

    const markerPosition =
        markerWidth / 2 +
        (trackWidth - markerWidth) * (progress / 100);

    scaleMarker.style.left = `${markerPosition}px`;
    scaleMarker.style.transform = 'translate(-50%, -50%)';
}
=======
        const trackWidth = scaleMarker.parentElement.clientWidth;
        const markerWidth = scaleMarker.offsetWidth;

        const markerPosition =
            markerWidth / 2 +
            (trackWidth - markerWidth) * (progress / 100);

        scaleMarker.style.left = `${markerPosition}px`;
        scaleMarker.style.transform = 'translate(-50%, -50%)';
    }
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f

    // Подсветка названий уровней
    document.querySelectorAll('.points-scale-levels span')
        .forEach((label, index) => {
            label.classList.toggle('active', index <= activeLevelIndex);
        });

    // Подсветка чисел
    document.querySelectorAll('.points-scale-labels span')
        .forEach((number, index) => {
            number.classList.toggle('active', index <= activeLevelIndex);
        });
    console.log('Текущие баллы:', points);
    console.log('Прогресс шкалы:', progress);
    console.log('Ширина шкалы:', scaleMarker?.parentElement.clientWidth);
}

// ОТОБРАЖЕНИЕ ПОСЛЕДНИХ НАЧИСЛЕНИЙ

function updateRecentPoints(transactions) {
    const recentPointsList = document.querySelector('#recentPointsList');

    if (!recentPointsList) return;

    recentPointsList.innerHTML = '';

    if (!transactions || transactions.length === 0) {
        recentPointsList.innerHTML = `
            <p class="no-points">Начислений пока нет</p>
        `;
        return;
    }

    const recentTransactions = [...transactions]
<<<<<<< HEAD
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 4);
=======
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 4);
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f

    recentTransactions.forEach(transaction => {
        const item = document.createElement('div');
        item.classList.add('recent-point-item');

        const [year, month, day] = transaction.createdAt.split('T')[0].split('-');

        const date = document.createElement('span');
        date.classList.add('recent-point-date');
        date.textContent = `${day}.${month}.${year}`;

        const title = document.createElement('span');
        title.classList.add('recent-point-title');
        title.textContent = transaction.eventTitle;

        const amount = document.createElement('div');
        amount.classList.add('recent-point-amount');

        const points = document.createElement('span');
        points.textContent = transaction.amount > 0
            ? `+${transaction.amount}`
            : transaction.amount;

        const star = document.createElement('img');
        star.classList.add('recent-point-star');
        star.src = 'images/star.svg';
        star.alt = 'Баллы';

        amount.append(points, star);
        item.append(date, title, amount);
        recentPointsList.appendChild(item);
    });

    // Проверяем размеры после добавления всех начислений
    console.log('Количество начислений:', recentPointsList.children.length);
    console.log('Высота содержимого:', recentPointsList.scrollHeight);
    console.log('Высота блока:', recentPointsList.clientHeight);
<<<<<<< HEAD
}

// Получаем мероприятия, на которые записан пользователь
async function loadJoinedEvents() {

    const token = localStorage.getItem('token');
    const myEventsTrack = document.querySelector('#myEventsTrack');

    if (!token) {
=======
}// Получаем мероприятия, на которые записан пользователь
async function loadJoinedEvents() {

    const myEventsTrack = document.querySelector('#myEventsTrack');

    await authCheckPromise;

    if (!authState) {
        if (myEventsPrev) {
            myEventsPrev.disabled = true;
        }

        if (myEventsNext) {
            myEventsNext.disabled = true;
        }

>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
        joinedEventIds = new Set();

        if (myEventsTrack) {
            myEventsTrack.innerHTML = `
<<<<<<< HEAD
            <p class="my-events-empty">
                Вы пока не записаны ни на одно мероприятие.
            </p>
        `;
=======
                <p class="my-events-empty">
                    Вы пока не записаны ни на одно мероприятие.
                </p>
            `;
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f

            myEventsTrack.style.transform = 'translateX(0)';

            myEventsPrev?.classList.add('my-events-arrow-hidden');
            myEventsNext?.classList.add('my-events-arrow-hidden');
        }

        return;
    }

    try {
<<<<<<< HEAD
        const response = await fetch(
            'https://voltpu.ru/api/auth/me',
            {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            }
        );
        if (!response.ok) {
            throw new Error('Не удалось получить записи пользователя');
        }

        const profile = await response.json();
        console.log('Количество начислений:', profile.recentPointsTransactions?.length);
        console.table(profile.recentPointsTransactions);
        updateVolunteerPoints(profile);
        updateRecentPoints(profile.recentPointsTransactions);
        const myEvents = profile.myEvents || [];
        // Сортировка мероприятий по статусу
        const statusOrder = {
            ACTIVE: 1,
            STARTED: 2,
            COMPLETED: 3
        };

        myEvents.sort((a, b) => {
            return statusOrder[a.status] - statusOrder[b.status];
        });
=======
        const profile = currentProfile;
        if (!profile) return;

        updateVolunteerPoints(profile);
        updateRecentPoints(profile.recentPointsTransactions);

        // Сортировка как в каталоге мероприятий
        const myEvents = [...(profile.myEvents || [])].reverse();
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f

        joinedEventIds = new Set(
            myEvents.map(event => Number(event.id))
        );

        // Отображаем мероприятия в личном кабинете
        if (myEventsTrack) {
            myEventsTrack.innerHTML = '';

<<<<<<< HEAD
            const myEventsWrapper = document.querySelector('.my-events-wrapper');

            if (myEvents.length === 0) {
                myEventsTrack.style.transform = 'translateX(0)';

                myEventsTrack.innerHTML = `
            <p class="my-events-empty">
                Вы пока не записаны ни на одно мероприятие.
            </p>
        `;
=======
            if (myEvents.length === 0) {
                if (myEventsPrev) {
                    myEventsPrev.disabled = true;
                }

                if (myEventsNext) {
                    myEventsNext.disabled = true;
                }

                myEventsTrack.style.transform = 'translateX(0)';

                myEventsTrack.innerHTML = `
                    <p class="my-events-empty">
                        Вы пока не записаны ни на одно мероприятие.
                    </p>
                `;
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f

                myEventsPrev?.classList.add('my-events-arrow-hidden');
                myEventsNext?.classList.add('my-events-arrow-hidden');

            } else {
                myEvents.forEach(event => {
                    addEventCard(event, myEventsTrack);
                });

                myEventsPage = 0;

                myEventsPrev?.classList.remove('my-events-arrow-hidden');
                myEventsNext?.classList.remove('my-events-arrow-hidden');

                updateMyEventsSlider();
            }
        }

    } catch (error) {
        console.error('Ошибка получения записей:', error);
        joinedEventIds = new Set();
    }
}

if (document.querySelector('#myEventsTrack')) {
    loadJoinedEvents();
}

<<<<<<< HEAD
// Обновляем текст кнопки
function updateJoinButton(eventId) {

    if (!joinEventBtn) return;

    joinEventBtn.textContent = joinedEventIds.has(Number(eventId))
        ? 'Отменить запись'
        : 'Записаться';
=======
/* МОБИЛЬНЫЙ СЛАЙДЕР МОИХ МЕРОПРИЯТИЙ */
(() => {
    const mobileMedia = window.matchMedia('(max-width: 600px)');

    const track = document.querySelector('#myEventsTrack');
    const viewport = document.querySelector('.my-events-viewport');
    const prev = document.querySelector('#myEventsPrev');
    const next = document.querySelector('#myEventsNext');

    if (!track || !viewport || !prev || !next) return;

    let mobilePage = 0;

    // Получаем карточки
    function getCards() {
        return track.querySelectorAll(':scope > .my-event-item');
    }

    // Количество страниц: по 2 карточки
    function getTotalPages() {
        return Math.ceil(getCards().length / 2);
    }

    // Реальное расстояние между началами соседних страниц
    function getPageStep() {
        const cards = getCards();

        if (cards.length >= 3) {
            const first = cards[0].getBoundingClientRect();
            const third = cards[2].getBoundingClientRect();

            return third.left - first.left;
        }

        return viewport.clientWidth;
    }

    function updateMobileSlider() {
        if (!mobileMedia.matches) return;

        const cards = getCards();
        const totalPages = getTotalPages();

        if (cards.length === 0 || totalPages <= 1) {
            mobilePage = 0;

            track.style.transform = 'translate3d(0, 0, 0)';

            prev.disabled = true;
            next.disabled = true;

            prev.classList.add('my-events-arrow-hidden');
            next.classList.add('my-events-arrow-hidden');

            return;
        }

        // Не позволяем выйти за пределы страниц
        mobilePage = Math.max(
            0,
            Math.min(mobilePage, totalPages - 1)
        );

        // Рассчитываем фактическую ширину одной страницы
        const step = getPageStep();
        const offset = mobilePage * step;

        track.style.transition = 'transform 0.3s ease';
        track.style.transform =
            `translate3d(-${offset}px, 0, 0)`;

        prev.classList.remove('my-events-arrow-hidden');
        next.classList.remove('my-events-arrow-hidden');
        // Управление доступностью мобильных стрелок
        prev.disabled = mobilePage === 0;
        next.disabled = mobilePage >= totalPages - 1;
    }

    // Предыдущая страница
    function mobilePrev(event) {
    if (!mobileMedia.matches) return;

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    const totalPages = getTotalPages();

    if (mobilePage > 0 && totalPages > 1) {
        mobilePage--;
        updateMobileSlider();
    }

    console.log('Левая стрелка нажата. Страница:', mobilePage);
}

    // Следующая страница
    function mobileNext(event) {
        if (!mobileMedia.matches) return;

        event.preventDefault();
        event.stopImmediatePropagation();

        if (mobilePage < getTotalPages() - 1) {
            mobilePage++;
            updateMobileSlider();
        }
    }

    prev.addEventListener('click', mobilePrev, true);
    next.addEventListener('click', mobileNext, true);

    // Изменение размера экрана
    window.addEventListener('resize', updateMobileSlider);

    // Изменение ширины области просмотра
    if (window.ResizeObserver) {
        const resizeObserver = new ResizeObserver(() => {
            updateMobileSlider();
        });

        resizeObserver.observe(viewport);
    }

    // Добавление и удаление мероприятий
    const observer = new MutationObserver(() => {
        mobilePage = 0;
        updateMobileSlider();
    });

    observer.observe(track, {
        childList: true
    });

    // Переключение между мобильной и десктопной версиями
    mobileMedia.addEventListener('change', () => {
        mobilePage = 0;

        if (mobileMedia.matches) {
            updateMobileSlider();
        } else {
            track.style.transition = '';
            track.style.transform = '';

            prev.classList.remove('my-events-arrow-hidden');
            next.classList.remove('my-events-arrow-hidden');

            if (typeof updateMyEventsSlider === 'function') {
                updateMyEventsSlider();
            }
        }
    });

    updateMobileSlider();
})();

// ПРОВЕРКА ВРЕМЕНИ МЕРОПРИЯТИЯ
function getTomskNowMs() {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Tomsk',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23'
    }).formatToParts(new Date());

    const values = Object.fromEntries(
        parts.map(part => [part.type, part.value])
    );

    return Date.UTC(
        Number(values.year),
        Number(values.month) - 1,
        Number(values.day),
        Number(values.hour),
        Number(values.minute),
        Number(values.second)
    );
}

function getEventTimeStatus(event) {
    if (!event?.dateTime) {
        return { started: false, ended: false, valid: false };
    }

    const [datePart, timePart] = event.dateTime.split('T');

    if (!datePart || !timePart) {
        return { started: false, ended: false, valid: false };
    }

    const [year, month, day] = datePart.split('-').map(Number);
    const [hours, minutes, seconds = '0'] = timePart.split(':');

    const startTime = Date.UTC(
        year,
        month - 1,
        day,
        Number(hours),
        Number(minutes),
        Number(seconds)
    );

    const now = getTomskNowMs();
    const duration = Number(event.durationHours);

    const started = now >= startTime;

    const ended = Number.isFinite(duration) && duration > 0
        ? now >= startTime + duration * 60 * 60 * 1000
        : event.status === 'COMPLETED';

    return { started, ended, valid: true };
}

// Обновляем кнопку записи в окне просмотра
function updateJoinButton(eventId) {
    if (!joinEventBtn || !currentViewedEventData) return;

    const isJoined = joinedEventIds.has(Number(eventId));
    const timeStatus = getEventTimeStatus(currentViewedEventData);

    const eventStarted =
        timeStatus.started ||
        timeStatus.ended ||
        currentViewedEventData.status === 'STARTED' ||
        currentViewedEventData.status === 'COMPLETED';

    if (isJoined) {
        // Пользователь уже записан
        joinEventBtn.textContent = 'Отменить запись';
        joinEventBtn.disabled = eventStarted;
    } else if (eventStarted) {
        // Пользователь не записан, но мероприятие уже началось
        joinEventBtn.textContent = 'Запись закрыта';
        joinEventBtn.disabled = true;
    } else {
        // Пользователь ещё не записан, мероприятие активно
        joinEventBtn.textContent = 'Записаться';
        joinEventBtn.disabled = false;
    }
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
}

// Открытие окна просмотра мероприятия
async function openEventView(data) {

<<<<<<< HEAD
    if (!viewEventModal || !viewEventWindow) return;

    currentViewedEventId = data.id;
=======
    console.log('Данные открытого мероприятия:', data);
    console.log('Текущие участники:', data.currentParticipants);

    if (!viewEventModal || !viewEventWindow) return;

    currentViewedEventId = data.id;
    currentViewedEventData = data;

>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
    await loadJoinedEvents();
    updateJoinButton(currentViewedEventId);

    // Заполняем поля слева
    viewTitle.value = data.title || '';
    viewDescription.value = data.description || '';
    viewLocation.value = data.location || '';
<<<<<<< HEAD
    viewMaxParticipants.value = data.maxParticipants || '';
=======

    loadViewParticipantsCount(data);
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f

    // Заполняем дату и время
    if (data.dateTime) {
        const [date, time] = data.dateTime.split('T');

        viewDate.value = date || '';
        viewTime.value = time ? time.slice(0, 5) : '';

        document.querySelector('#viewPreviewDate').textContent =
            date ? date.split('-').reverse().join('.') : '';
    }

    // Заполняем карточку предпросмотра
    document.querySelector('#viewPreviewTitle').textContent =
        data.title || 'Название мероприятия';

    document.querySelector('#viewPreviewDescription').textContent =
        data.description || 'Здесь будет описание мероприятия.';

    document.querySelector('#viewPreviewLocation').textContent =
        data.location || 'Адрес проведения';

    // Загружаем фотографию
    viewPhoto.src = data.photoPath
        ? `https://voltpu.ru/${data.photoPath}`
        : 'images/img_0.svg';

    // Открываем окно
    viewEventModal.classList.add('active');
    viewEventWindow.classList.add('active');
}

<<<<<<< HEAD
=======
// ТЕКУЩЕЕ КОЛИЧЕСТВО УЧАСТНИКОВ
function loadViewParticipantsCount(event) {
    const counter = document.getElementById('viewParticipantsCount');

    if (!counter) {
        console.warn('Не найден элемент #viewParticipantsCount в HTML');
        return;
    }

    const currentElement = counter.querySelector('.participants-remaining');
    const totalElement = counter.querySelector('.participants-total');

    if (!currentElement || !totalElement) {
        console.warn('Не найдены элементы счётчика участников');
        return;
    }

    currentElement.textContent = event.currentParticipants ?? 0;
    totalElement.textContent = event.maxParticipants ?? '—';
}

>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
// ЗАПИСЬ ИЛИ ОТМЕНА ЗАПИСИ НА МЕРОПРИЯТИЕ

if (joinEventBtn) {

    joinEventBtn.addEventListener('click', async function () {

<<<<<<< HEAD
        const token = localStorage.getItem('token');

        if (!token) {
            alert('Для записи на мероприятие необходимо авторизоваться!');
=======
        await authCheckPromise;

        if (!authState) {
            alert('Для записи на мероприятие необходимо авторизоваться!');
            window.location.href = 'https://voltpu.ru/api/auth/tpu';
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
            return;
        }

        if (!currentViewedEventId) return;

        const isJoined = joinedEventIds.has(Number(currentViewedEventId));
<<<<<<< HEAD

=======
        const timeStatus = getEventTimeStatus(currentViewedEventData);

        const eventStarted =
            timeStatus.started ||
            timeStatus.ended ||
            currentViewedEventData.status === 'STARTED' ||
            currentViewedEventData.status === 'COMPLETED';

        // Если пользователь пытается отменить запись после начала мероприятия
        if (isJoined && eventStarted) {
            showNotification(
                'Нельзя отменить запись: мероприятие уже началось или завершилось.',
                'error'
            );
            return;
        }

        if (
            timeStatus.started ||
            timeStatus.ended ||
            currentViewedEventData?.status === 'STARTED' ||
            currentViewedEventData?.status === 'COMPLETED'
        ) {
            alert('Мероприятие уже началось. Изменить запись больше нельзя.');
            updateJoinButton(currentViewedEventId);
            return;
        }
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
        try {
            joinEventBtn.disabled = true;

            const response = await fetch(
                `https://voltpu.ru/api/events/${currentViewedEventId}/join`,
                {
                    method: isJoined ? 'DELETE' : 'POST',
<<<<<<< HEAD
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
=======
                    credentials: 'include'
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
                }
            );

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(errorText || 'Не удалось изменить запись');
            }


<<<<<<< HEAD
            if (isJoined) {
                joinedEventIds.delete(Number(currentViewedEventId));

                // Сразу обновляем список мероприятий в личном кабинете
                await loadJoinedEvents();

                alert('Вы отменили запись на мероприятие.');
            } else {
                joinedEventIds.add(Number(currentViewedEventId));

                alert('Вы успешно записались на мероприятие!');
            }

=======
            await checkAuth();
            await loadJoinedEvents();

            if (isJoined) {
                alert('Вы отменили запись на мероприятие.');
            } else {
                alert('Вы успешно записались на мероприятие!');
            }
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
            updateJoinButton(currentViewedEventId);


        } catch (error) {
            console.error('Ошибка записи на мероприятие:', error);
            alert('Не удалось изменить запись. Проверьте консоль.');

        } finally {
<<<<<<< HEAD
            joinEventBtn.disabled = false;
=======
            updateJoinButton(currentViewedEventId);
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
        }
    });
}

// ОТКРЫТИЕ ОКНА РЕДАКТИРОВАНИЯ
function openEventEdit(data, card) {
    modalWindow.classList.remove('participants-open');
    editingEventId = data.id;
    editingCard = card;
    editingEventStatus = data.status;

    deleteEventBtn.style.display = 'block';

    // Меняем заголовок и кнопку
    modalTitle.textContent = 'Редактировать мероприятие';
    modalSubmitText.textContent = 'Сохранить изменения';
    modalSubmitIcon.style.display = 'none';

    // Заполняем поля
    document.querySelector('#eventId').value = data.id;
    document.querySelector('#title').value = data.title || '';
    document.querySelector('#description').value = data.description || '';
    document.querySelector('#maxParticipants').value = data.maxParticipants || '';
    document.querySelector('#location').value = data.location || '';
    document.querySelector('#durationHours').value = data.durationHours || '';

    // Заполняем дату и время
    if (data.dateTime) {
        const [date, time] = data.dateTime.split('T');

        document.querySelector('#date').value = date || '';
        document.querySelector('#time').value = time ? time.slice(0, 5) : '';
    }

    // Показываем текущую фотографию
<<<<<<< HEAD
=======
    resetPhotoEditor();
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
    previewPhoto.src = data.photoPath
        ? `https://voltpu.ru/${data.photoPath}`
        : 'images/img_0.svg';

    // Обновляем предпросмотр
    updatePreviewDate();

    previewTitle.textContent = data.title || 'Название мероприятия';
    previewDescription.textContent = data.description || 'Описание мероприятия';
    previewLocation.textContent = data.location || 'Адрес проведения';

    // Открываем окно
    modal.classList.add('active');
    modalWindow.classList.add('active');
}

//Открытие модального окна (формы создвния мероприятий)
if (createButton && modal && modalWindow) {
    createButton.addEventListener('click', function () {

        editingEventId = null;
        editingCard = null;
        deleteEventBtn.style.display = 'none';

        eventForm.reset();
<<<<<<< HEAD

=======
        resetPhotoEditor();
        previewTitle.textContent = 'Название мероприятия';
        previewDescription.textContent = 'Описание мероприятия';
        previewLocation.textContent = 'Адрес проведения';
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
        previewPhoto.src = 'images/img_0.svg';
        previewDate.textContent = 'дд.мм.гггг';

        modalTitle.textContent = 'Добавить мероприятие';
        modalSubmitText.textContent = 'Создать мероприятие';
        modalSubmitIcon.style.display = '';

        modal.classList.add('active');
        modalWindow.classList.add('active');
<<<<<<< HEAD
=======
        editingEventStatus = null;
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
    });
}

// ОТКРЫТИЕ СПИСКА УЧАСТНИКОВ

const listEventBtn = document.getElementById('listEventBtn');
const participantsTableBody = document.getElementById('participantsTableBody');
const participantsCount = document.getElementById('participantsCount');
const participantsBack = document.getElementById('participantsBack');
const participantsClose = document.getElementById('participantsClose');

// Открытие списка участников
if (listEventBtn) {
    listEventBtn.addEventListener('click', async function () {
        if (!editingEventId) return;

        modalWindow.classList.add('participants-open');

        await loadEventParticipants();
    });
}

// Получение списка участников
async function loadEventParticipants() {
    try {
        const participantsTable = document.querySelector('.participants-table');
        const participantsEmpty = document.getElementById('participantsEmpty');

        participantsTable.style.display = 'none';
        participantsEmpty.style.display = 'none';
<<<<<<< HEAD
        const token = localStorage.getItem('token');
=======
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f

        const response = await fetch(
            `https://voltpu.ru/api/events/${editingEventId}/participants`,
            {
<<<<<<< HEAD
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            }
        );

=======
                method: 'GET',
                credentials: 'include'
            }
        );
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
        if (!response.ok) {
            throw new Error('Не удалось загрузить участников');
        }

        const participants = await response.json();

        const maxParticipants =
            Number(document.getElementById('maxParticipants').value) || 0;

        participantsCount.textContent =
            `Записано участников: ${participants.length} из ${maxParticipants}`;

        participantsTableBody.innerHTML = '';

        if (participants.length === 0) {
            document.querySelector('.participants-table').style.display = 'none';
            participantsEmpty.style.display = 'flex';
            participantsEmpty.textContent = 'Нет записанных участников';
            return;
        }

        document.querySelector('.participants-table').style.display = 'table';
        participantsEmpty.style.display = 'none';

        participants.forEach(participant => {
            const row = document.createElement('tr');

            const values = [
                participant.name,
                participant.surname,
                participant.phoneNumber,
                participant.email,
                formatRegistrationDate(participant.registeredAt)
            ];

            values.forEach(value => {
                const cell = document.createElement('td');
                cell.textContent = value || '—';
                row.appendChild(cell);
            });

            const actionCell = document.createElement('td');

            if (editingEventStatus !== 'COMPLETED') {
                const deleteButton = document.createElement('button');
                const deleteImage = document.createElement('img');

                deleteButton.type = 'button';
                deleteButton.classList.add('participant-delete-btn');

                deleteImage.src = 'images/trash-can.svg';
                deleteImage.alt = 'Удалить участника';

                deleteButton.appendChild(deleteImage);

                deleteButton.addEventListener('click', function () {
                    removeEventParticipant(participant.userId);
                });

                actionCell.appendChild(deleteButton);
            }

            row.appendChild(actionCell);

            participantsTableBody.appendChild(row);
        });

    } catch (error) {
        console.error('Ошибка загрузки участников:', error);
        alert('Не удалось загрузить список участников');
    }
}

// Форматирование даты записи
function formatRegistrationDate(value) {
    if (!value) return '—';

    const [date, time] = value.split('T');

    return `${date.split('-').reverse().join('.')} ${time ? time.slice(0, 5) : ''}`;
}

// Удаление участника
async function removeEventParticipant(userId) {
    if (!confirm('Вы действительно хотите удалить участника из мероприятия?')) {
        return;
    }

    try {
<<<<<<< HEAD
        const token = localStorage.getItem('token');
=======
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f

        const response = await fetch(
            `https://voltpu.ru/api/events/${editingEventId}/participants/${userId}`,
            {
                method: 'DELETE',
<<<<<<< HEAD
                headers: {
                    'Authorization': `Bearer ${token}`
                }
=======
                credentials: 'include'
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
            }
        );

        if (!response.ok) {
            const errorText = await response.text();

            console.error('Ответ сервера при удалении:', response.status, errorText);

<<<<<<< HEAD
            throw new Error('Не удалось удалить мероприятие');
=======
            throw new Error('Не удалось удалить участника');
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
        }

        await loadEventParticipants();

    } catch (error) {
        console.error('Ошибка удаления участника:', error);
        alert('Не удалось удалить участника');
    }
}

// Возврат к редактированию мероприятия
if (participantsBack) {
    participantsBack.addEventListener('click', function () {
        modalWindow.classList.remove('participants-open');
    });
}

// Закрытие всего модального окна
if (participantsClose) {
    participantsClose.addEventListener('click', function () {
        modalWindow.classList.remove('participants-open');
        modal.classList.remove('active');
        modalWindow.classList.remove('active');
<<<<<<< HEAD
=======

        if (eventForm) {
            eventForm.reset();
        }

        resetPhotoEditor();

        if (previewPhoto) {
            previewPhoto.src = 'images/img_0.svg';
        }

        if (previewDate) {
            previewDate.textContent = 'дд.мм.гггг';
        }

        editingEventId = null;
        editingCard = null;
        editingEventStatus = null;

        modalTitle.textContent = 'Добавить мероприятие';
        modalSubmitText.textContent = 'Создать мероприятие';
        modalSubmitIcon.style.display = '';

        deleteEventBtn.style.display = 'none';
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
    });
}


// Удаление мероприятия
if (deleteEventBtn) {
    deleteEventBtn.addEventListener('click', async function () {

        if (!editingEventId) {
            return;
        }

        // Подтверждение удаления
        const confirmed = confirm('Вы действительно хотите удалить это мероприятие?');

        if (!confirmed) {
            return;
        }

        try {
<<<<<<< HEAD
            const token = localStorage.getItem('token');

            if (!token) {
                alert('Необходимо авторизоваться!');
=======
            await authCheckPromise;

            if (!authState) {
                alert('Необходимо авторизоваться!');
                window.location.href = 'https://voltpu.ru/api/auth/tpu';
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
                return;
            }

            const response = await fetch(
                `https://voltpu.ru/api/events/${editingEventId}`,
                {
                    method: 'DELETE',
<<<<<<< HEAD
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
=======
                    credentials: 'include'
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
                }
            );

            if (!response.ok) {
                throw new Error('Не удалось удалить мероприятие');
            }

            // Удаляем карточку со страницы
            if (editingCard) {
                editingCard.remove();
            }

            // Закрываем модальное окно
            modal.classList.remove('active');
            modalWindow.classList.remove('active');

<<<<<<< HEAD
            // Сбрасываем форму
            eventForm.reset();
=======
            // Сбрасываем форму, если она существует
            if (eventForm) {
                eventForm.reset();
            }

            if (typeof resetPhotoEditor === 'function') {
                resetPhotoEditor();
            }
            if (previewDate) {
                previewDate.textContent = 'дд.мм.гггг';
            }
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f

            // Сбрасываем режим редактирования
            editingEventId = null;
            editingCard = null;
<<<<<<< HEAD
=======
            editingEventStatus = null;
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f

            deleteEventBtn.style.display = 'none';

            alert('Мероприятие успешно удалено!');

        } catch (error) {
            console.error('Ошибка удаления:', error);
            alert('Не удалось удалить мероприятие. Проверь консоль.');
        }
    });
}

//Получение формы
const eventForm = document.querySelector('#eventForm');


// СЖАТИЕ ФОТОГРАФИИ ПЕРЕД ОТПРАВКОЙ

async function compressPhoto(file) {
    const image = await createImageBitmap(file);

    const maxSize = 1600;

    const scale = Math.min(
        1,
        maxSize / Math.max(image.width, image.height)
    );

    const width = Math.round(image.width * scale);
    const height = Math.round(image.height * scale);

    // Маленькие фотографии не сжимаем повторно
    if (scale === 1 && file.size <= 500 * 1024) {
        image.close();
        return file;
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');

    // Белый фон для сохранения PNG без прозрачности
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    ctx.drawImage(image, 0, 0, width, height);
    image.close();

    // PNG оставляем PNG, остальные форматы переводим в JPEG
    const outputType = file.type === 'image/png'
        ? 'image/png'
        : 'image/jpeg';

    const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
            result => {
                if (result) {
                    resolve(result);
                } else {
                    reject(new Error('Не удалось сжать фотографию'));
                }
            },
            outputType,
            0.8
        );
    });

    const extension = outputType === 'image/png' ? '.png' : '.jpg';

    const compressedFile = new File(
        [blob],
        file.name.replace(/\.[^.]+$/, '') + extension,
        {
            type: outputType,
            lastModified: Date.now()
        }
    );

    return compressedFile;
}


if (eventForm) {
    eventForm.addEventListener('submit', async function (event) {
        event.preventDefault();
<<<<<<< HEAD

        // Проверяем длительность мероприятия
        const durationInput = document.querySelector('#durationHours');
=======
        const durationInput = document.querySelector('#durationHours');
        const photoInput = document.querySelector('#photo');

        if (!durationInput || !photoInput) {
            console.error('Не найдены durationHours или photo');
            return;
        }
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
        const duration = Number(durationInput.value);

        if (!duration || duration < 0.5 || duration > 200) {
            alert('Укажи длительность от 0.5 до 200 часов');
            durationInput.focus();
            return;
        }

        const isEditing = editingEventId !== null;
<<<<<<< HEAD
        const photoInput = document.querySelector('#photo');

        // Проверяем, добавлена ли фотография при создании
=======

>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
        if (!isEditing && photoInput.files.length === 0) {
            alert('Пожалуйста, добавьте фотографию мероприятия!');
            photoInput.focus();
            return;
        }

<<<<<<< HEAD
        // Проверяем формат фотографии
=======
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
        if (photoInput.files.length > 0) {
            const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

            if (!allowedTypes.includes(photoInput.files[0].type)) {
                alert('Можно загрузить только JPG, PNG или WEBP.');
                photoInput.value = '';
                return;
            }
        }

        const date = document.querySelector('#date').value;
        const time = document.querySelector('#time').value;

        document.querySelector('#dateTime').value = `${date}T${time}`;

<<<<<<< HEAD
        const formData = new FormData(eventForm);

        // Сжимаем фотографию перед отправкой
        const photoFile = photoInput.files[0];

        if (photoFile) {
            const compressedPhoto = await compressPhoto(photoFile);

            formData.set('photo', compressedPhoto, compressedPhoto.name);
        }

        formData.set('durationHours', duration);

        try {
=======
        try {
            // Собираем данные формы
            const formData = new FormData(eventForm);
            const photoFile = photoInput.files[0];

            // Обрезаем фотографию по выбранному положению
            // и затем сжимаем её
            if (photoFile) {
                const croppedPhoto = await cropPreviewPhoto(photoFile);

                const compressedPhoto = await compressPhoto(croppedPhoto);

                formData.set('photo', compressedPhoto, compressedPhoto.name);
            }

            formData.set('durationHours', duration);

            await authCheckPromise;

            if (!authState) {
                alert('Необходимо авторизоваться!');
                window.location.href = 'https://voltpu.ru/api/auth/tpu';
                return;
            }

>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
            const url = isEditing
                ? `https://voltpu.ru/api/events/${editingEventId}`
                : 'https://voltpu.ru/api/events';

<<<<<<< HEAD
            const token = localStorage.getItem('token');

            if (!token) {
                alert('Необходимо авторизоваться!');
                return;
            }

            const response = await fetch(url, {
                method: isEditing ? 'PATCH' : 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
=======
            const response = await fetch(url, {
                method: isEditing ? 'PATCH' : 'POST',
                credentials: 'include',
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
                body: formData
            });

            if (!response.ok) {
                const errorText = await response.text();
<<<<<<< HEAD
                throw new Error(errorText);
=======
                throw new Error(errorText || 'Не удалось сохранить мероприятие');
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
            }

            const data = await response.json();

            if (isEditing) {
<<<<<<< HEAD
                const updatedCard = addEventCard(data);

                if (editingCard) {
                    editingCard.replaceWith(updatedCard);
                    editingCard = updatedCard;
                }

=======
                // addEventCard сама заменит редактируемую карточку
                addEventCard(data);
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
                alert('Изменения успешно сохранены!');
            } else {
                addEventCard(data);
                alert('Мероприятие успешно создано!');
            }

            modal.classList.remove('active');
            modalWindow.classList.remove('active');

<<<<<<< HEAD
            eventForm.reset();

            previewPhoto.src = 'images/img_0.svg';
            previewDate.textContent = 'дд.мм.гггг';
=======
            if (eventForm) {
                eventForm.reset();
            }

            if (typeof resetPhotoEditor === 'function') {
                resetPhotoEditor();
            }

            if (previewPhoto) {
                previewPhoto.src = 'images/img_0.svg';
            }

            if (previewDate) {
                previewDate.textContent = 'дд.мм.гггг';
            }
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f

            editingEventId = null;
            editingCard = null;

            modalTitle.textContent = 'Добавить мероприятие';
            modalSubmitText.textContent = 'Создать мероприятие';
            modalSubmitIcon.style.display = '';

        } catch (error) {
<<<<<<< HEAD
            console.error('Ошибка:', error);
=======
            console.error('Ошибка сохранения мероприятия:', error);
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
            alert('Не удалось сохранить мероприятие. Проверь консоль.');
        }
    });
}

// ЗАКРЫТИЕ ФОРМЫ НА КРЕСТИК
const closeButton = document.querySelector('.modal-close');

if (closeButton && modal && modalWindow) {
    closeButton.addEventListener('click', function () {

        // Закрываем окно
        modal.classList.remove('active');
        modalWindow.classList.remove('active');

        // Очищаем форму
<<<<<<< HEAD
        eventForm.reset();

        // Сбрасываем фотографию и дату в предпросмотре
        previewPhoto.src = 'images/img_0.svg';
        previewDate.textContent = 'дд.мм.гггг';

        // Сбрасываем текст предпросмотра
        previewTitle.textContent = 'Название мероприятия';
        previewDescription.textContent = 'Описание мероприятия';
        previewLocation.textContent = 'Адрес мероприятия';
=======
        if (eventForm) {
            eventForm.reset();
        }

        // Сбрасываем фотографию и дату
        if (typeof resetPhotoEditor === 'function') {
            resetPhotoEditor();
        }

        if (previewPhoto) {
            previewPhoto.src = 'images/img_0.svg';
        }

        if (previewDate) {
            previewDate.textContent = 'дд.мм.гггг';
        }

        editingEventStatus = null;

        if (deleteEventBtn) {
            deleteEventBtn.style.display = 'none';
        }

        // Сбрасываем текст предпросмотра
        if (previewTitle) {
            previewTitle.textContent = 'Название мероприятия';
        }

        if (previewDescription) {
            previewDescription.textContent = 'Описание мероприятия';
        }

        if (previewLocation) {
            previewLocation.textContent = 'Адрес мероприятия';
        }
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f

        // Сбрасываем режим редактирования
        editingEventId = null;
        editingCard = null;

        // Возвращаем исходный вид формы
<<<<<<< HEAD
        modalTitle.textContent = 'Добавить мероприятие';
        modalSubmitText.textContent = 'Создать мероприятие';
        modalSubmitIcon.style.display = '';

        deleteEventBtn.style.display = 'none';
=======
        if (modalTitle) {
            modalTitle.textContent = 'Добавить мероприятие';
        }

        if (modalSubmitText) {
            modalSubmitText.textContent = 'Создать мероприятие';
        }

        if (modalSubmitIcon) {
            modalSubmitIcon.style.display = '';
}
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
    });
}

//ЗАГРУЗКА ФОТОГРАФИИ

const photoInput = document.querySelector('#photo');
const previewPhoto = document.querySelector('#previewPhoto');

<<<<<<< HEAD
// ОБНОВЛЕНИЕ ДАТЫ В ПРЕДПРОСМОТРЕ
=======
const photoWrap = previewPhoto?.closest('.card-image-wrap') || null;

let selectedPhotoFile = null;
let photoObjectUrl = null;

let photoOffsetX = 0;
let photoOffsetY = 0;

let isDraggingPhoto = false;
let dragStartX = 0;
let dragStartY = 0;
let initialOffsetX = 0;
let initialOffsetY = 0;

// Сбрасываем настройки перемещения
function resetPhotoEditor() {
    selectedPhotoFile = null;

    photoOffsetX = 0;
    photoOffsetY = 0;
    isDraggingPhoto = false;

    if (photoObjectUrl) {
        URL.revokeObjectURL(photoObjectUrl);
        photoObjectUrl = null;
    }

    if (!previewPhoto) return;

    previewPhoto.classList.remove('is-draggable');

    previewPhoto.style.removeProperty('width');
    previewPhoto.style.removeProperty('height');
    previewPhoto.style.removeProperty('position');
    previewPhoto.style.removeProperty('left');
    previewPhoto.style.removeProperty('top');
    previewPhoto.style.removeProperty('transform');
    previewPhoto.style.removeProperty('--drag-x');
    previewPhoto.style.removeProperty('--drag-y');
}

// Подгоняем изображение под область предпросмотра
function updatePhotoEditor() {
    if (!selectedPhotoFile || !previewPhoto?.naturalWidth || !photoWrap) return;

    const width = photoWrap.clientWidth;
    const height = photoWrap.clientHeight;

    if (!width || !height) return;

    const scale = Math.max(
        width / previewPhoto.naturalWidth,
        height / previewPhoto.naturalHeight
    );

    const displayWidth = previewPhoto.naturalWidth * scale;
    const displayHeight = previewPhoto.naturalHeight * scale;

    const maxOffsetX = (displayWidth - width) / 2;
    const maxOffsetY = (displayHeight - height) / 2;
    
    photoOffsetX = Math.max(
        -maxOffsetX,
        Math.min(maxOffsetX, photoOffsetX)
    );

    photoOffsetY = Math.max(
        -maxOffsetY,
        Math.min(maxOffsetY, photoOffsetY)
    );

    previewPhoto.style.width = `${displayWidth}px`;
    previewPhoto.style.height = `${displayHeight}px`;

    previewPhoto.style.setProperty(
        '--drag-x',
        `${photoOffsetX}px`
    );

    previewPhoto.style.setProperty(
        '--drag-y',
        `${photoOffsetY}px`
    );
}

// Загружаем фотографию в редактор
function loadPhotoForEditing(file) {
    if (!previewPhoto || !photoWrap || !file) return;

    resetPhotoEditor();

    selectedPhotoFile = file;
    photoObjectUrl = URL.createObjectURL(file);

    previewPhoto.classList.add('is-draggable');

    previewPhoto.onload = updatePhotoEditor;
    previewPhoto.src = photoObjectUrl;
}

if (previewPhoto && photoWrap) {

    // Начало перемещения
    previewPhoto.addEventListener('pointerdown', function (e) {
        if (!selectedPhotoFile) return;

        isDraggingPhoto = true;

        dragStartX = e.clientX;
        dragStartY = e.clientY;

        initialOffsetX = photoOffsetX;
        initialOffsetY = photoOffsetY;

        previewPhoto.classList.add('dragging');

        previewPhoto.setPointerCapture(e.pointerId);

        e.preventDefault();
    });

    // Перемещение мышкой
    previewPhoto.addEventListener('pointermove', function (e) {
        if (!isDraggingPhoto) return;

        photoOffsetX = initialOffsetX + e.clientX - dragStartX;
        photoOffsetY = initialOffsetY + e.clientY - dragStartY;

        updatePhotoEditor();
    });

    // Завершение перемещения
    function stopPhotoDragging() {
        isDraggingPhoto = false;
        previewPhoto.classList.remove('dragging');
    }

    previewPhoto.addEventListener('pointerup', stopPhotoDragging);
    previewPhoto.addEventListener('pointercancel', stopPhotoDragging);

    window.addEventListener('resize', updatePhotoEditor);
}

async function cropPreviewPhoto(file) {
    if (!photoWrap) {
        throw new Error('Не найдена область предпросмотра фотографии');
    }

    const image = await createImageBitmap(file);

    const width = photoWrap.clientWidth;
    const height = photoWrap.clientHeight;

    if (!width || !height) {
        image.close();
        throw new Error('Не удалось определить область фотографии');
    }

    const scale = Math.max(
        width / image.width,
        height / image.height
    );

    const displayWidth = image.width * scale;
    const displayHeight = image.height * scale;

    // Определяем выбранную область исходной фотографии
    const left = (width - displayWidth) / 2 + photoOffsetX;
    const top = (height - displayHeight) / 2 + photoOffsetY;

    const sourceX = Math.max(0, Math.min(
        image.width - width / scale,
        -left / scale
    ));

    const sourceY = Math.max(0, Math.min(
        image.height - height / scale,
        -top / scale
    ));

    const sourceWidth = width / scale;
    const sourceHeight = height / scale;

    // Создаём итоговое изображение
    const canvas = document.createElement('canvas');

    canvas.width = 1200;
    canvas.height = Math.round(
        1200 * height / width
    );

    const ctx = canvas.getContext('2d');

    ctx.drawImage(
        image,
        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,
        0,
        0,
        canvas.width,
        canvas.height
    );

    image.close();

    const outputType = file.type === 'image/png'
        ? 'image/png'
        : 'image/jpeg';

    const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(result => {
            if (result) {
                resolve(result);
            } else {
                reject(new Error('Не удалось обработать фотографию'));
            }
        }, outputType, 0.9);
    });

    const extension = outputType === 'image/png' ? '.png' : '.jpg';

    return new File(
        [blob],
        file.name.replace(/\.[^.]+$/, '') + extension,
        { type: outputType }
    );
}
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f

// ОБНОВЛЕНИЕ ДАТЫ В ПРЕДПРОСМОТРЕ
const dateInput = document.querySelector('#date');
const previewDate = document.querySelector('#previewDate');

function updatePreviewDate() {
    if (!dateInput || !previewDate) return;

    if (dateInput.value) {
        const [year, month, day] = dateInput.value.split('-');
        previewDate.textContent = `${day}.${month}.${year}`;
    } else {
        previewDate.textContent = 'дд.мм.гггг';
    }
}

if (dateInput) {
    dateInput.addEventListener('input', updatePreviewDate);
    dateInput.addEventListener('change', updatePreviewDate);
}


<<<<<<< HEAD
if (photoInput && previewPhoto) {
=======
if (photoInput && previewPhoto && photoWrap) {
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
    photoInput.addEventListener('change', function () {
        const file = this.files[0];

        if (file) {
<<<<<<< HEAD
            previewPhoto.src = URL.createObjectURL(file);
=======
            loadPhotoForEditing(file);
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
        }
    });
}

function truncateDescription(element, text, maxLines = 2) {
    element.textContent = text;

    element.style.height = '36.4px';
    element.style.overflow = 'hidden';

    requestAnimationFrame(() => {
        const lineHeight = parseFloat(getComputedStyle(element).lineHeight);
        const maxHeight = lineHeight * maxLines;

        element.style.height = maxHeight + 'px';

        if (element.scrollHeight <= maxHeight) return;

        let left = 0;
        let right = text.length;
        let best = '...';

        while (left <= right) {
            const middle = Math.floor((left + right) / 2);
            const candidate = text.slice(0, middle).trimEnd() + '...';

            element.textContent = candidate;

            if (element.scrollHeight <= maxHeight) {
                best = candidate;
                left = middle + 1;
            } else {
                right = middle - 1;
            }
        }

        element.textContent = best;
    });
}

<<<<<<< HEAD
=======
//СЧЕТЧИК УЧАСТНИКОВ 
function createParticipantsCounter(event) {
    const counter = document.createElement('div');
    counter.className = 'event-participants-counter';

    const label = document.createElement('span');
    label.textContent = 'Участники: ';

    const current = document.createElement('span');
    current.className = 'participants-current';
    current.textContent = event.currentParticipants ?? 0;

    const separator = document.createElement('span');
    separator.textContent = ' / ';

    const total = document.createElement('span');
    total.className = 'participants-total';
    total.textContent = event.maxParticipants ?? '—';

    counter.append(label, current, separator, total);

    return counter;
}

>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
function addEventCard(data, target = null) {
    // Создаём карточку
    const card = document.createElement('div');
    card.className = 'event-card2';
    card.dataset.eventId = data.id;

    // Блок фотографии
    const imageWrap = document.createElement('div');
    imageWrap.className = 'card-image-wrap';

    const image = document.createElement('img');
    image.className = 'png2';
    image.src = data.photoPath
        ? `https://voltpu.ru/${data.photoPath}`
        : 'images/img_0.svg';
    image.alt = data.title;

    imageWrap.append(image);

    // Кнопка редактирования
    // Кнопка редактирования только на административной странице
    if (createButton && modal && modalWindow) {
        const editButton = document.createElement('button');
        editButton.className = 'card-edit-btn';
        editButton.type = 'button';

        const editIcon = document.createElement('img');
        editIcon.src = 'images/pencil.svg';
        editIcon.alt = 'Редактировать';

        editButton.append(editIcon);
        imageWrap.append(editButton);

        editButton.addEventListener('click', function () {
            openEventEdit(data, card);
        });
    }

    // Блок содержимого
    const content = document.createElement('div');
    content.className = 'card-content';

    // Дата
    const dateLabel = document.createElement('span');
    dateLabel.className = 'card-date2';
    dateLabel.textContent = data.dateTime
        ? data.dateTime.split('T')[0].split('-').reverse().join('.')
        : '';

    // Название
    const title = document.createElement('h3');
    title.className = 'card-title';
    title.textContent = data.title;

    // Описание
    const description = document.createElement('p');
    description.className = 'card-text';
    description.textContent = data.description || '';

    // Разделительная палочка
    const separator = document.createElement('div');
    separator.className = 'card-separator';

    // Адрес
    const geo = document.createElement('div');
    geo.className = 'card-geo';

    const geoIcon = document.createElement('img');
    geoIcon.src = 'images/geolock.svg';
    geoIcon.alt = '';
    geoIcon.className = 'geo-icon';

    const address = document.createElement('span');
    address.textContent = data.location;

    geo.append(geoIcon, address);

    // Кнопка
    const button = document.createElement('button');
    button.className = 'card-btn';
    button.type = 'button';
<<<<<<< HEAD
    button.textContent = 'Подробнее';
    button.addEventListener('click', function () {
        openEventView(data);
    });

    if (createButton && modal && modalWindow) {
        button.addEventListener('click', function () {
            openEventEdit(data, card);
        });
=======

    if (target?.id === 'myEventsTrack') {
        // В личном кабинете всегда открываем просмотр
        button.textContent = 'Подробнее';

        button.addEventListener('click', function () {
            openEventView(data);
        });
    } else {
        // На остальных страницах сохраняем прежнее поведение
        button.textContent = 'Подробнее';

        if (createButton && modal && modalWindow) {
            button.addEventListener('click', function () {
                openEventEdit(data, card);
            });
        } else {
            button.addEventListener('click', function () {
                openEventView(data);
            });
        }
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
    }

    // Собираем содержимое
    content.append(dateLabel, title, description, separator, geo, button);

    // Собираем карточку
    card.append(imageWrap, content);

    image.addEventListener('load', () => {
        image.classList.add('loaded');
    }, { once: true });

    if (image.complete && image.naturalWidth > 0) {
        image.classList.add('loaded');
    }

    if (target) {
        if (target.id === 'myEventsTrack') {
            const eventItem = document.createElement('div');
            eventItem.className = 'my-event-item';

            const status = document.createElement('div');
            status.className = 'my-event-status';

            const eventStatus = String(data.status || '').toUpperCase();

            if (eventStatus === 'ACTIVE') {
                status.textContent = 'Активно';
                status.classList.add('status-active');
            } else if (eventStatus === 'STARTED') {
                status.textContent = 'Идёт';
                status.classList.add('status-started');
            } else if (eventStatus === 'COMPLETED') {
                status.textContent = 'Завершено';
                status.classList.add('status-completed');
            } else {
                status.textContent = 'Статус не определён';
                console.warn('Неизвестный статус мероприятия:', data);
            }

            eventItem.append(card, status);
            target.append(eventItem);
        } else {
            target.append(card);
        }
    } else if (editingCard && editingEventId == data.id) {
        editingCard.replaceWith(card);
        editingCard = card;
    } else if (eventsGrid) {
        eventsGrid.prepend(card);
    } else if (mainEventList) {
        mainEventList.append(card);
    }

    return card;
}

// СОЗДАНИЕ КАРТОЧКИ ДЛЯ ГЛАВНОЙ СТРАНИЦЫ

function addMainEventCard(data) {

    const card = document.createElement('div');
    card.className = 'event-card';

    card.style.transform = 'scale(1)';
    card.style.transformOrigin = 'center center';

    // Фотография
    const image = document.createElement('img');
    image.className = 'png1';
    image.src = data.photoPath
        ? `https://voltpu.ru/${data.photoPath}`
        : 'images/img_0.svg';
    image.alt = data.title || 'Мероприятие';

    // Блок информации
    const info = document.createElement('div');
    info.className = 'event-info';

    // Дата
    const date = document.createElement('p');
    date.className = 'event-date';

    if (data.dateTime) {
        const dateParts = data.dateTime.split('T')[0].split('-');
        date.textContent = `${dateParts[2]}.${dateParts[1]}.${dateParts[0]}`;
    }
    // Название
    const title = document.createElement('h3');
    title.textContent = data.title || '';

    // Описание
    const description = document.createElement('p');
    description.className = 'event-description';
    description.textContent = data.description || '';

    // Разделительная линия
    const vector = document.createElement('div');
    vector.className = 'event-vector';

    // Адрес
    const addressBlock = document.createElement('div');
    addressBlock.className = 'event-adress';

    const geoIcon = document.createElement('img');
    geoIcon.src = 'images/geolock.svg';
    geoIcon.alt = 'Геолокация';

    const address = document.createElement('p');
    address.className = 'event-adress-text';
    address.textContent = data.location || '';

    addressBlock.append(geoIcon, address);

    // Собираем блок информации
    info.append(date, title, description, vector, addressBlock);

    // Кнопка Подробнее
    const button = document.createElement('button');
    button.className = 'event-button';
    button.type = 'button';
    button.textContent = 'Подробнее';

    button.addEventListener('click', function () {
        openEventView(data);
    });

    // Добавляем кнопку внутрь блока информации
    info.append(button);

    // Собираем карточку
    card.append(image, info);
    image.addEventListener('load', () => {
        image.classList.add('loaded');
    }, { once: true });

    if (image.complete && image.naturalWidth > 0) {
        image.classList.add('loaded');
    }
    // Добавляем карточку в список
    const mainEventList = document.querySelector('#mainEventList');

    if (mainEventList) {
        mainEventList.append(card);
    }
}

// ЗАГРУЗКА МЕРОПРИЯТИЙ НА ГЛАВНУЮ СТРАНИЦУ

async function loadMainEvents() {

    const mainEventList = document.querySelector('#mainEventList');

    if (!mainEventList) return;

    try {
<<<<<<< HEAD
        const response = await fetch('https://voltpu.ru/api/events');
=======
        const response = await fetch('https://voltpu.ru/api/events', {
            method: 'GET',
            credentials: 'include'
        });
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f

        if (!response.ok) {
            throw new Error('Не удалось загрузить мероприятия');
        }

        const events = await response.json();

        mainEventList.innerHTML = '';

        // Сначала показываем последние добавленные мероприятия
        events.forEach(event => {
            addMainEventCard(event);
        });

    } catch (error) {
        console.error('Ошибка загрузки мероприятий на главной:', error);
    }
}
<<<<<<< HEAD

=======
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
loadMainEvents();
// ЗАГРУЗКА МЕРОПРИЯТИЙ ИЗ БАЗЫ ДАННЫХ

async function loadEvents() {
    if (!eventsGrid) return;

    try {
<<<<<<< HEAD
        const response = await fetch('https://voltpu.ru/api/events');
=======
        const response = await fetch('https://voltpu.ru/api/events', {
            method: 'GET',
            credentials: 'include'
        });
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f

        if (!response.ok) {
            throw new Error('Не удалось загрузить мероприятия');
        }

        const events = await response.json();

        eventsGrid.innerHTML = '';

        events.reverse().forEach(event => {
            addEventCard(event);
        });

    } catch (error) {
        console.error('Ошибка загрузки мероприятий:', error);
    }
}

loadEvents();

// Получаем поля формы
const titleInput = document.querySelector('#title');
const descriptionInput = document.querySelector('#description');
const locationInput = document.querySelector('#location');

// Получаем элементы предпросмотра
const previewTitle = document.querySelector('#previewTitle');
const previewDescription = document.querySelector('#previewDescription');
const previewLocation = document.querySelector('#previewLocation');

if (titleInput && previewTitle) {
    titleInput.addEventListener('input', function () {
        previewTitle.textContent = titleInput.value || 'Название мероприятия';
    });
}

if (descriptionInput && previewDescription) {
    descriptionInput.addEventListener('input', function () {
        previewDescription.textContent =
            descriptionInput.value || 'Описание мероприятия';
    });
}

if (locationInput && previewLocation) {
    locationInput.addEventListener('input', function () {
        previewLocation.textContent =
            locationInput.value || 'Адрес мероприятия';
    });
}

<<<<<<< HEAD

// АВТОРИЗАЦИЯ ОРГАНИЗАТОРА

const loginBtn = document.querySelector('#loginBtn');

if (loginBtn) {
    loginBtn.addEventListener('click', async function (event) {

        event.preventDefault();

        const email = document.querySelector('#loginEmail').value.trim();
        const password = document.querySelector('#loginPassword').value;
        const loginMessage = document.querySelector('#loginMessage');

        if (!email || !password) {
            loginMessage.textContent = 'Заполни все поля';
            return;
        }

        try {
            loginBtn.disabled = true;
            loginMessage.textContent = 'Выполняется вход...';

            const response = await fetch(
                'https://voltpu.ru/api/auth/login',
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        email: email,
                        password: password
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                loginMessage.textContent =
                    data.message || 'Неверный email или пароль';
                return;
            }

            if (!data.token) {
                loginMessage.textContent = 'Сервер не вернул токен';
                return;
            }

            // Сохраняем JWT
            localStorage.setItem('token', data.token);

            await loadJoinedEvents();

            if (currentViewedEventId !== null) {
                updateJoinButton(currentViewedEventId);
            }

            loginMessage.textContent = 'Вы успешно авторизовались!';

            // Скрываем форму
            document.querySelector('#loginForm').style.display = 'none';

            alert('Добро пожаловать!');

        } catch (error) {
            console.error('Ошибка авторизации:', error);
            loginMessage.textContent = 'Ошибка подключения к серверу';

        } finally {
            loginBtn.disabled = false;
        }
    });
}

// АВТОРИЗАЦИЯ ДЛЯ ТЕСТИРОВАНИЯ МЕРОПРИЯТИЙ

const eventLoginBtn = document.querySelector('#eventLoginBtn');

if (eventLoginBtn) {
    eventLoginBtn.addEventListener('click', async function (event) {

        event.preventDefault();

        const email = document.querySelector('#loginEmail').value.trim();
        const password = document.querySelector('#loginPassword').value;
        const loginMessage = document.querySelector('#loginMessage');

        if (!email || !password) {
            loginMessage.textContent = 'Заполни все поля';
            return;
        }

        try {
            eventLoginBtn.disabled = true;
            loginMessage.textContent = 'Выполняется вход...';

            const response = await fetch(
                'https://voltpu.ru/api/auth/login',
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        email: email,
                        password: password
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                loginMessage.textContent =
                    data.message || 'Неверный email или пароль';
                return;
            }

            if (!data.token) {
                loginMessage.textContent = 'Сервер не вернул токен';
                return;
            }

            // Сохраняем JWT
            localStorage.setItem('token', data.token);

            // Загружаем мероприятия, на которые записан пользователь
            await loadJoinedEvents();

            // Обновляем кнопку в открытом окне мероприятия
            if (currentViewedEventId !== null) {
                updateJoinButton(currentViewedEventId);
            }

            loginMessage.textContent = 'Вы успешно авторизовались!';

            document.querySelector('#loginForm').style.display = 'none';

            alert('Добро пожаловать!');

        } catch (error) {
            console.error('Ошибка авторизации:', error);
            loginMessage.textContent = 'Ошибка подключения к серверу';

        } finally {
            eventLoginBtn.disabled = false;
        }
    });
}

=======
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
/*КАЛЕНДАААААААРЬ*/

function updateHeaderDate() {
    const dateElement = document.getElementById('real-date');
    if (!dateElement) return;

    const now = new Date();
    const months = [
        'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
        'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
    ];
    const day = now.getDate();
    const month = months[now.getMonth()];
    const year = now.getFullYear();

    let academicYearStart = new Date(year, 8, 1);

    if (now.getMonth() < 8) {
        academicYearStart = new Date(year - 1, 8, 1);
    }
    const startDayOfWeek = academicYearStart.getDay() || 7;
    const firstMonday = new Date(academicYearStart);
    firstMonday.setDate(academicYearStart.getDate() - startDayOfWeek + 1);
    firstMonday.setHours(0, 0, 0, 0);


    const currentMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffInDays = Math.floor((currentMidnight - firstMonday) / (1000 * 60 * 60 * 24));
    const weekNumber = Math.floor(diffInDays / 7) + 1;

    const weekParity = (weekNumber % 2 === 0) ? 'чётная неделя' : 'нечётная неделя';


    dateElement.textContent = `${day} ${month} ${year}, ${weekParity}`;
}

updateHeaderDate();

<<<<<<< HEAD

/*ошибка в поле*/
const checkLoginBtn = document.querySelector('.btn-login');
if (checkLoginBtn) {
    const fieldLogin = document.getElementById('login-input');
    const fieldPassword = document.getElementById('password-input');

    [fieldLogin, fieldPassword].forEach(function (input) {
        input.addEventListener('input', function () {
            input.parentElement.classList.remove('input-error');
            input.placeholder = '';
        });
    });
profileModal
    checkLoginBtn.addEventListener('click', function (event) {
        const loginVal = fieldLogin.value.trim();
        const passVal = fieldPassword.value.trim();
        if (loginVal === '' || passVal === '') {
            event.preventDefault();

            if (loginVal === '') {
                fieldLogin.parentElement.classList.add('input-error');
                fieldLogin.placeholder = 'Обязательное поле';
            }
            if (passVal === '') {
                fieldPassword.parentElement.classList.add('input-error');
                fieldPassword.placeholder = 'Обязательное поле';
            }
        }
    });
}


=======
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
/*ГЛАЗ чтобы сохранить стиль и сделать красиво*/
const eyeIcon = document.querySelector('.field-eye');
const passField = document.getElementById('password-input');
if (eyeIcon && passField) {
    eyeIcon.addEventListener('click', function () {
        passField.type = passField.type === 'password' ? 'text' : 'password';


    });
}

<<<<<<< HEAD
/*вход и регистрация*/
const AUTH_API = 'https://voltpu.ru/api/auth';

const authButton = document.querySelector('.btn-login');
const authMode = document.body.dataset.auth;
if (authButton && authMode) {

    const fieldLogin = document.getElementById('login-input');
    const fieldPassword = document.getElementById('password-input');
    const errorBox = document.getElementById('error-message');
    const buttonHtml = authButton.innerHTML;

    function showError(text) {
        errorBox.textContent = text;
    }

    [fieldLogin, fieldPassword].forEach(function (input) {
        input.addEventListener('input', function () {
            input.parentElement.classList.remove('input-error');
            input.placeholder = '';
            showError('');
        });

        input.addEventListener('keydown', function (event) {
            if (event.key === 'Enter') authButton.click();
        });
    });

    function getRoleFromToken(token) {
        try {
            const payload = token.split('.')[1]
                .replace(/-/g, '+').replace(/_/g, '/');
            return JSON.parse(atob(payload)).role;
        } catch (e) {
            return null;
        }
    }

    async function sendAuth(path, email, password) {
        const response = await fetch(AUTH_API + path,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            }
        );

        const data = await response.json().catch(function () {
            return {};
        });

        if (!response.ok) {
            throw new Error(data.message || 'Ошибка сервера, попробуйте позже');
        }
        return data;
    }

    async function login(email, password) {
        const data = await sendAuth('/login', email, password);

        /*сщраняем jwt*/
        localStorage.setItem('token', data.token);

        if (getRoleFromToken(data.token) === 'ORGANIZER') {
            window.location.href = 'admin.html';
        } else {
            window.location.href = 'index.html';
        }
    }

    authButton.addEventListener('click', async function (event) {
        event.preventDefault();

        const email = fieldLogin.value.trim();
        const password = fieldPassword.value.trim();

        if (email === '' || password === '') {
            if (email === '') {
                fieldLogin.parentElement.classList.add('input-error');
                fieldLogin.placeholder = 'Обязательное поле';
            }
            if (password === '') {
                fieldPassword.parentElement.classList.add('input-error');
                fieldPassword.placeholder = 'Обязательное поле';
            }
            return;
        }

        try {
            if (authMode === 'register') {
                await sendAuth('/register', email, password);
            }

            await login(email, password);
        } catch (error) {
            showError(
                error instanceof TypeError
                    ? 'Нет связи с сервером'
                    : error.message
            );
            authButton.innerHTML = buttonHtml;
            authButton.style.pointerEvents = '';
        }
    });
}




// ОКНО РЕДАКТИРОВАНИЯ ПРОФИЛЯ
let currentProfile = null;
=======
// ВХОД ЧЕРЕЗ ЕДИНУЮ АВТОРИЗАЦИЮ ТПУ

const authButton = document.querySelector('.btn-login');

if (authButton) {
    authButton.addEventListener('click', function (event) {
        event.preventDefault();

        window.location.href = 'https://voltpu.ru/api/auth/tpu';
    });
}

// СПРАВОЧНИК ШКОЛ ТПУ
const TPU_SCHOOLS = {
    '0': 'Инженерная школа ядерных технологий',
    '1': 'Инженерная школа неразрушающего контроля и безопасности',
    '2': 'Инженерная школа природных ресурсов',
    '3': 'Школа инженерного предпринимательства',
    '4': 'Инженерная школа новых производственных технологий',
    '5': 'Инженерная школа энергетики',
    '6': 'Инженерная школа «Интеллектуальные энергетические системы»',
    '8': 'Инженерная школа информационных технологий и робототехники',
    '9': 'Исследовательская школа химических и биомедицинских технологий',
    '12': 'Школа общественных наук'
};

// СПРАВОЧНИК НАПРАВЛЕНИЙ БАКАЛАВРИАТА
// Включены только соответствия, которые удалось проверить.

const TPU_DIRECTIONS = {
    // ИШИТР
    '8В': {
        schoolId: '8',
        code: '09.03.01',
        name: 'Информатика и вычислительная техника'
    },
    '8К': {
        schoolId: '8',
        code: '09.03.04',
        name: 'Программная инженерия'
    },
    '8Д': {
        schoolId: '8',
        code: '09.03.03',
        name: 'Прикладная информатика'
    },
    '8И': {
        schoolId: '8',
        code: '09.03.02',
        name: 'Информационные системы и технологии'
    },
    '8Е': {
        schoolId: '8',
        code: '15.03.06',
        name: 'Мехатроника и робототехника'
    },

    // ИШНКБ
    '1А': {
        schoolId: '1',
        code: '11.03.04',
        name: 'Электроника и наноэлектроника'
    },

    // ИШПР
    '2Б': {
        schoolId: '2',
        code: '21.03.01',
        name: 'Нефтегазовое дело'
    },
    '2Г': {
        schoolId: '2',
        code: '05.03.06',
        name: 'Экология и природопользование'
    },

    // ИШНПТ
    '4А': {
        schoolId: '4',
        code: '15.03.01',
        name: 'Машиностроение'
    },
    '4В': {
        schoolId: '4',
        code: '12.03.02',
        name: 'Оптотехника'
    },

    // ИШЭ
    '5А': {
        schoolId: '5',
        code: '13.03.02',
        name: 'Электроэнергетика и электротехника'
    }
};


// ПРОВЕРКА НОМЕРА ГРУППЫ БАКАЛАВРИАТА

function parseTpuGroup(rawGroup) {
    const group = rawGroup.trim().toUpperCase();

    // Учитываем префиксы заочной и очно-заочной форм.
    const normalized = group.replace(/^(З-|О-)/, '');

    // Обычный формат: 8В61, 4А34, 5А74 и т. п.
    const match = normalized.match(/^([0-9])([А-ЯЁ])([0-9])([0-9])$/);

    if (!match) {
        return {
            valid: false,
            error: 'Некорректный формат группы бакалавриата'
        };
    }

    const [, schoolId, directionLetter, admissionYear, groupNumber] = match;

    const directionKey = `${schoolId}${directionLetter}`;
    const direction = TPU_DIRECTIONS[directionKey];
    const school = TPU_SCHOOLS[schoolId];

    if (!school) {
        return {
            valid: false,
            error: 'Школа не найдена'
        };
    }

    if (!direction) {
        return {
            valid: false,
            error: 'Направление не найдено в справочнике'
        };
    }

    return {
        valid: true,
        group,
        schoolId,
        school,
        directionKey,
        direction: direction.name,
        directionCode: direction.code,
        level: 'Бакалавриат',
        admissionYear,
        groupNumber
    };
}

const schoolInput = document.getElementById('pfSchool');
const degreeInput = document.getElementById('pfDegree');
const groupInput = document.getElementById('pfGroup');
const groupList = document.getElementById('groupList');

function updateGroupList() {
    if (!schoolInput || !degreeInput || !groupInput || !groupList) return;

    const search = groupInput.value.trim().toUpperCase();
    const selectedSchool = schoolInput.value.trim();
    const selectedDegree = degreeInput.value.trim();

    groupList.innerHTML = '';

    if (!selectedSchool || selectedDegree !== 'Бакалавриат') return;

    Object.entries(TPU_DIRECTIONS).forEach(([prefix, direction]) => {
        const school = TPU_SCHOOLS[direction.schoolId];

        if (!selectedSchool.includes(school)) return;

        if (
            search &&
            !prefix.includes(search) &&
            !search.startsWith(prefix) &&
            !direction.name.toUpperCase().includes(search)
        ) {
            return;
        }

        const option = document.createElement('option');
        option.value = prefix;
        option.label = `${direction.code} — ${direction.name}`;

        groupList.appendChild(option);
    });
}

schoolInput?.addEventListener('change', () => {
    groupInput.value = '';
    document.getElementById('pfDirection').value = '';
    updateGroupList();
});

degreeInput?.addEventListener('change', () => {
    groupInput.value = '';
    document.getElementById('pfDirection').value = '';
    updateGroupList();
});

groupInput?.addEventListener('input', () => {
    updateGroupList();

    const group = parseTpuGroup(groupInput.value);

    document.getElementById('pfDirection').value =
        group.valid ? group.direction : '';
});

// ОКНО РЕДАКТИРОВАНИЯ ПРОФИЛЯ
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f

function formatDate(iso) {
    if (!iso) return '—';
    const [y, m, d] = iso.split('-');
    return `${d}.${m}.${y}`;
}


function fillProfile(p) {
    currentProfile = p;

    const set = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.textContent = value || '—';
    };

    set('profileName', `${p.name || ''} ${p.surname || ''}`.trim());
    set('profileRegDate', formatDate(p.registeredDate));
    set('profileBirth', formatDate(p.birthDate));
    set('profileEmail', p.email);
    set('profilePhone', p.phoneNumber);
    set('profileLevel', p.degree);
    set('profileSchool', p.school);
    set('profileGroup', p.groupUser);
    set('profileDirection', p.direction);

    const cardAvatar = document.querySelector('.profile-avatar');
    if (cardAvatar && p.photoPath) {
        cardAvatar.style.backgroundImage = `url(https://voltpu.ru/${p.photoPath})`;
    }
}

function fillProfileForm(p) {
    if (!p) return;

    const val = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.value = value || '';
    };

    val('pfName', p.name);
    val('pfSurname', p.surname);
    val('pfRegDate', p.registeredDate);
    val('pfBirth', p.birthDate);
    val('pfEmail', p.email);
    val('pfPhone', p.phoneNumber);
    val('pfSchool', p.school);
    val('pfDegree', p.degree);
    val('pfGroup', p.groupUser);
    val('pfDirection', p.direction);

    const avatar = document.getElementById('pfAvatar');
    if (avatar) {
        avatar.style.backgroundImage = p.photoPath
            ? `url(https://voltpu.ru/${p.photoPath})`
            : '';
    }

    const photoInput = document.getElementById('pfPhotoInput');
    if (photoInput) photoInput.value = '';
}

const profileModal = document.querySelector('#profileModal');
const profileEditBtn = document.querySelector('.profile-edit');
const profileModalClose = document.querySelector('#profileModalClose');
const profileForm = document.querySelector('#profileForm');
const pfPhotoBtn = document.querySelector('#pfPhotoBtn');
const pfPhotoInput = document.querySelector('#pfPhotoInput');
const pfAvatar = document.querySelector('#pfAvatar');
<<<<<<< HEAD
=======
const profileSaveBtn = document.querySelector('#profileSaveBtn');
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f


function collectProfileData() {
    const get = id => document.getElementById(id).value.trim();
    return {
        name: get('pfName'),
        surname: get('pfSurname'),
        phoneNumber: get('pfPhone'),
        school: get('pfSchool'),
        degree: get('pfDegree'),
        groupUser: get('pfGroup'),
        direction: get('pfDirection'),
        birthDate: get('pfBirth')
    };
}


function hasProfileChanges() {
    if (pfPhotoInput.files[0]) return true;

    const data = collectProfileData();
    const saved = currentProfile || {};

    return Object.keys(data).some(key => (data[key] || '') !== (saved[key] || ''));
}


async function saveProfile() {
<<<<<<< HEAD
    const token = localStorage.getItem('token');
    if (!token) {
        alert('Для сохранения необходимо авторизоваться!');
=======
    const groupInput = document.getElementById('pfGroup');
    const directionInput = document.getElementById('pfDirection');

    const group = parseTpuGroup(groupInput.value);

    // Сначала проверяем корректность группы
    if (!group.valid) {
        alert(group.error || 'Введите корректную группу');
        return false;
    }

    const selectedSchool = document.getElementById('pfSchool').value;
    const selectedDegree = document.getElementById('pfDegree').value;

    const selectedSchoolId = Object.entries(TPU_SCHOOLS)
        .find(([, schoolName]) => selectedSchool.includes(schoolName))?.[0];

    // Проверяем соответствие школы и уровня образования
    if (
        group.schoolId !== selectedSchoolId ||
        group.level !== selectedDegree
    ) {
        alert('Группа не соответствует выбранной школе или уровню образования');
        return false;
    }

    // Заполняем направление по проверенному справочнику
    directionInput.value = group.direction;

    await authCheckPromise;

    if (authStatus === 'unauthenticated') {
        window.location.href = 'https://voltpu.ru/api/auth/tpu';
        return;
    }

    if (authStatus === 'error') {
        alert('Не удалось проверить авторизацию. Попробуйте позже.');
        return;
    }
    if (!authState) {
        alert('Для сохранения необходимо авторизоваться!');
        window.location.href = 'https://voltpu.ru/api/auth/tpu';
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
        return false;
    }

    const formData = new FormData();
    Object.entries(collectProfileData()).forEach(([key, value]) => {
<<<<<<< HEAD
        if (key === 'birthDate' && !value) return;   
=======
        if (key === 'birthDate' && !value) return;
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
        formData.append(key, value);
    });

    const photo = pfPhotoInput.files[0];
    if (photo) formData.append('photo', photo);

    try {
        const response = await fetch(`${AUTH_API}/me`, {
            method: 'PATCH',
<<<<<<< HEAD
            headers: { 'Authorization': `Bearer ${token}` },
=======
            credentials: 'include',
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
            body: formData
        });

        if (response.status === 401 || response.status === 403) {
            throw new Error('Сессия истекла. Войдите в аккаунт заново.');
        }

        if (!response.ok) {
            const err = await response.json().catch(() => null);
            throw new Error(err?.message || 'Не удалось сохранить профиль');
        }

<<<<<<< HEAD
        fillProfile(await response.json());   
=======
        fillProfile(await response.json());
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
        return true;

    } catch (error) {
        console.error(error);
        alert(error.message);
        return false;
    }
}

<<<<<<< HEAD
=======

>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
if (profileModal && profileEditBtn) {
    let isClosing = false;

    function openProfileModal() {
        if (!currentProfile) {
            alert('Не удалось загрузить профиль. Войдите в аккаунт заново.');
            return;
        }
<<<<<<< HEAD
=======

>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
        fillProfileForm(currentProfile);
        profileModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

<<<<<<< HEAD
    
    async function closeProfileModal() {
=======
    // Закрытие без сохранения изменений
    function closeProfileModal() {
        if (isClosing) return;

        profileModal.classList.remove('active');
        document.body.style.overflow = '';

        // Возвращаем исходные данные профиля
        fillProfileForm(currentProfile);
    }

    profileEditBtn.addEventListener('click', openProfileModal);

    // Крестик
    profileModalClose?.addEventListener('click', closeProfileModal);

    // Клик по затемнённому фону
    profileModal.addEventListener('click', function (e) {
        if (e.target === profileModal) {
            closeProfileModal();
        }
    });

    // Закрытие клавишей Escape
    document.addEventListener('keydown', function (e) {
        if (
            e.key === 'Escape' &&
            profileModal.classList.contains('active')
        ) {
            closeProfileModal();
        }
    });

    // Сохранение только по кнопке сохранения
    profileForm?.addEventListener('submit', async function (e) {
        e.preventDefault();

>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
        if (isClosing) return;
        isClosing = true;

        try {
            if (hasProfileChanges()) {
                const saved = await saveProfile();
<<<<<<< HEAD
                if (!saved) return;   
            }
            profileModal.classList.remove('active');
            document.body.style.overflow = '';
        } finally {
            isClosing = false;
        }
    }

    profileEditBtn.addEventListener('click', openProfileModal);
    profileModalClose?.addEventListener('click', closeProfileModal);

    profileModal.addEventListener('click', function (e) {
        if (e.target === profileModal) closeProfileModal();
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && profileModal.classList.contains('active')) {
            closeProfileModal();
        }
    });


    profileForm?.addEventListener('submit', function (e) {
        e.preventDefault();
        closeProfileModal();
    });

    // выбор фото 
=======

                if (!saved) return;
            }

            profileModal.classList.remove('active');
            document.body.style.overflow = '';

        } finally {
            isClosing = false;
        }
    });

    // Выбор фотографии
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
    pfPhotoBtn?.addEventListener('click', () => pfPhotoInput.click());

    pfPhotoInput?.addEventListener('change', () => {
        const file = pfPhotoInput.files[0];
<<<<<<< HEAD
        if (file && pfAvatar) {
            pfAvatar.style.backgroundImage = `url(${URL.createObjectURL(file)})`;
=======

        if (file && pfAvatar) {
            pfAvatar.style.backgroundImage =
                `url(${URL.createObjectURL(file)})`;
>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
        }
    });
}


// ВЫХОД ИЗ АККАУНТА
<<<<<<< HEAD
document.querySelectorAll('#logoutBtn, .profile-logout').forEach(function (btn) {
    btn.addEventListener('click', function () {
        if (!confirm('Выйти из аккаунта?')) return;

        localStorage.removeItem('token');   
        window.location.href = 'index.html';
    });
});


=======

document.querySelectorAll('.lk-banner-exit').forEach(function (btn) {
    btn.addEventListener('click', async function (event) {
        event.preventDefault();

        if (!confirm('Выйти из аккаунта?')) return;

        btn.disabled = true;

        try {
            const response = await fetch('https://voltpu.ru/api/auth/logout', {
                method: 'POST',
                credentials: 'include'
            });

            if (!response.ok) {
                throw new Error(`Ошибка выхода: ${response.status}`);
            }

            authState = false;
            window.location.href = 'index.html';

        } catch (error) {
            console.error('Ошибка выхода:', error);
            alert('Не удалось выйти из аккаунта. Попробуйте ещё раз.');
            btn.disabled = false;
        }
    });
});

>>>>>>> cb8769bccc421610af853bbe1b35c24107a1ae3f
