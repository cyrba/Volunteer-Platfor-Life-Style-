import { useEffect, useRef, useState } from 'react';

import EventCard from '../../components/events/EventCard.jsx';

const MOBILE_QUERY = '(max-width: 600px)';

function getCardsPerPage() {
    return window.matchMedia(MOBILE_QUERY).matches ? 2 : 4;
}

function MyEvents({ profile, refreshing = false, onOpenEvent }) {
    const [page, setPage] = useState(0);
    const [cardsPerPage, setCardsPerPage] = useState(getCardsPerPage);
    const [offset, setOffset] = useState(0);

    const viewportRef = useRef(null);
    const trackRef = useRef(null);

    const statusOrder = {
        ACTIVE: 0,
        STARTED: 1,
        COMPLETED: 2,
    };

    const events = [...(profile?.myEvents || [])].sort((a, b) => {
        const statusDiff =
            (statusOrder[a.status] ?? 3) - (statusOrder[b.status] ?? 3);

        if (statusDiff !== 0) return statusDiff;

        // Внутри одного статуса — от будущих мероприятий к прошедшим.
        const aTime = Date.parse(a.dateTime) || 0;
        const bTime = Date.parse(b.dateTime) || 0;

        return bTime - aTime;
    });

    const totalPages = Math.max(1, Math.ceil(events.length / cardsPerPage));
    const maxPage = totalPages - 1;

    useEffect(() => {
        setPage(current => Math.min(current, maxPage));
    }, [maxPage]);

    useEffect(() => {
        const media = window.matchMedia(MOBILE_QUERY);

        function handleChange() {
            setCardsPerPage(media.matches ? 2 : 4);
            setPage(0);
        }

        media.addEventListener('change', handleChange);

        return () => media.removeEventListener('change', handleChange);
    }, []);

    useEffect(() => {
        function measure() {
            const track = trackRef.current;
            if (!track) return;

            const cards = track.querySelectorAll(':scope > .my-event-item');

            if (cards.length === 0) {
                setOffset(0);
                return;
            }

            const targetIndex = Math.min(
                page * cardsPerPage,
                cards.length - 1
            );

            const first = cards[0];
            const target = cards[targetIndex];

            setOffset(target.offsetLeft - first.offsetLeft);
        }

        measure();

        const observer = new ResizeObserver(measure);

        if (trackRef.current) observer.observe(trackRef.current);
        if (viewportRef.current) observer.observe(viewportRef.current);

        return () => observer.disconnect();
    }, [page, cardsPerPage, profile?.myEvents]);

    const canGoPrev = page > 0;
    const canGoNext = page < maxPage;
    const showArrows = events.length > 0 && totalPages > 1;

    return (
        <>
            <h2 id="my-applications" className="my-events-title1">
                Мои мероприятия
            </h2>

            <div className="my-events-wrapper">
                <button
                    className={`events-arrow events-arrow-left ${
                        showArrows && canGoPrev ? '' : 'my-events-arrow-hidden'
                    }`}
                    type="button"
                    aria-label="Предыдущие мероприятия"
                    onClick={() => setPage(current => Math.max(0, current - 1))}
                >
                    <img src="images/left-arrow.svg" alt="" />
                </button>

                <div className="my-events-viewport" ref={viewportRef}>
                    <div
                        className="my-events-track"
                        ref={trackRef}
                        style={{ transform: `translateX(-${offset}px)` }}
                    >
                        {events.length === 0 ? (
                            <p className="my-events-empty">
                                Вы пока не записаны ни на одно мероприятие.
                            </p>
                        ) : (
                            events.map(event => (
                                <EventCard
                                    key={event.id}
                                    event={event}
                                    refreshing={refreshing}
                                    onOpenDetails={onOpenEvent}
                                />
                            ))
                        )}
                    </div>
                </div>

                <button
                    className={`events-arrow events-arrow-right ${
                        showArrows && canGoNext ? '' : 'my-events-arrow-hidden'
                    }`}
                    type="button"
                    aria-label="Следующие мероприятия"
                    onClick={() => setPage(current => Math.min(maxPage, current + 1))}
                >
                    <img src="images/right-arrow.svg" alt="" />
                </button>
            </div>
        </>
    );
}

export default MyEvents;
