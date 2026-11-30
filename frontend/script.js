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

//ШАПКА САЙТА

const header = document.querySelector('header');

if (header) {
    window.addEventListener('scroll', function () {
        header.classList.toggle('scrolled', window.scrollY > 50);
    });
}


// ПРОВЕРКА АВТОРИЗАЦИИ ЧЕРЕЗ COOKIE
const AUTH_API = 'https://voltpu.ru/api/auth';

// СТАНДАРТНЫЕ УВЕДОМЛЕНИЯ БРАУЗЕРА
async function showNotification(message) {
    if (!('Notification' in window)) {
        alert(message);
        return;
    }

    if (Notification.permission === 'granted') {
        new Notification('Волонтёры ТПУ', {
            body: message
        });
        return;
    }

    if (Notification.permission === 'denied') {
        alert(message);
        return;
    }

    const permission = await Notification.requestPermission();

    if (permission === 'granted') {
        new Notification('Волонтёры ТПУ', {
            body: message
        });
    } else {
        alert(message);
    }
}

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
        return false;
    }
}

const authCheckPromise = checkAuth();

// Обновление кнопок после проверки авторизации
async function updateAuthInterface() {
    await authCheckPromise;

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

    const totalCards = myEventsTrack.querySelectorAll('.event-card2').length;
    const totalPages = Math.ceil(totalCards / 4);

    myEventsPage = Math.min(
        myEventsPage,
        Math.max(0, totalPages - 1)
    );

    const pageWidth = 4 * (260 + 10);

    myEventsTrack.style.transform =
        `translateX(-${myEventsPage * pageWidth}px)`;

    myEventsPrev.disabled = myEventsPage === 0;
    myEventsNext.disabled = myEventsPage >= totalPages - 1;
}

if (myEventsPrev && myEventsNext) {

    myEventsPrev.addEventListener('click', function () {
        if (myEventsPage > 0) {
            myEventsPage--;
            updateMyEventsSlider();
        }
    });

    myEventsNext.addEventListener('click', function () {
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
let currentViewedEventData = null;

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
        const trackWidth = scaleMarker.parentElement.clientWidth;
        const markerWidth = scaleMarker.offsetWidth;

        const markerPosition =
            markerWidth / 2 +
            (trackWidth - markerWidth) * (progress / 100);

        scaleMarker.style.left = `${markerPosition}px`;
        scaleMarker.style.transform = 'translate(-50%, -50%)';
    }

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
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 4);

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
}

// Получаем мероприятия, на которые записан пользователь
async function loadJoinedEvents() {

    const myEventsTrack = document.querySelector('#myEventsTrack');

    await authCheckPromise;

    if (!authState) {
        joinedEventIds = new Set();

        if (myEventsTrack) {
            myEventsTrack.innerHTML = `
                <p class="my-events-empty">
                    Вы пока не записаны ни на одно мероприятие.
                </p>
            `;

            myEventsTrack.style.transform = 'translateX(0)';

            myEventsPrev?.classList.add('my-events-arrow-hidden');
            myEventsNext?.classList.add('my-events-arrow-hidden');
        }

        return;
    }

    try {
        const profile = currentProfile;
        if (!profile) return;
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

        joinedEventIds = new Set(
            myEvents.map(event => Number(event.id))
        );

        // Отображаем мероприятия в личном кабинете
        if (myEventsTrack) {
            myEventsTrack.innerHTML = '';

            const myEventsWrapper = document.querySelector('.my-events-wrapper');

            if (myEvents.length === 0) {
                myEventsTrack.style.transform = 'translateX(0)';

                myEventsTrack.innerHTML = `
            <p class="my-events-empty">
                Вы пока не записаны ни на одно мероприятие.
            </p>
        `;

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

// Обновляем текст кнопки
function updateJoinButton(eventId) {
    if (!joinEventBtn || !currentViewedEventData) return;

    const isJoined = joinedEventIds.has(Number(eventId));
    const timeStatus = getEventTimeStatus(currentViewedEventData);

    const eventStarted =
        timeStatus.started ||
        currentViewedEventData.status === 'STARTED' ||
        currentViewedEventData.status === 'COMPLETED';

    if (eventStarted) {
        joinEventBtn.textContent = isJoined
            ? 'Отмена записи закрыта'
            : 'Запись закрыта';

        joinEventBtn.disabled = true;
        joinEventBtn.classList.add('join-event-disabled');
        return;
    }

    joinEventBtn.textContent = isJoined
        ? 'Отменить запись'
        : 'Записаться';

    joinEventBtn.disabled = false;
    joinEventBtn.classList.remove('join-event-disabled');
}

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

// ЗАПИСЬ ИЛИ ОТМЕНА ЗАПИСИ НА МЕРОПРИЯТИЕ
// ЗАПИСЬ ИЛИ ОТМЕНА ЗАПИСИ НА МЕРОПРИЯТИЕ

if (joinEventBtn) {
    joinEventBtn.addEventListener('click', async function () {

        await authCheckPromise;

        if (!authState) {
            alert('Для записи на мероприятие необходимо авторизоваться!');
            window.location.href = 'https://voltpu.ru/api/auth/tpu';
            return;
        }

        if (!currentViewedEventId || !currentViewedEventData) return;

        const isJoined = joinedEventIds.has(Number(currentViewedEventId));
        const timeStatus = getEventTimeStatus(currentViewedEventData);

        if (
            timeStatus.started ||
            timeStatus.ended ||
            currentViewedEventData.status === 'STARTED' ||
            currentViewedEventData.status === 'COMPLETED'
        ) {
            updateJoinButton(currentViewedEventId);

            await showNotification(
                'Мероприятие уже началось. Запись и отмена записи закрыты.'
            );

            return;
        }

        try {
            joinEventBtn.disabled = true;

            const response = await fetch(
                `https://voltpu.ru/api/events/${currentViewedEventId}/join`,
                {
                    method: isJoined ? 'DELETE' : 'POST',
                    credentials: 'include'
                }
            );

            if (!response.ok) {
                let errorMessage = 'Не удалось изменить запись';

                try {
                    const errorData = await response.json();
                    errorMessage = errorData.message || errorMessage;
                } catch (error) {
                    // Сервер не вернул JSON
                }

                await showNotification(errorMessage);

                await checkAuth();
                await loadJoinedEvents();
                updateJoinButton(currentViewedEventId);

                return;
            }

            await checkAuth();
            await loadJoinedEvents();

            await showNotification(
                isJoined
                    ? 'Вы отменили запись на мероприятие.'
                    : 'Вы успешно записались на мероприятие!'
            );

            updateJoinButton(currentViewedEventId);

        } catch (error) {
            console.error('Ошибка записи на мероприятие:', error);

            await showNotification(
                'Не удалось связаться с сервером. Попробуйте позже.'
            );

        } finally {
            updateJoinButton(currentViewedEventId);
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

        previewPhoto.src = 'images/img_0.svg';
        previewDate.textContent = 'дд.мм.гггг';

        modalTitle.textContent = 'Добавить мероприятие';
        modalSubmitText.textContent = 'Создать мероприятие';
        modalSubmitIcon.style.display = '';

        modal.classList.add('active');
        modalWindow.classList.add('active');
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

        const response = await fetch(
            `https://voltpu.ru/api/events/${editingEventId}/participants`,
            {
                method: 'GET',
                credentials: 'include'
            }
        );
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

        const response = await fetch(
            `https://voltpu.ru/api/events/${editingEventId}/participants/${userId}`,
            {
                method: 'DELETE',
                credentials: 'include'
            }
        );

        if (!response.ok) {
            const errorText = await response.text();

            console.error('Ответ сервера при удалении:', response.status, errorText);

            throw new Error('Не удалось удалить мероприятие');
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
            await authCheckPromise;

            if (!authState) {
                alert('Необходимо авторизоваться!');
                window.location.href = 'https://voltpu.ru/api/auth/tpu';
                return;
            }

            const response = await fetch(
                `https://voltpu.ru/api/events/${editingEventId}`,
                {
                    method: 'DELETE',
                    credentials: 'include'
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

            // Сбрасываем форму
            eventForm.reset();

            // Сбрасываем режим редактирования
            editingEventId = null;
            editingCard = null;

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

        const durationInput = document.querySelector('#durationHours');
        const duration = Number(durationInput.value);

        if (!duration || duration < 0.5 || duration > 200) {
            alert('Укажи длительность от 0.5 до 200 часов');
            durationInput.focus();
            return;
        }

        const isEditing = editingEventId !== null;
        const photoInput = document.querySelector('#photo');

        if (!isEditing && photoInput.files.length === 0) {
            alert('Пожалуйста, добавьте фотографию мероприятия!');
            photoInput.focus();
            return;
        }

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

        try {
            // Собираем данные формы
            const formData = new FormData(eventForm);
            const photoFile = photoInput.files[0];

            // Сжимаем фотографию, если она выбрана
            if (photoFile) {
                const compressedPhoto = await compressPhoto(photoFile);
                formData.set('photo', compressedPhoto, compressedPhoto.name);
            }

            formData.set('durationHours', duration);

            await authCheckPromise;

            if (!authState) {
                alert('Необходимо авторизоваться!');
                window.location.href = 'https://voltpu.ru/api/auth/tpu';
                return;
            }

            const url = isEditing
                ? `https://voltpu.ru/api/events/${editingEventId}`
                : 'https://voltpu.ru/api/events';

            const response = await fetch(url, {
                method: isEditing ? 'PATCH' : 'POST',
                credentials: 'include',
                body: formData
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(errorText || 'Не удалось сохранить мероприятие');
            }

            const data = await response.json();

            if (isEditing) {
                // addEventCard сама заменит редактируемую карточку
                addEventCard(data);
                alert('Изменения успешно сохранены!');
            } else {
                addEventCard(data);
                alert('Мероприятие успешно создано!');
            }

            modal.classList.remove('active');
            modalWindow.classList.remove('active');

            eventForm.reset();

            previewPhoto.src = 'images/img_0.svg';
            previewDate.textContent = 'дд.мм.гггг';

            editingEventId = null;
            editingCard = null;

            modalTitle.textContent = 'Добавить мероприятие';
            modalSubmitText.textContent = 'Создать мероприятие';
            modalSubmitIcon.style.display = '';

        } catch (error) {
            console.error('Ошибка сохранения мероприятия:', error);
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
        eventForm.reset();

        // Сбрасываем фотографию и дату в предпросмотре
        previewPhoto.src = 'images/img_0.svg';
        previewDate.textContent = 'дд.мм.гггг';

        // Сбрасываем текст предпросмотра
        previewTitle.textContent = 'Название мероприятия';
        previewDescription.textContent = 'Описание мероприятия';
        previewLocation.textContent = 'Адрес мероприятия';

        // Сбрасываем режим редактирования
        editingEventId = null;
        editingCard = null;

        // Возвращаем исходный вид формы
        modalTitle.textContent = 'Добавить мероприятие';
        modalSubmitText.textContent = 'Создать мероприятие';
        modalSubmitIcon.style.display = '';

        deleteEventBtn.style.display = 'none';
    });
}

//ЗАГРУЗКА ФОТОГРАФИИ

const photoInput = document.querySelector('#photo');
const previewPhoto = document.querySelector('#previewPhoto');

// ОБНОВЛЕНИЕ ДАТЫ В ПРЕДПРОСМОТРЕ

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


if (photoInput && previewPhoto) {
    photoInput.addEventListener('change', function () {
        const file = this.files[0];

        if (file) {
            previewPhoto.src = URL.createObjectURL(file);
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

    // Кнопка карточки
    const button = document.createElement('button');
    button.className = 'card-btn';
    button.type = 'button';

    if (target?.id === 'myEventsTrack') {
        // Надпись всегда одинаковая
        button.textContent = 'Отменить запись';

        const timeStatus = getEventTimeStatus(data);

        const eventStarted =
            timeStatus.started ||
            data.status === 'STARTED' ||
            data.status === 'COMPLETED';

        if (eventStarted) {
            button.disabled = true;
            button.classList.add('join-event-disabled');
        } else {
            button.addEventListener('click', async function () {
                await openEventView(data);

                if (joinEventBtn && !joinEventBtn.disabled) {
                    joinEventBtn.click();
                }
            });
        }

    } else {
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

// ОТКРЫТИЕ ОКНА ПРОСМОТРА МЕРОПРИЯТИЯ
async function openEventView(data) {
    if (!data) return;

    currentViewedEventId = data.id;
    currentViewedEventData = data;

    if (viewTitle) viewTitle.textContent = data.title || '';
    if (viewDescription) viewDescription.textContent = data.description || '';
    if (viewLocation) viewLocation.textContent = data.location || '';

    if (viewDate && data.dateTime) {
        const [year, month, day] = data.dateTime.split('T')[0].split('-');
        viewDate.textContent = `${day}.${month}.${year}`;
    }

    if (viewTime && data.dateTime) {
        const time = data.dateTime.split('T')[1];
        viewTime.textContent = time ? time.slice(0, 5) : '';
    }

    if (viewPhoto) {
        viewPhoto.src = data.photoPath
            ? `https://voltpu.ru/${data.photoPath}`
            : 'images/img_0.svg';
    }

    loadViewParticipantsCount(data);

    await loadJoinedEvents();

    updateJoinButton(currentViewedEventId);

    viewEventModal?.classList.add('active');
    viewEventWindow?.classList.add('active');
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
        const response = await fetch('https://voltpu.ru/api/events', {
            method: 'GET',
            credentials: 'include'
        });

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
loadMainEvents();
// ЗАГРУЗКА МЕРОПРИЯТИЙ ИЗ БАЗЫ ДАННЫХ

async function loadEvents() {
    if (!eventsGrid) return;

    try {
        const response = await fetch('https://voltpu.ru/api/events', {
            method: 'GET',
            credentials: 'include'
        });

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

/*ГЛАЗ чтобы сохранить стиль и сделать красиво*/
const eyeIcon = document.querySelector('.field-eye');
const passField = document.getElementById('password-input');
if (eyeIcon && passField) {
    eyeIcon.addEventListener('click', function () {
        passField.type = passField.type === 'password' ? 'text' : 'password';


    });
}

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
const profileSaveBtn = document.querySelector('#profileSaveBtn');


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
        return false;
    }

    const formData = new FormData();
    Object.entries(collectProfileData()).forEach(([key, value]) => {
        if (key === 'birthDate' && !value) return;
        formData.append(key, value);
    });

    const photo = pfPhotoInput.files[0];
    if (photo) formData.append('photo', photo);

    try {
        const response = await fetch(`${AUTH_API}/me`, {
            method: 'PATCH',
            credentials: 'include',
            body: formData
        });

        if (response.status === 401 || response.status === 403) {
            throw new Error('Сессия истекла. Войдите в аккаунт заново.');
        }

        if (!response.ok) {
            const err = await response.json().catch(() => null);
            throw new Error(err?.message || 'Не удалось сохранить профиль');
        }

        fillProfile(await response.json());
        return true;

    } catch (error) {
        console.error(error);
        alert(error.message);
        return false;
    }
}


if (profileModal && profileEditBtn) {
    let isClosing = false;

    function openProfileModal() {
        if (!currentProfile) {
            alert('Не удалось загрузить профиль. Войдите в аккаунт заново.');
            return;
        }

        fillProfileForm(currentProfile);
        profileModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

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

        if (isClosing) return;
        isClosing = true;

        try {
            if (hasProfileChanges()) {
                const saved = await saveProfile();

                if (!saved) return;
            }

            profileModal.classList.remove('active');
            document.body.style.overflow = '';

        } finally {
            isClosing = false;
        }
    });

    // Выбор фотографии
    pfPhotoBtn?.addEventListener('click', () => pfPhotoInput.click());

    pfPhotoInput?.addEventListener('change', () => {
        const file = pfPhotoInput.files[0];

        if (file && pfAvatar) {
            pfAvatar.style.backgroundImage =
                `url(${URL.createObjectURL(file)})`;
        }
    });
}


// ВЫХОД ИЗ АККАУНТА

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

