import { useEffect, useRef, useState } from 'react';

import {
    fetchEventParticipants,
    removeEventParticipant,
} from '../../api/eventsApi.js';
import { formatRegistrationDate } from '../../utils/eventHelpers.js';
import { showConfirm, showNotice } from '../../utils/notify.js';
import { redirectToHome } from '../../utils/navigation.js';

function AdminParticipants({
    event,
    maxParticipants,
    onBack,
    onCloseModal,
}) {
    const [participants, setParticipants] = useState([]);
    const [loaded, setLoaded] = useState(false);
    const mountedRef = useRef(true);

    async function loadParticipants() {
        try {
            const data = await fetchEventParticipants(event.id);

            if (mountedRef.current) {
                setParticipants(Array.isArray(data) ? data : []);
                setLoaded(true);
            }
        } catch (error) {
            if (mountedRef.current) {
                console.error('Ошибка загрузки участников:', error);

                if (error?.status === 401) {
                    redirectToHome();
                    return;
                }

                showNotice({
                    text: error?.status === 403
                        ? 'Недостаточно прав для просмотра участников.'
                        : 'Не удалось загрузить список участников',
                });
                setLoaded(true);
            }
        }
    }

    useEffect(() => {
        mountedRef.current = true;
        loadParticipants();

        return () => {
            mountedRef.current = false;
        };
    }, [event.id]);

    async function handleRemoveParticipant(userId) {
        const confirmed = await showConfirm({
            text: 'Вы действительно хотите удалить участника из мероприятия?',
        });

        if (!confirmed) {
            return;
        }

        try {
            await removeEventParticipant(event.id, userId);
            await loadParticipants();
        } catch (error) {
            console.error('Ошибка удаления участника:', error);

            if (error?.status === 401) {
                redirectToHome();
                return;
            }

            showNotice({
                text: error?.status === 403
                    ? 'Недостаточно прав для удаления участника.'
                    : 'Не удалось удалить участника',
            });
        }
    }

    const hasParticipants = loaded && participants.length > 0;
    const isEmpty = loaded && participants.length === 0;
    const canRemoveParticipants = event?.status !== 'COMPLETED';

    return (
        <div className="participants-view" id="participantsView">
            <div className="participants-header">
                <h2>Данные об участниках</h2>

                <div className="participants-count" id="participantsCount">
                    Записано участников: {participants.length} из{' '}
                    {Number(maxParticipants) || 0}
                </div>

                <button
                    type="button"
                    className="participants-close"
                    id="participantsClose"
                    onClick={onCloseModal}
                >
                    <img src="images/cross.svg" alt="Закрыть" />
                </button>
            </div>

            <div className="participants-table-wrapper">
                <table
                    className="participants-table"
                    style={{ display: hasParticipants ? 'table' : 'none' }}
                >
                    <colgroup>
                        <col className="participant-name" />
                        <col className="participant-surname" />
                        <col className="participant-phone" />
                        <col className="participant-email" />
                        <col className="participant-date" />
                        <col className="participant-actions" />
                    </colgroup>

                    <thead>
                        <tr>
                            <th>Имя</th>
                            <th>Фамилия</th>
                            <th>Телефон</th>
                            <th>Почта</th>
                            <th>Время записи</th>
                            <th></th>
                        </tr>
                    </thead>

                    <tbody id="participantsTableBody">
                        {participants.map(participant => (
                            <tr key={participant.userId}>
                                <td>{participant.name || '—'}</td>
                                <td>{participant.surname || '—'}</td>
                                <td>{participant.phoneNumber || '—'}</td>
                                <td>{participant.email || '—'}</td>
                                <td>
                                    {formatRegistrationDate(
                                        participant.registeredAt
                                    )}
                                </td>
                                <td>
                                    {canRemoveParticipants && (
                                        <button
                                            type="button"
                                            className="participant-delete-btn"
                                            onClick={() => handleRemoveParticipant(
                                                participant.userId
                                            )}
                                        >
                                            <img
                                                src="images/trash-can.svg"
                                                alt="Удалить участника"
                                            />
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <div
                    className="participants-empty"
                    id="participantsEmpty"
                    style={{ display: isEmpty ? 'flex' : 'none' }}
                >
                    Нет записанных участников
                </div>
            </div>

            <button
                type="button"
                id="participantsBack"
                className="participants-back"
                onClick={onBack}
            >
                <img src="images/back.svg" alt="Назад" />
            </button>
        </div>
    );
}

export default AdminParticipants;