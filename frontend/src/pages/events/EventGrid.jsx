import { useState } from 'react';

import {
    formatEventDate,
    getEventImageUrl,
} from '../../utils/eventHelpers.js';

function EventGridCard({ event, index = 0, onOpenEvent, onEditEvent }) {
    const [loaded, setLoaded] = useState(false);

    function handleOpen() {
        if (onEditEvent) {
            onEditEvent(event);
        } else {
            onOpenEvent?.(event);
        }
    }

    return (
        <div className="event-card2" data-event-id={event.id}>
            <div className="card-image-wrap">
                <img
                    className={`png2 ${loaded ? 'loaded' : ''}`}
                    src={getEventImageUrl(event.photoPath)}
                    alt={event.title || ''}
                    loading={index === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                    fetchPriority={index === 0 ? 'high' : 'auto'}
                    onLoad={() => setLoaded(true)}
                />

                {onEditEvent && (
                    <button
                        className="card-edit-btn"
                        type="button"
                        onClick={() => onEditEvent(event)}
                    >
                        <img src="images/pencil.svg" alt="Редактировать" />
                    </button>
                )}
            </div>

            <div className="card-content">
                <span className="card-date2">
                    {formatEventDate(event.dateTime)}
                </span>

                <h3 className="card-title">{event.title}</h3>

                <p className="card-text">{event.description || ''}</p>

                <div className="card-separator"></div>

                <div className="card-geo">
                    <img
                        src="images/geolock.svg"
                        alt=""
                        className="geo-icon"
                    />
                    <span>{event.location}</span>
                </div>

                <button
                    className="card-btn"
                    type="button"
                    onClick={handleOpen}
                >
                    Подробнее
                </button>
            </div>
        </div>
    );
}

function EventGrid({ events, onOpenEvent, onEditEvent }) {
    return (
        <div className="events-grid">
            {events.map((event, index) => (
                <EventGridCard
                    key={event.id}
                    event={event}
                    index={index}
                    onOpenEvent={onOpenEvent}
                    onEditEvent={onEditEvent}
                />
            ))}
        </div>
    );
}

export default EventGrid;
