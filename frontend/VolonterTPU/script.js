const header = document.querySelector('header');

window.addEventListener('scroll', function () {
    if (window.scrollY > 50) {
        header.classList.add('scrolled');
    } else {
        header.classList.remove('scrolled');
    }
});
const eventList = document.querySelector('.event-list');
const eventWrapper = document.querySelector('.event-wrapper');

if (eventList && eventWrapper) {

    // Прокрутка карточек колёсиком мыши
    eventList.addEventListener('wheel', function(event) {
        if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
            event.preventDefault();
            eventList.scrollLeft += event.deltaY*3;
        }
    }, { passive: false });

    // Обновление градиентов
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

