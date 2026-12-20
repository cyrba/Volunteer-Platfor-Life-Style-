import { useEffect, useState } from 'react';

function EventCard({ event, refreshing = false, onOpenDetails }) {
    const [loaded, setLoaded] = useState(false);

    const imageUrl = event.photoPath
        ? `https://voltpu.ru/${event.photoPath}`
        : 'images/img_0.svg';

    useEffect(() => {
        setLoaded(false);
    }, [imageUrl]);

    const date = event.dateTime
        ? event.dateTime.split('T')[0].split('-').reverse().join('.')
        : '';

    const status = String(event.status || '').toUpperCase();

    const statusLabels = {
        ACTIVE: 'Активно',
        STARTED: 'Идёт',
        COMPLETED: 'Завершено',
    };

    return (
        <div className="my-event-item">
            <div className="event-card2">
                <div className="card-image-wrap">
                    <img
                        className={`png2 ${loaded ? 'loaded' : ''}`}
                        src={imageUrl}
                        alt={event.title || 'Мероприятие'}
                        loading="lazy"
                        decoding="async"
                        fetchPriority="auto"
                        onLoad={() => setLoaded(true)}
                    />
                </div>

                <div className="card-content">
                    <span className="card-date2">{date}</span>

                    <h3 className="card-title">{event.title}</h3>

                    <p className="card-text">
                        {event.description || ''}
                    </p>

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
                        onClick={() => onOpenDetails?.(event)}
                    >
                        Подробнее
                    </button>
                </div>
            </div>

            <div
                className={`my-event-status ${
                    status === 'ACTIVE' ? 'status-active' :
                    status === 'STARTED' ? 'status-started' :
                    status === 'COMPLETED' ? 'status-completed' : ''
                }${refreshing ? ' status-refreshing' : ''}`}
                aria-busy={refreshing}
            >
                <span className="my-event-status-text">
                    {statusLabels[status] || 'Статус не определён'}
                </span>
            </div>
        </div>
    );
}

export default EventCard;
