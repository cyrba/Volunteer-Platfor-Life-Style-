import { useEffect, useState } from 'react';

import { showNotice } from '../../utils/notify.js';
import { createPortal } from 'react-dom';
import EventGrid from './EventGrid.jsx';
import {
    registerPreloaderTask,
    waitForPageImages,
} from '../../utils/preloader.js';
import { getCurrentProfile } from '../../api/authApi.js';
import { fetchEvents, joinEvent, leaveEvent } from '../../api/eventsApi.js';
import { redirectToLogin } from '../../utils/navigation.js';
import EventDetailsModal from '../../components/events/EventDetailsModal.jsx';
import {
    eventMatchesSearch,
    isEventLocked,
    sortEventsByDateDesc,
} from '../../utils/eventHelpers.js';

const CARDS_PER_PAGE = 8;

function EventsCatalog({ authPromise }) {
    const [events, setEvents] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [profile, setProfile] = useState(null);
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [joining, setJoining] = useState(false);

    useEffect(() => {
        let cancelled = false;

        authPromise?.then(result => {
            if (!cancelled) {
                setProfile(result?.profile ?? null);
            }
        });

        return () => {
            cancelled = true;
        };
    }, [authPromise]);

    useEffect(() => {
        let cancelled = false;

        const task = (async () => {
            try {
                const data = await fetchEvents();

                if (cancelled) return;

                setEvents(Array.isArray(data) ? data : []);

                // Ждём, пока React отобразит карточки мероприятий.
                await new Promise(resolve => {
                    requestAnimationFrame(() => {
                        requestAnimationFrame(resolve);
                    });
                });

                // Ждём загрузку изображений карточек.
                if (!cancelled) {
                    await waitForPageImages();
                }
            } catch (error) {
                console.error('Ошибка загрузки мероприятий:', error);
            }
        })();

        // Регистрируем загрузку для прелоадера.
        registerPreloaderTask(task);

        return () => {
            cancelled = true;
        };
    }, []);

    const filteredEvents = sortEventsByDateDesc(events).filter(event =>
        eventMatchesSearch(event, searchQuery)
    );

    const totalPages = Math.max(
        1,
        Math.ceil(filteredEvents.length / CARDS_PER_PAGE)
    );

    const safeCurrentPage = Math.min(currentPage, totalPages);
    const startIndex = (safeCurrentPage - 1) * CARDS_PER_PAGE;
    const pageEvents = filteredEvents.slice(
        startIndex,
        startIndex + CARDS_PER_PAGE
    );

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    function changePage(page) {
        if (page < 1 || page > totalPages) return;
        setCurrentPage(page);
    }

    function handleSearchChange(event) {
        setSearchQuery(event.target.value);
        setCurrentPage(1);
    }

    function handleSearchSubmit() {
        setCurrentPage(1);
    }

    const isJoined = Boolean(
        selectedEvent &&
        profile?.myEvents?.some(
            item => Number(item.id) === Number(selectedEvent.id)
        )
    );

    const selectedEventLocked = selectedEvent
        ? isEventLocked(selectedEvent)
        : false;

    async function handleToggleJoin() {
        if (!selectedEvent || joining) return;

        if (!profile) {
            showNotice({
    text: 'Для записи на мероприятие необходимо авторизоваться!',
    onClose: () => {
        redirectToLogin({ returnTo: 'lk.html' });
    },
});
            return;
        }

        if (selectedEventLocked) {
            showNotice({
    text: isJoined
        ? 'Нельзя отменить запись: мероприятие уже началось или завершилось.'
        : 'Мероприятие уже началось. Изменить запись больше нельзя.',
});
            return;
        }

        try {
            setJoining(true);

            if (isJoined) {
                await leaveEvent(selectedEvent.id);
            } else {
                await joinEvent(selectedEvent.id);
            }

            const updatedProfile = await getCurrentProfile();

            if (!updatedProfile) {
                setProfile(null);
                showNotice({
                    text: 'Сессия истекла. Войдите в аккаунт заново.',
                    onClose: () => {
                        redirectToLogin({ returnTo: 'lk.html' });
                    },
                });
                return;
            }

            setProfile(updatedProfile);

            const refreshedEvent = updatedProfile.myEvents?.find(
                item => Number(item.id) === Number(selectedEvent.id)
            );

            if (refreshedEvent) {
                setSelectedEvent(refreshedEvent);
            } else {
                setSelectedEvent(previous => (
                    previous
                        ? {
                            ...previous,
                            currentParticipants: Math.max(
                                0,
                                (Number(previous.currentParticipants) || 0) +
                                    (isJoined ? -1 : 1)
                            ),
                        }
                        : previous
                ));
            }

            showNotice({
    text: isJoined
        ? 'Вы отменили запись на мероприятие:'
        : 'Вы успешно записались на мероприятие:',
    eventTitle: selectedEvent.title,
    timeLabel: isJoined ? 'Время отмены' : 'Время записи',
});
        } catch (error) {
            console.error('Ошибка записи на мероприятие:', error);

            if (error?.status === 401) {
                setProfile(null);
                showNotice({
                    text: error.message,
                    onClose: () => {
                        redirectToLogin({ returnTo: 'lk.html' });
                    },
                });
                return;
            }

            showNotice({ text: error.message || 'Не удалось изменить запись.' });
        } finally {
            setJoining(false);
        }
    }

    const pageNumbers = Array.from(
        { length: totalPages },
        (_, index) => index + 1
    );

    return (
        <>
            <div className="all-events">
                <div className="main-events-return">
                    <a className="main-return" href="index.html">
                        Главная
                    </a>
                    <img src="images/palka.svg" alt="Палка" />
                    <p className="events-return">Мероприятия</p>
                </div>

                <h1 className="events-title" id="event-title">
                    Мероприятия для волонтеров
                </h1>

                <div className="events-search">
                    <input
                        type="text"
                        id="searchInput"
                        placeholder="Поиск мероприятия"
                        autoComplete="off"
                        value={searchQuery}
                        onChange={handleSearchChange}
                    />
                    <button
                        type="button"
                        className="search-submit-btn"
                        onClick={handleSearchSubmit}
                    >
                        <img
                            src="images/Lupa.svg"
                            alt="Поиск"
                            className="search-icon"
                        />
                    </button>
                </div>
            </div>

            <EventGrid
                events={pageEvents}
                onOpenEvent={setSelectedEvent}
            />

            <div className="pagination">
                <div className="pagination-controls">
                    <button
                        className="page-arrow"
                        id="prevPage"
                        type="button"
                        onClick={() => changePage(safeCurrentPage - 1)}
                    >
                        <img src="images/left-arrow.svg" alt="Назад" />
                    </button>

                    {pageNumbers.map(page => (
                        <button
                            key={page}
                            className={`page-number ${
                                page === safeCurrentPage ? 'active' : ''
                            }`}
                            data-page={page}
                            type="button"
                            onClick={() => changePage(page)}
                        >
                            {page}
                        </button>
                    ))}

                    <button
                        className="page-arrow"
                        id="nextPage"
                        type="button"
                        onClick={() => changePage(safeCurrentPage + 1)}
                    >
                        <img src="images/right-arrow.svg" alt="Вперёд" />
                    </button>
                </div>
            </div>

            {selectedEvent && createPortal(
                <EventDetailsModal
                    event={selectedEvent}
                    isJoined={isJoined}
                    locked={selectedEventLocked}
                    busy={joining}
                    onClose={() => setSelectedEvent(null)}
                    onToggleJoin={handleToggleJoin}
                />,
                document.body
            )}
        </>
    );
}

export default EventsCatalog;