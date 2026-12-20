import { useEffect, useState } from 'react';
import { showNotice } from './utils/notify.js';

import { getCurrentProfile } from './api/authApi.js';
import {
    joinEvent,
    leaveEvent,
} from './api/eventsApi.js';
import { isEventLocked } from './utils/eventHelpers.js';
import {
    registerPreloaderTask,
    waitForPageImages,
} from './utils/preloader.js';
import MyEvents from './pages/profile/MyEvents.jsx';
import ProfileInfo from './pages/profile/ProfileInfo.jsx';
import LKBanner from './pages/profile/LKBanner.jsx';
import VolunteerPoints from './pages/profile/VolunteerPoints.jsx';
import RecentPoints from './pages/profile/RecentPoints.jsx';
import EventDetailsModal from './components/events/EventDetailsModal.jsx';

const LOGIN_URL = 'https://voltpu.ru/api/auth/tpu';

function App() {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [joining, setJoining] = useState(false);



    useEffect(() => {
        let cancelled = false;

        // Регистрируем всю загрузку личного кабинета.
        const task = (async () => {
            try {
                const userProfile = await getCurrentProfile();

                if (cancelled) return;

                if (!userProfile) {
                    window.location.replace(LOGIN_URL);
                    return;
                }

                setProfile(userProfile);

            } catch (err) {
                console.error('Ошибка загрузки профиля:', err);

                if (!cancelled) {
                    setError(
                        'Не удалось загрузить профиль. Попробуйте обновить страницу.'
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }

            if (cancelled) return;

            // Ждём обновления DOM после изменения состояния React.
            await new Promise(resolve => {
                requestAnimationFrame(() => {
                    requestAnimationFrame(resolve);
                });
            });

            if (cancelled) return;

            // Ждём изображения личного кабинета.
            await waitForPageImages();
        })();

        // Регистрируем всю задачу, а не только API-запрос.
        registerPreloaderTask(task);

        return () => {
            cancelled = true;
        };
    }, []);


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
                throw new Error('Сессия истекла. Войдите в аккаунт заново.');
            }

            setProfile(updatedProfile);

            const refreshedEvent = updatedProfile.myEvents?.find(
                item => Number(item.id) === Number(selectedEvent.id)
            );

            if (refreshedEvent) {
                setSelectedEvent(refreshedEvent);
            }

            showNotice({
    text: isJoined
        ? 'Вы отменили запись на мероприятие:'
        : 'Вы успешно записались на мероприятие:',
    eventTitle: selectedEvent.title,
    timeLabel: isJoined ? 'Время отмены' : 'Время записи',
});
        } catch (err) {
            console.error('Ошибка записи на мероприятие:', err);
            showNotice({ text: err.message || 'Не удалось изменить запись на мероприятие.' });
        } finally {
            setJoining(false);
        }
    }

    


function handleOpenVkChat() {
    if (!selectedEvent) return;

    const eventFromProfile = profile?.myEvents?.find(
        event => Number(event.id) === Number(selectedEvent.id)
    );

    const inviteLink =
        selectedEvent.vkInviteLink ||
        eventFromProfile?.vkInviteLink;

    if (!inviteLink || typeof inviteLink !== 'string') {
        alert('Ссылка на VK-чат не найдена. Попробуйте обновить страницу.');
        return;
    }

    try {
        const url = new URL(inviteLink.trim());

        const allowedHosts = [
            'vk.com',
            'www.vk.com',
            'm.vk.com',
            'vk.ru',
            'www.vk.ru',
            'vk.me'
        ];

        if (
            url.protocol !== 'https:' ||
            !allowedHosts.includes(url.hostname.toLowerCase())
        ) {
            throw new Error('Недопустимый адрес VK');
        }

        window.open(url.href, '_blank', 'noopener,noreferrer');
    } catch (error) {
        console.error('Некорректная ссылка на VK-чат:', inviteLink, error);
        alert('Не удалось открыть VK-чат: ссылка некорректна.');
    }
}



    return (
        <>
            <div id="my-event" className="container lk-container">
                <LKBanner />
                <ProfileInfo
                    profile={profile}
                    onProfileUpdated={setProfile}
                />
                <MyEvents
                    profile={profile}
                    onOpenEvent={setSelectedEvent}
                />
                <h2 className="my-events-title2">Мои баллы</h2>

                <div className="volunteer-points-wrapper">
                    <VolunteerPoints profile={profile} />

                    <RecentPoints
                        transactions={profile?.recentPointsTransactions ?? []}
                    />
                </div>
            </div>

            {selectedEvent && (
                <EventDetailsModal
                    event={selectedEvent}
                    isJoined={isJoined}
                    locked={selectedEventLocked}
                    busy={joining}
                    onOpenVkChat={handleOpenVkChat}
                    showVkChat={true}
                    onClose={() => setSelectedEvent(null)}
                    onToggleJoin={handleToggleJoin}
                />
            )}
        </>
    );
}

export default App;
