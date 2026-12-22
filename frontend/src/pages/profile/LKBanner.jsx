import { useState } from 'react';
import { logout } from '../../api/authApi.js';
import { showConfirm, showNotice } from '../../utils/notify.js';
import { redirectToHome } from '../../utils/navigation.js';

function formatLkDate() {
    const now = new Date();
    const months = [
        'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
        'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
    ];

    let academicYearStart = new Date(now.getFullYear(), 8, 1);

    if (now.getMonth() < 8) {
        academicYearStart = new Date(now.getFullYear() - 1, 8, 1);
    }

    const startDayOfWeek = academicYearStart.getDay() || 7;
    const firstMonday = new Date(academicYearStart);

    firstMonday.setDate(academicYearStart.getDate() - startDayOfWeek + 1);
    firstMonday.setHours(0, 0, 0, 0);

    const currentMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    const diffInDays = Math.floor(
        (currentMidnight - firstMonday) / (1000 * 60 * 60 * 24)
    );

    const weekNumber = Math.floor(diffInDays / 7) + 1;
    const weekParity = weekNumber % 2 === 0 ? 'чётная неделя' : 'нечётная неделя';

    return `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}, ${weekParity}`;
}

function LKBanner() {
    const [date] = useState(formatLkDate);

    async function handleLogout() {
        const confirmed = await showConfirm({ text: 'Выйти из аккаунта?' });

        if (!confirmed) return;

        try {
            await logout();
            redirectToHome();
        } catch (error) {
            console.error('Ошибка выхода:', error);
            showNotice({ text: 'Не удалось выйти из аккаунта. Попробуйте ещё раз.' });
        }
    }

    return (
        <div className="lk-banner">
            <span className="lk-banner-title">Личный кабинет</span>
            <span className="lk-banner-date">{date}</span>
            <button
                className="lk-banner-exit"
                type="button"
                aria-label="Выйти"
                onClick={handleLogout}
            >
                <img src="images/exit.svg" alt="" />
            </button>
        </div>
    );
}

export default LKBanner;