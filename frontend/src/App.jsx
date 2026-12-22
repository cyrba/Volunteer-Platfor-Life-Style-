import { useEffect, useRef, useState } from 'react';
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
import {
    hasActiveSession,
    markActiveSession,
    redirectAfterLoginIfNeeded,
    redirectToHome,
    redirectToLogin,
} from './utils/navigation.js';

// Бэкенд обновляет статусы мероприятий раз в минуту (EventStatusScheduler).
// Опрашиваем профиль чуть чаще, чтобы изменения приходили без перезагрузки.
const PROFILE_REFRESH_INTERVAL = 30_000;
// Минимальная длительность анимации обновления, чтобы она не мелькала зря.
const MIN_REFRESH_ANIMATION_DURATION = 700;

function App() {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [joining, setJoining] = useState(false);
    const [refreshingProfile, setRefreshingProfile] = useState(false);

    const joiningRef = useRef(false);
    const hasProfile = Boolean(profile);

    useEffect(() => {
        joiningRef.current = joining;
    }, [joining]);

    // Статусы и состав мероприятий уже считает бэкенд.
    // Просто периодически забираем актуальный профиль с сервера.
    useEffect(() => {
        if (!hasProfile) return undefined;

        let cancelled = false;
        let inFlight = false;

        async function refreshProfile() {
            if (
                cancelled ||
                inFlight ||
                joiningRef.current ||
                document.hidden
            ) {
                return;
            }

            inFlight = true;
            const startedAt = Date.now();
            setRefreshingProfile(true);

            try {
                const updatedProfile = await getCurrentProfile();

                if (cancelled) return;

                if (!updatedProfile) {
                    setProfile(null);
                    redirectToHome();
                    return;
                }

                setProfile(updatedProfile);
                setSelectedEvent(previous => {
                    if (!previous) return previous;

                    const freshEvent = updatedProfile.myEvents?.find(
                        item => Number(item.id) === Number(previous.id)
                    );

                    return freshEvent || previous;
                });
            } catch (err) {
                if (err?.status === 401) {
                    if (!cancelled) {
                        setProfile(null);
                        redirectToHome();
                    }
                    return;
                }

                console.warn('Не удалось обновить профиль:', err);
            } finally {
                const remaining =
                    MIN_REFRESH_ANIMATION_DURATION -
                    (Date.now() - startedAt);

                if (remaining > 0) {
                    await new Promise(resolve => {
                        window.setTimeout(resolve, remaining);
                    });
                }

                if (!cancelled) {
                    setRefreshingProfile(false);
                }

                inFlight = false;
            }
        }

        const intervalId = window.setInterval(
            refreshProfile,
            PROFILE_REFRESH_INTERVAL
        );

        function handleVisibilityChange() {
            if (!document.hidden) {
                refreshProfile();
            }
        }

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('focus', refreshProfile);

        return () => {
            cancelled = true;
            window.clearInterval(intervalId);
            document.removeEventListener(
                'visibilitychange',
                handleVisibilityChange
            );
            window.removeEventListener('focus', refreshProfile);
        };
    }, [hasProfile]);

    useEffect(() => {
        let cancelled = false;

        // Регистрируем всю загрузку личного кабинета.
        const task = (async () => {
            try {
                const userProfile = await getCurrentProfile();

                if (cancelled) return;

                if (!userProfile) {
                    if (hasActiveSession()) {
                        redirectToHome();
                    } else {
                        redirectToLogin();
                    }
                    return;
                }

                markActiveSession();
                if (redirectAfterLoginIfNeeded()) return;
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
                redirectToHome();
                return;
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

            if (err?.status === 401) {
                redirectToHome();
                return;
            }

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
        showNotice({ text: 'Ссылка на VK-чат не найдена. Попробуйте обновить страницу.' });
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
        showNotice({ text: 'Не удалось открыть VK-чат: ссылка некорректна.' });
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
                    refreshing={refreshingProfile}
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