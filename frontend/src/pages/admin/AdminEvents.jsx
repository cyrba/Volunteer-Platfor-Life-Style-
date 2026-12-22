import { useEffect, useState } from 'react';

import { fetchEvents } from '../../api/eventsApi.js';
import {
    eventMatchesSearch,
    sortEventsByDateDesc,
} from '../../utils/eventHelpers.js';
import EventGrid from '../events/EventGrid.jsx';
import AdminEventModal from './AdminEventModal.jsx';
import {
    registerPreloaderTask,
    waitForPageImages,
} from '../../utils/preloader.js';
import { redirectToHome } from '../../utils/navigation.js';
const CARDS_PER_PAGE = 8;

function AdminEvents({ authPromise }) {
    const [events, setEvents] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingEvent, setEditingEvent] = useState(null);
    const [authStatus, setAuthStatus] = useState('checking');

    useEffect(() => {
        let cancelled = false;

        Promise.resolve(authPromise)
            .then(result => {
                if (cancelled) return;

                if (!result?.profile || !result?.isOrganizer) {
                    redirectToHome();
                    return;
                }

                setAuthStatus('allowed');
            })
            .catch(error => {
                console.error('Ошибка проверки доступа в админку:', error);

                if (!cancelled) {
                    redirectToHome();
                }
            });

        return () => {
            cancelled = true;
        };
    }, [authPromise]);

    useEffect(() => {
        let cancelled = false;

        if (authStatus !== 'allowed') return undefined;

        const task = (async () => {
            try {
                const data = await fetchEvents();

                if (cancelled) return;

                setEvents(Array.isArray(data) ? data : []);

                // Ждём, пока React отобразит карточки.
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

        registerPreloaderTask(task);

        return () => {
            cancelled = true;
        };
    }, [authStatus]);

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

    if (authStatus !== 'allowed') return null;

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

    function openCreateModal() {
        setEditingEvent(null);
        setIsModalOpen(true);
    }

    function openEditModal(event) {
        setEditingEvent(event);
        setIsModalOpen(true);
    }

    function closeModal() {
        setIsModalOpen(false);
        setEditingEvent(null);
    }

    function handleSaved(savedEvent, editedEventId) {
        setEvents(previousEvents => {
            if (editedEventId !== null && editedEventId !== undefined) {
                return previousEvents.map(item => (
                    Number(item.id) === Number(editedEventId)
                        ? {
                            ...item,
                            ...savedEvent,
                            currentParticipants:
                                savedEvent.currentParticipants ??
                                item.currentParticipants ??
                                0,
                        }
                        : item
                ));
            }

            return [
                {
                    currentParticipants: 0,
                    ...savedEvent,
                },
                ...previousEvents,
            ];
        });
    }

    function handleDeleted(eventId) {
        setEvents(previousEvents =>
            previousEvents.filter(
                item => Number(item.id) !== Number(eventId)
            )
        );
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

                <h1 className="events-title">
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
                onEditEvent={openEditModal}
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

                <button
                    className="create-event-btn"
                    type="button"
                    onClick={openCreateModal}
                >
                    <img src="images/plus.svg" alt="Плюс" />
                    <span>Создать мероприятие</span>
                </button>
            </div>

            {isModalOpen && (
                <AdminEventModal
                    event={editingEvent}
                    authPromise={authPromise}
                    onClose={closeModal}
                    onSaved={handleSaved}
                    onDeleted={handleDeleted}
                />
            )}
        </>
    );
}

export default AdminEvents;
