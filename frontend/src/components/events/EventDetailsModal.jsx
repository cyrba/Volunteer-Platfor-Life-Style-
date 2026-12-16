import { useEffect, useState } from 'react';

import { getEventImageUrl } from '../../utils/eventHelpers.js';

const CHAT_HINT_DURATION = 5000;

function EventDetailsModal({
    event,
    isJoined,
    locked,
    busy,
    onClose,
    onToggleJoin,
    onOpenVkChat,
    showVkChat = false,
}) {
    const [showChatHint, setShowChatHint] = useState(true);
    const [photoLoaded, setPhotoLoaded] = useState(false);

    useEffect(() => {
        setPhotoLoaded(false);
    }, [event?.id, event?.photoPath]);

    const eventStatus = String(event?.status || '').toUpperCase();
    const isCompleted =
        eventStatus === 'COMPLETED' || eventStatus === 'ЗАВЕРШЕНО';

    useEffect(() => {
        const previousOverflow = document.body.style.overflow;

        function handleKeyDown(e) {
            if (e.key === 'Escape') onClose();
        }

        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [onClose]);

    useEffect(() => {
        if (!showVkChat || !isJoined || !event || isCompleted) {
            setShowChatHint(false);
            return undefined;
        }

        // Подсказка появляется одновременно с иконкой чата.
        setShowChatHint(true);

        const timer = setTimeout(() => {
            setShowChatHint(false);
        }, CHAT_HINT_DURATION);

        return () => clearTimeout(timer);
    }, [showVkChat, isJoined, event?.id, isCompleted]);

    if (!event) return null;

    const [datePart = '', timePart = ''] = (event.dateTime || '').split('T');

    const previewDate = datePart
        ? datePart.split('-').reverse().join('.')
        : 'дд.мм.гггг';

    let buttonLabel = 'Записаться';
    let buttonDisabled = false;

    if (isJoined) {
        buttonLabel = 'Отменить запись';
        buttonDisabled = Boolean(locked);
    } else if (locked) {
        buttonLabel = 'Запись закрыта';
        buttonDisabled = true;
    }

    const photoUrl = getEventImageUrl(event.photoPath);

    function handleChatClick() {
        setShowChatHint(false);
        onOpenVkChat?.();
    }

    return (
        <div className="event-modal-overlay active" onClick={onClose}>
            <div
                className="event-modal active"
                onClick={e => e.stopPropagation()}
            >
                <div className="modal-form modal-form-has-chat">
                    <h2 id="modalTitle">Информация о мероприятии</h2>

                    <form id="viewEventForm">
                        <label htmlFor="viewTitle">Название</label>
                        <input
                            type="text"
                            id="viewTitle"
                            value={event.title || ''}
                            readOnly
                        />

                        <label htmlFor="viewDescription">Описание</label>
                        <textarea
                            id="viewDescription"
                            value={event.description || ''}
                            readOnly
                        />

                        <div className="form-row">
                            <div className="form-group">
                                <label htmlFor="viewDate">Дата</label>
                                <input
                                    type="date"
                                    id="viewDate"
                                    value={datePart}
                                    readOnly
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="viewTime">Время</label>
                                <input
                                    type="time"
                                    id="viewTime"
                                    value={timePart.slice(0, 5)}
                                    readOnly
                                />
                            </div>
                        </div>

                        <label>Количество участников</label>
                        <div className="participants-counter" id="viewParticipantsCount">
                            <span className="participants-remaining">
                                {event.currentParticipants ?? 0}
                            </span>
                            <span className="participants-separator">/</span>
                            <span className="participants-total">
                                {event.maxParticipants ?? '—'}
                            </span>
                        </div>

                        <label htmlFor="viewLocation">Адрес проведения</label>
                        <input
                            type="text"
                            id="viewLocation"
                            value={event.location || ''}
                            readOnly
                        />
                    </form>

                    {showVkChat && isJoined && (
                        <>
                            <button
                                className={
                                    isCompleted
                                        ? 'event-chat-btn event-chat-btn-completed'
                                        : 'event-chat-btn'
                                }
                                type="button"
                                onClick={handleChatClick}
                                disabled={isCompleted}
                                aria-label={
                                    isCompleted
                                        ? 'Чат VK недоступен: мероприятие завершено'
                                        : 'Присоединиться к чату VK'
                                }
                                aria-describedby={
                                    !isCompleted && showChatHint
                                        ? 'event-chat-tooltip'
                                        : undefined
                                }
                            >
                                <img src="images/chat.svg" alt="" />
                            </button>

                            {!isCompleted && (
                                <div
                                    className={
                                        showChatHint
                                            ? 'event-chat-tooltip event-chat-tooltip-visible'
                                            : 'event-chat-tooltip'
                                    }
                                    id="event-chat-tooltip"
                                    role="tooltip"
                                >
                                    <span
                                        className="event-chat-tooltip-icon"
                                        aria-hidden="true"
                                    >
                                        !
                                    </span>
                                    <span className="event-chat-tooltip-text">
                                        Присоединяйтесь к чату VK
                                    </span>
                                </div>
                            )}
                        </>
                    )}

                </div>

                <div className="modal-preview">
                    <button
                        className="modal-close"
                        type="button"
                        onClick={onClose}
                    >
                        <img src="images/cross.svg" alt="Крест" />
                    </button>

                    <h4>Просмотр</h4>

                    <div className="event-card3">
                        <div className="card-image-wrap">
                            <img
                                src={photoUrl}
                                alt=""
                                className={
                                    photoLoaded
                                        ? 'png2 fade-photo loaded'
                                        : 'png2 fade-photo'
                                }
                                id="viewPhoto"
                                decoding="async"
                                fetchPriority="high"
                                onLoad={() => setPhotoLoaded(true)}
                            />
                        </div>

                        <div className="card-content">
                            <span className="card-date2" id="viewPreviewDate">
                                {previewDate}
                            </span>

                            <h3 className="card-title" id="viewPreviewTitle">
                                {event.title || 'Название мероприятия'}
                            </h3>

                            <p className="card-text" id="viewPreviewDescription">
                                {event.description || 'Здесь будет описание мероприятия.'}
                            </p>

                            <div
                                className="card-separator"
                                aria-hidden="true"
                            />

                            <div className="card-geo">
                                <img
                                    src="images/geolock.svg"
                                    alt=""
                                    className="geo-icon"
                                />
                                <span id="viewPreviewLocation">
                                    {event.location || 'Адрес проведения'}
                                </span>
                            </div>

                            <button
                                className="card-btn"
                                type="button"
                                id="joinEventBtn"
                                disabled={buttonDisabled || busy}
                                onClick={onToggleJoin}
                            >
                                {busy ? 'Сохраняем...' : buttonLabel}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default EventDetailsModal;
