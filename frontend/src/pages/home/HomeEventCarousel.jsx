import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import { getCurrentProfile } from '../../api/authApi.js';
import { showNotice } from '../../utils/notify.js';
import { fetchEvents, joinEvent, leaveEvent } from '../../api/eventsApi.js';
import { redirectToLogin } from '../../utils/navigation.js';
import EventDetailsModal from '../../components/events/EventDetailsModal.jsx';
import {
    formatEventDate,
    getEventImageUrl,
    isEventLocked,
} from '../../utils/eventHelpers.js';
import {
    registerPreloaderTask,
    waitForPageImages,
} from '../../utils/preloader.js';

function HomeEventCard({ event, index = 0, onOpen }) {
    const [loaded, setLoaded] = useState(false);

    return (
        <div
            className="event-card"
            style={{ transform: 'scale(1)', transformOrigin: 'center center' }}
        >
            <img
                className={`png1 ${loaded ? 'loaded' : ''}`}
                src={getEventImageUrl(event.photoPath)}
                alt={event.title || 'Мероприятие'}
                loading={index === 0 ? 'eager' : 'lazy'}
                decoding="async"
                fetchPriority={index === 0 ? 'high' : 'auto'}
                onLoad={() => setLoaded(true)}
            />

            <div className="event-info">
                <p className="event-date">
                    {formatEventDate(event.dateTime)}
                </p>

                <h3>{event.title || ''}</h3>

                <p className="event-description">
                    {event.description || ''}
                </p>

                <div className="event-vector"></div>

                <div className="event-adress">
                    <img src="images/geolock.svg" alt="Геолокация" />
                    <p className="event-adress-text">
                        {event.location || ''}
                    </p>
                </div>

                <button
                    className="event-button"
                    type="button"
                    onClick={() => onOpen(event)}
                >
                    Подробнее
                </button>
            </div>
        </div>
    );
}

function HomeEventCarousel({ authPromise }) {
    const [events, setEvents] = useState([]);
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

                // Ждём отрисовку карточек React.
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
                console.error(
                    'Ошибка загрузки мероприятий на главной:',
                    error
                );
            }
        })();

        registerPreloaderTask(task);

        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        const list = document.getElementById('mainEventList');
        const wrapper = document.querySelector('.event-wrapper');

        if (!list || !wrapper) return undefined;

        function handleWheel(event) {
            if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
                event.preventDefault();
                list.scrollLeft += event.deltaY * 3;
            }
        }

        function updateGradient() {
            const atStart = list.scrollLeft <= 2;
            const atEnd =
                list.scrollLeft + list.clientWidth >=
                list.scrollWidth - 2;

            wrapper.classList.toggle('scrolled', !atStart);
            wrapper.classList.toggle('at-end', atEnd);
        }

        list.addEventListener('wheel', handleWheel, { passive: false });
        list.addEventListener('scroll', updateGradient);
        window.addEventListener('resize', updateGradient);

        updateGradient();

        return () => {
            list.removeEventListener('wheel', handleWheel);
            list.removeEventListener('scroll', updateGradient);
            window.removeEventListener('resize', updateGradient);
        };
    }, [events]);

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

    return (
        <>
            {events.map((event, index) => (
                <HomeEventCard
                    key={event.id}
                    event={event}
                    index={index}
                    onOpen={setSelectedEvent}
                />
            ))}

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

export default HomeEventCarousel;