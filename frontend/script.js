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

const createButton = document.querySelector('.create-event-btn');
const modal = document.querySelector('.event-modal-overlay');
const modalWindow = document.querySelector('.event-modal');

createButton.addEventListener('click', function () {
    modal.classList.add('active');
    modalWindow.classList.add('active');
});

const eventForm = document.querySelector('#eventForm');

eventForm.addEventListener('submit', function (event) {
    event.preventDefault();

    const date = document.querySelector('#date').value;
    const time = document.querySelector('#time').value;
    document.querySelector('#dateTime').value = `${date}T${time}`;
    const formData = new FormData(eventForm);

    fetch('/api/events', {
        method: 'POST',
        body: formData
    })
        .then(response => {
            if (!response.ok) {
                throw new Error('Ошибка при создании мероприятия');
            }
            return response.json();
        })
        .then(data => {
            console.log('Мероприятие создано:', data);
            modal.classList.remove('active');
            modalWindow.classList.remove('active');
            eventForm.reset();
        })
        .catch(error => {
            console.error(error);
        });

});

 //ЗАКРЫТИЕ ФОРМЫ НА КРЕСТИК

const closeButton = document.querySelector('.modal-close');

if (closeButton && modal && modalWindow) {
    closeButton.addEventListener('click', function () {
        modal.classList.remove('active');
        modalWindow.classList.remove('active');
    });
}

//ЗАГРУЗКА ФОТОГРАФИИ

const photoInput = document.querySelector('#photo');
const previewPhoto = document.querySelector('#previewPhoto');

photoInput.addEventListener('change', function () {
    const file = this.files[0];

    if (file) {
        previewPhoto.src = URL.createObjectURL(file);
    }
});