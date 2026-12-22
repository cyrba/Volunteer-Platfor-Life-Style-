import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { showConfirm, showNotice } from '../../utils/notify.js';

import {
    createEvent,
    deleteEvent,
    updateEvent,
} from '../../api/eventsApi.js';
import {
    formatPreviewDate,
    getEventImageUrl,
} from '../../utils/eventHelpers.js';
import {
    compressPhoto,
    cropPreviewPhoto,
} from '../../utils/photoProcessing.js';
import AdminParticipants from './AdminParticipants.jsx';
import { redirectToHome } from '../../utils/navigation.js';

const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
// Временно: минимальная длительность мероприятия — 3 минуты (0.05 часа).
const MIN_DURATION_HOURS = 0.05;

function getInitialForm(event) {
    if (!event) {
        return {
            title: '',
            description: '',
            date: '',
            time: '',
            durationHours: '',
            maxParticipants: '',
            location: '',
        };
    }

    const [datePart = '', timePart = ''] = (event.dateTime || '').split('T');

    return {
        title: event.title || '',
        description: event.description || '',
        date: datePart,
        time: timePart ? timePart.slice(0, 5) : '',
        durationHours:
            event.durationHours !== null && event.durationHours !== undefined
                ? String(event.durationHours)
                : '',
        maxParticipants:
            event.maxParticipants !== null && event.maxParticipants !== undefined
                ? String(event.maxParticipants)
                : '',
        location: event.location || '',
    };
}

function AdminEventModal({
    event,
    authPromise,
    onClose,
    onSaved,
    onDeleted,
}) {
    const isEditing = Boolean(event);

    const [form, setForm] = useState(() => getInitialForm(event));
    const [photoFile, setPhotoFile] = useState(null);
    const [photoObjectUrl, setPhotoObjectUrl] = useState(null);
    const [photoLayout, setPhotoLayout] = useState(null);
    const [photoOffset, setPhotoOffset] = useState({ x: 0, y: 0 });
    const [previewLoaded, setPreviewLoaded] = useState(false);
    const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
    const [participantsOpen, setParticipantsOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const titleInputRef = useRef(null);
    const durationInputRef = useRef(null);
    const photoInputRef = useRef(null);
    const photoWrapRef = useRef(null);
    const previewPhotoRef = useRef(null);
    const dragStateRef = useRef(null);
    const objectUrlRef = useRef(null);

    useEffect(() => () => {
        if (objectUrlRef.current) {
            URL.revokeObjectURL(objectUrlRef.current);
            objectUrlRef.current = null;
        }
    }, []);

    function updatePhotoLayout() {
        const image = previewPhotoRef.current;
        const wrap = photoWrapRef.current;

        if (!photoFile || !image || !wrap) return;
        if (!image.naturalWidth || !image.naturalHeight) return;

        const width = wrap.clientWidth;
        const height = wrap.clientHeight;

        if (!width || !height) return;

        const scale = Math.max(
            width / image.naturalWidth,
            height / image.naturalHeight
        );

        const displayWidth = image.naturalWidth * scale;
        const displayHeight = image.naturalHeight * scale;
        const maxOffsetX = (displayWidth - width) / 2;
        const maxOffsetY = (displayHeight - height) / 2;

        setPhotoLayout({
            displayWidth,
            displayHeight,
            maxOffsetX,
            maxOffsetY,
        });

        setPhotoOffset(previous => ({
            x: Math.max(-maxOffsetX, Math.min(maxOffsetX, previous.x)),
            y: Math.max(-maxOffsetY, Math.min(maxOffsetY, previous.y)),
        }));
    }

    useEffect(() => {
        if (!photoFile) return undefined;

        function handleResize() {
            updatePhotoLayout();
        }

        window.addEventListener('resize', handleResize);

        return () => {
            window.removeEventListener('resize', handleResize);
        };
    }, [photoFile]);

    function handleFieldChange(field) {
        return event => {
            const { value } = event.target;

            setForm(previous => ({
                ...previous,
                [field]: value,
            }));
        };
    }

    function handlePhotoChange(event) {
        const file = event.target.files?.[0];

        if (!file) return;

        if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
            showNotice({ text: 'Можно загрузить только JPG, PNG или WEBP.' });
            event.target.value = '';
            return;
        }

        if (objectUrlRef.current) {
            URL.revokeObjectURL(objectUrlRef.current);
        }

        const objectUrl = URL.createObjectURL(file);
        objectUrlRef.current = objectUrl;

        setPhotoFile(file);
        setPhotoObjectUrl(objectUrl);
        setPhotoLayout(null);
        setPhotoOffset({ x: 0, y: 0 });
    }

    function handlePhotoPointerDown(event) {
        if (!photoFile) return;

        dragStateRef.current = {
            startX: event.clientX,
            startY: event.clientY,
            initialX: photoOffset.x,
            initialY: photoOffset.y,
        };

        setIsDraggingPhoto(true);

        event.currentTarget.setPointerCapture?.(event.pointerId);
        event.preventDefault();
    }

    function handlePhotoPointerMove(event) {
        const dragState = dragStateRef.current;

        if (!dragState) return;

        let nextX =
            dragState.initialX + event.clientX - dragState.startX;
        let nextY =
            dragState.initialY + event.clientY - dragState.startY;

        if (photoLayout) {
            nextX = Math.max(
                -photoLayout.maxOffsetX,
                Math.min(photoLayout.maxOffsetX, nextX)
            );
            nextY = Math.max(
                -photoLayout.maxOffsetY,
                Math.min(photoLayout.maxOffsetY, nextY)
            );
        }

        setPhotoOffset({ x: nextX, y: nextY });
    }

    function stopPhotoDragging() {
        if (!dragStateRef.current) return;

        dragStateRef.current = null;
        setIsDraggingPhoto(false);
    }

    function openParticipants() {
        if (!isEditing) return;
        setParticipantsOpen(true);
    }

    async function handleSubmit(submitEvent) {
        submitEvent.preventDefault();

        const duration = Number(form.durationHours);

        if (
            !Number.isFinite(duration) ||
            duration < MIN_DURATION_HOURS ||
            duration > 24
        ) {
            showNotice({ text: 'Укажи длительность от 3 минут (0.05 ч) до 24 часов' });
            durationInputRef.current?.focus();
            return;
        }

        if (!isEditing && !photoFile) {
            showNotice({ text: 'Пожалуйста, добавьте фотографию мероприятия!' });
            photoInputRef.current?.focus();
            return;
        }

        if (photoFile && !ALLOWED_PHOTO_TYPES.includes(photoFile.type)) {
            showNotice({ text: 'Можно загрузить только JPG, PNG или WEBP.' });
            if (photoInputRef.current) {
                photoInputRef.current.value = '';
            }
            return;
        }

        try {
            setSaving(true);

            const formData = new FormData();
            formData.set('title', form.title);
            formData.set('description', form.description);
            formData.set('dateTime', `${form.date}T${form.time}`);
            formData.set('durationHours', String(duration));
            formData.set('maxParticipants', form.maxParticipants);
            formData.set('location', form.location);

            if (photoFile) {
                const wrap = photoWrapRef.current;
                const width = wrap?.clientWidth;
                const height = wrap?.clientHeight;

                const croppedPhoto = await cropPreviewPhoto(photoFile, {
                    width,
                    height,
                    offsetX: photoOffset.x,
                    offsetY: photoOffset.y,
                });

                const compressedPhoto = await compressPhoto(croppedPhoto);

                formData.set(
                    'photo',
                    compressedPhoto,
                    compressedPhoto.name
                );
            }

            const authResult = await authPromise;

            if (!authResult?.profile) {
                setSaving(false);
                redirectToHome();
                return;
            }

            let savedEvent;

            if (isEditing) {
                savedEvent = await updateEvent(event.id, formData);
            } else {
                savedEvent = await createEvent(formData);
            }

            onSaved(savedEvent, isEditing ? event.id : null);

            if (isEditing) {
                showNotice({ text: 'Изменения успешно сохранены!' });
            } else {
                showNotice({ text: 'Мероприятие успешно создано!' });
            }

            onClose();
        } catch (error) {
            setSaving(false);
            console.error('Ошибка сохранения мероприятия:', error);

            if (error?.status === 401) {
                redirectToHome();
                return;
            }

            if (error?.status === 403) {
                showNotice({ text: 'Недостаточно прав для изменения мероприятия.' });
                return;
            }

            showNotice({ text: 'Не удалось сохранить мероприятие. Проверь консоль.' });
        }
    }

    async function handleDelete() {
        if (!isEditing) return;

        const confirmed = await showConfirm({
            text: 'Вы действительно хотите удалить это мероприятие?',
        });

        if (!confirmed) return;

        try {
            setDeleting(true);

            const authResult = await authPromise;

            if (!authResult?.profile) {
                setDeleting(false);
                redirectToHome();
                return;
            }

            await deleteEvent(event.id);

            onDeleted(event.id);
            onClose();
            showNotice({ text: 'Мероприятие успешно удалено!' });
        } catch (error) {
            setDeleting(false);
            console.error('Ошибка удаления:', error);

            if (error?.status === 401) {
                redirectToHome();
                return;
            }

            if (error?.status === 403) {
                showNotice({ text: 'Недостаточно прав для удаления мероприятия.' });
                return;
            }

            showNotice({ text: 'Не удалось удалить мероприятие. Проверь консоль.' });
        }
    }

    const previewSrc = photoObjectUrl ||
        (isEditing
            ? getEventImageUrl(event.photoPath)
            : 'images/img_0.svg');

    useEffect(() => {
        setPreviewLoaded(false);
    }, [previewSrc]);

    const previewDate = formatPreviewDate(form.date);
    const previewTitle = form.title || 'Название мероприятия';
    const previewDescription =
        form.description || 'Здесь будет описание мероприятия.';
    const previewLocation = form.location || 'Адрес проведения';

    const previewPhotoStyle = photoFile
        ? {
            width: photoLayout
                ? `${photoLayout.displayWidth}px`
                : undefined,
            height: photoLayout
                ? `${photoLayout.displayHeight}px`
                : undefined,
            '--drag-x': `${photoOffset.x}px`,
            '--drag-y': `${photoOffset.y}px`,
        }
        : undefined;

    const previewPhotoClassName = [
        'png2',
        'fade-photo',
        previewLoaded ? 'loaded' : '',
        photoFile ? 'is-draggable' : '',
        isDraggingPhoto ? 'dragging' : '',
    ].filter(Boolean).join(' ');

    return createPortal(
        <div className="event-modal-overlay active">
            <div
                className={`event-modal active ${
                    participantsOpen ? 'participants-open' : ''
                }`}
            >
                <div className="modal-form">
                    <h2 id="modalTitle">
                        {isEditing
                            ? 'Редактировать мероприятие'
                            : 'Добавить мероприятие'}
                    </h2>

                    <form
                        id="eventForm"
                        encType="multipart/form-data"
                        onSubmit={handleSubmit}
                    >
                        <input
                            type="hidden"
                            id="eventId"
                            name="id"
                            value={isEditing ? event.id : ''}
                            readOnly
                        />

                        <label htmlFor="title">Название</label>
                        <input
                            ref={titleInputRef}
                            type="text"
                            id="title"
                            name="title"
                            required
                            value={form.title}
                            onChange={handleFieldChange('title')}
                        />

                        <label htmlFor="description">Описание</label>
                        <textarea
                            id="description"
                            name="description"
                            required
                            value={form.description}
                            onChange={handleFieldChange('description')}
                        />

                        <div className="form-row">
                            <div className="form-group">
                                <label htmlFor="date">Дата</label>
                                <input
                                    type="date"
                                    id="date"
                                    name="date"
                                    required
                                    value={form.date}
                                    onChange={handleFieldChange('date')}
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="time">Время</label>
                                <input
                                    type="time"
                                    id="time"
                                    name="time"
                                    required
                                    value={form.time}
                                    onChange={handleFieldChange('time')}
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="durationHours">
                                    Длительность
                                </label>
                                <input
                                    ref={durationInputRef}
                                    type="number"
                                    id="durationHours"
                                    name="durationHours"
                                    min={MIN_DURATION_HOURS}
                                    max="200"
                                    step={MIN_DURATION_HOURS}
                                    required
                                    value={form.durationHours}
                                    onChange={handleFieldChange(
                                        'durationHours'
                                    )}
                                />
                            </div>
                        </div>

                        <input
                            type="hidden"
                            name="dateTime"
                            id="dateTime"
                            value={`${form.date}T${form.time}`}
                            readOnly
                        />

                        <label htmlFor="maxParticipants">
                            Количество участников
                        </label>
                        <input
                            type="number"
                            id="maxParticipants"
                            name="maxParticipants"
                            min="1"
                            required
                            value={form.maxParticipants}
                            onChange={handleFieldChange('maxParticipants')}
                        />

                        <label htmlFor="location">Адрес проведения</label>
                        <input
                            type="text"
                            id="location"
                            name="location"
                            required
                            value={form.location}
                            onChange={handleFieldChange('location')}
                        />

                        <label htmlFor="photo" className="photo-label">
                            <img src="images/folder.svg" alt="" />
                            Прикрепить фотографию
                        </label>
                        <input
                            ref={photoInputRef}
                            type="file"
                            id="photo"
                            name="photo"
                            accept="image/jpeg,image/png,image/webp"
                            className="photo-input"
                            onChange={handlePhotoChange}
                        />

                        <button
                            type="button"
                            className="list-event-btn"
                            id="listEventBtn"
                            onClick={openParticipants}
                        >
                            <img
                                src="images/list.svg"
                                alt="Список участников"
                            />
                        </button>
                    </form>
                </div>

                <div className="modal-preview">
                    <h4>Предпросмотр</h4>

                    <button
                        className="modal-close"
                        type="button"
                        onClick={onClose}
                    >
                        <img src="images/cross.svg" alt="Крест" />
                    </button>

                    <div className="event-card3">
                        <div
                            className="card-image-wrap"
                            ref={photoWrapRef}
                        >
                            <img
                                ref={previewPhotoRef}
                                src={previewSrc}
                                alt=""
                                className={previewPhotoClassName}
                                id="previewPhoto"
                                style={previewPhotoStyle}
                                draggable={false}
                                onLoad={() => {
                                    setPreviewLoaded(true);
                                    updatePhotoLayout();
                                }}
                                onPointerDown={handlePhotoPointerDown}
                                onPointerMove={handlePhotoPointerMove}
                                onPointerUp={stopPhotoDragging}
                                onPointerCancel={stopPhotoDragging}
                            />
                        </div>

                        <div className="card-content">
                            <span className="card-date2" id="previewDate">
                                {previewDate}
                            </span>

                            <h3 className="card-title" id="previewTitle">
                                {previewTitle}
                            </h3>

                            <p
                                className="card-text"
                                id="previewDescription"
                            >
                                {previewDescription}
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
                                <span id="previewLocation">
                                    {previewLocation}
                                </span>
                            </div>

                            <button className="card-btn" type="button">
                                Подробнее
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        form="eventForm"
                        className="submit-event-btn"
                        id="modalSubmit"
                        disabled={saving || deleting}
                    >
                        <img
                            src="images/plus1.svg"
                            alt="Плюс"
                            id="modalSubmitIcon"
                            style={{ display: isEditing ? 'none' : '' }}
                        />
                        <span id="modalSubmitText">
                            {isEditing
                                ? 'Сохранить изменения'
                                : 'Создать мероприятие'}
                        </span>
                    </button>

                    <button
                        type="button"
                        className="delete-event-btn"
                        id="deleteEventBtn"
                        style={{ display: isEditing ? 'block' : 'none' }}
                        disabled={saving || deleting}
                        onClick={handleDelete}
                    >
                        <img
                            src="images/trash-can.svg"
                            alt="Удалить мероприятие"
                        />
                    </button>
                </div>

                {participantsOpen && (
                    <AdminParticipants
                        event={event}
                        maxParticipants={form.maxParticipants}
                        onBack={() => setParticipantsOpen(false)}
                        onCloseModal={onClose}
                    />
                )}
            </div>
        </div>,
        document.body
    );
}

export default AdminEventModal;