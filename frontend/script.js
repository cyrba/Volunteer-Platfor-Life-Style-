//ШАПКА САЙТА
const header = document.querySelector('header');

if (header) {
    window.addEventListener('scroll', function () {
        header.classList.toggle('scrolled', window.scrollY > 50);
    });
}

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

//Открытие модального окна (формы создвния мероприятий)
if (createButton && modal && modalWindow) {
    createButton.addEventListener('click', function () {
        modal.classList.add('active');
        modalWindow.classList.add('active');
    });
}

//Получение формы
const eventForm = document.querySelector('#eventForm');

if (eventForm) {
    eventForm.addEventListener('submit', async function (event) {
        event.preventDefault();
        //Получаем значения из полей даты и времени
        const date = document.querySelector('#date').value;
        const time = document.querySelector('#time').value;

        document.querySelector('#dateTime').value = `${date}T${time}`;
        //сбор данных формы
        const formData = new FormData(eventForm);

        try {
            //Отправка данных на сервер
            console.log('Данные формы:');
            for (const [key, value] of formData.entries()) {
                console.log(key, value);
            }
            const response = await fetch('http://localhost:8080/api/events', {
                method: 'POST',
                body: formData
            });
            //Проверка ответа сервера
            if (!response.ok) {
                const errorText = await response.text();
                console.log('Ответ сервера:', response.status, errorText);
                throw new Error(errorText);
            }
            //Преобразуем JSON-ответ сервера в JavaScript-объект
            const data = await response.json();
            //Добавление новой карточки
            console.log('Мероприятие создано:', data);

            addEventCard(data);
            console.log('Дата из базы:', data.dateTime);
            modal.classList.remove('active');
            modalWindow.classList.remove('active');

            eventForm.reset();
            previewPhoto.src = 'images/img_0.svg';
            previewDate.textContent = 'дд.мм.гггг';

            alert('Мероприятие успешно создано!');

        } catch (error) {
            console.error('Ошибка:', error);
            alert('Не удалось создать мероприятие. Проверь консоль.');
        }
    });
}

// ЗАКРЫТИЕ ФОРМЫ НА КРЕСТИК
const closeButton = document.querySelector('.modal-close');

if (closeButton && modal && modalWindow) {
    closeButton.addEventListener('click', function () {
        //Закрытие и очистка формы
        modal.classList.remove('active');
        modalWindow.classList.remove('active');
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
        previewDate.textContent = '15.10';
    }
}

if (dateInput) {
    dateInput.addEventListener('input', updatePreviewDate);
    dateInput.addEventListener('change', updatePreviewDate);
}

if (dateInput && previewDate) {
    dateInput.addEventListener('input', function () {
        if (this.value) {
            const parts = this.value.split('-');
            previewDate.textContent = `${parts[2]}.${parts[1]}.${parts[0]}`;
        } else {
            previewDate.textContent = '';
        }
    });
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
function addEventCard(data) {
    // Создаём карточку
    const card = document.createElement('div');
    card.className = 'event-card2';

    // Блок фотографии
    const imageWrap = document.createElement('div');
    imageWrap.className = 'card-image-wrap';

    const image = document.createElement('img');
    image.className = 'png2';
    image.src = data.photoPath
        ? `http://localhost:8080/${data.photoPath}`
        : 'images/img_0.svg';
    image.alt = data.title;

    imageWrap.append(image);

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
    button.textContent = 'Подробнее';

    // Собираем содержимое
    content.append(dateLabel, title, description, separator, geo, button);

    // Собираем карточку
    card.append(imageWrap, content);

    eventsGrid.prepend(card);
    truncateDescription(description, data.description || '', 2);
}

// ЗАГРУЗКА МЕРОПРИЯТИЙ ИЗ БАЗЫ ДАННЫХ

async function loadEvents() {
    if (!eventsGrid) return;

    try {
        const response = await fetch('http://localhost:8080/api/events');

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