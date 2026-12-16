export function getEventImageUrl(photoPath) {
    if (!photoPath) return 'images/img_0.svg';

    return `https://voltpu.ru/${String(photoPath).replace(/^\//, '')}`;
}

export function formatEventDate(dateTime) {
    if (!dateTime) return '';

    return dateTime.split('T')[0].split('-').reverse().join('.');
}

function getEventTimeValue(event) {
    const time = Date.parse(event?.dateTime || '');
    return Number.isNaN(time) ? 0 : time;
}

export function sortEventsByDateDesc(events) {
    const list = Array.isArray(events) ? events : [];

    return [...list].sort((a, b) => {
        const timeDiff = getEventTimeValue(b) - getEventTimeValue(a);

        if (timeDiff !== 0) return timeDiff;

        return (Number(b?.id) || 0) - (Number(a?.id) || 0);
    });
}

export function formatPreviewDate(dateValue) {
    if (!dateValue) return 'дд.мм.гггг';

    const parts = dateValue.split('-');

    if (parts.length !== 3) return 'дд.мм.гггг';

    const [year, month, day] = parts;
    return `${day}.${month}.${year}`;
}

export function formatRegistrationDate(value) {
    if (!value) return '—';

    const [date, time] = value.split('T');

    if (!date) return '—';

    return `${date.split('-').reverse().join('.')} ${time ? time.slice(0, 5) : ''}`.trim();
}

export function getTomskNowMs() {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Tomsk',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(new Date());

    const values = Object.fromEntries(
        parts.map(part => [part.type, part.value])
    );

    return Date.UTC(
        Number(values.year),
        Number(values.month) - 1,
        Number(values.day),
        Number(values.hour),
        Number(values.minute),
        Number(values.second)
    );
}

export function getEventTimeStatus(event) {
    if (!event?.dateTime) {
        return { started: false, ended: false };
    }

    const [datePart, timePart] = event.dateTime.split('T');

    if (!datePart || !timePart) {
        return { started: false, ended: false };
    }

    const [year, month, day] = datePart.split('-').map(Number);
    const [hours, minutes, seconds = '0'] = timePart.split(':');

    const startTime = Date.UTC(
        year,
        month - 1,
        day,
        Number(hours),
        Number(minutes),
        Number(seconds)
    );

    const now = getTomskNowMs();
    const duration = Number(event.durationHours);

    const started = now >= startTime;

    const ended = Number.isFinite(duration) && duration > 0
        ? now >= startTime + duration * 60 * 60 * 1000
        : event.status === 'COMPLETED';

    return { started, ended };
}

export function isEventLocked(event) {
    const { started, ended } = getEventTimeStatus(event);

    return (
        started ||
        ended ||
        event?.status === 'STARTED' ||
        event?.status === 'COMPLETED'
    );
}

export function eventMatchesSearch(event, query) {
    const searchText = String(query || '').trim().toLowerCase();

    if (!searchText) return true;

    const searchableText = [
        formatEventDate(event?.dateTime),
        event?.title || '',
        event?.description || '',
        event?.location || '',
        'Подробнее',
    ]
        .join(' ')
        .toLowerCase();

    return searchableText.includes(searchText);
}
