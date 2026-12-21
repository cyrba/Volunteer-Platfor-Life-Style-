export const RU_PHONE_PLACEHOLDER = '+7 900 000-00-00';

const MAX_NATIONAL_DIGITS = 10;

export function getRuPhoneDigits(value = '') {
    const text = String(value).trim();

    if (!text) return '';

    const compact = text.replace(/[\s()-]/g, '');

    // Явно указан код другой страны — российским такой номер не считаем.
    if (compact.startsWith('+') && !compact.startsWith('+7')) {
        return '';
    }

    let digits = compact.replace(/\D/g, '');

    if (!digits) return '';

    if (compact.startsWith('+7')) {
        digits = digits.slice(1);
    } else if (
        digits.length === 11 &&
        (digits.startsWith('7') || digits.startsWith('8'))
    ) {
        digits = digits.slice(1);
    }

    return digits.slice(0, MAX_NATIONAL_DIGITS);
}

export function formatRuPhone(value = '', { keepPrefix = false } = {}) {
    const digits = getRuPhoneDigits(value);

    if (!digits) {
        return keepPrefix ? '+7 ' : '';
    }

    let formatted = `+7 ${digits.slice(0, 3)}`;

    if (digits.length > 3) {
        formatted += ` ${digits.slice(3, 6)}`;
    }

    if (digits.length > 6) {
        formatted += `-${digits.slice(6, 8)}`;
    }

    if (digits.length > 8) {
        formatted += `-${digits.slice(8, 10)}`;
    }

    return formatted;
}

export function isValidRuPhone(value = '') {
    return getRuPhoneDigits(value).length === MAX_NATIONAL_DIGITS;
}
