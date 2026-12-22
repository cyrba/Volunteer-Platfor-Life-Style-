import { useEffect, useState } from 'react';
import ProfileEditModal from './ProfileEditModal.jsx';
import { updateProfile } from '../../api/authApi.js';
import { compressPhoto } from '../../utils/photoProcessing.js';
import { showNotice } from '../../utils/notify.js';
import { redirectToHome } from '../../utils/navigation.js';

function formatDisplayDate(value) {
    if (!value) return '—';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString('ru-RU');
}

function ProfileInfo({ profile, onProfileUpdated }) {
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [avatarLoaded, setAvatarLoaded] = useState(false);

    const avatarUrl = profile?.photoPath
        ? `https://voltpu.ru/${profile.photoPath.replace(/^\//, '')}`
        : '';

    useEffect(() => {
        setAvatarLoaded(false);
    }, [avatarUrl]);

    if (!profile) return null;

    const fullName = `${profile.name || ''} ${profile.surname || ''}`.trim();

    async function handleSave(form, photo) {
        try {
            const formData = new FormData();

            formData.append('name', form.name);
            formData.append('surname', form.surname);
            formData.append('phoneNumber', form.phoneNumber);
            formData.append('school', form.school);
            formData.append('degree', form.degree);
            formData.append('groupUser', form.groupUser);
            formData.append('direction', form.direction);

            if (form.birthDate) {
                formData.append('birthDate', form.birthDate);
            }

            if (photo) {
                const compressedPhoto = await compressPhoto(photo, {
                    maxSize: 512,
                    quality: 0.82,
                });

                formData.append(
                    'photo',
                    compressedPhoto,
                    compressedPhoto.name
                );
            }

            const updatedProfile = await updateProfile(formData);

            onProfileUpdated(updatedProfile);
            setIsEditOpen(false);
            showNotice({ text: 'Изменения успешно сохранены!' });
        } catch (error) {
            console.error('Ошибка сохранения профиля:', error);

            if (error?.status === 401) {
                redirectToHome();
                return;
            }

            showNotice({ text: error.message || 'Не удалось сохранить профиль' });
        }
    }

    return (
        <>
            <div className="profile-card">
                <div className="profile-avatar">
                    {avatarUrl && (
                        <img
                            className={
                                avatarLoaded
                                    ? 'profile-avatar-image fade-photo loaded'
                                    : 'profile-avatar-image fade-photo'
                            }
                            src={avatarUrl}
                            alt=""
                            decoding="async"
                            fetchPriority="high"
                            onLoad={() => setAvatarLoaded(true)}
                        />
                    )}
                </div>

                <div className="profile-info">
                    <h2 className="profile-name">{fullName || '—'}</h2>

                    <p>Дата регистрации: <b>{formatDisplayDate(profile.registeredDate)}</b></p>
                    <p>Дата рождения: <b>{formatDisplayDate(profile.birthDate)}</b></p>
                    <p>Email: <b>{profile.email || '—'}</b></p>
                    <p>Телефон: <b>{profile.phoneNumber || '—'}</b></p>
                </div>

                <div className="profile-divider"></div>

                <div className="profile-study">
                    <p>Уровень образования: <b>{profile.degree || '—'}</b></p>
                    <p>Школа: <b>{profile.school || '—'}</b></p>
                    <p>Номер группы: <b>{profile.groupUser || '—'}</b></p>
                    <p>Направление подготовки: <b>{profile.direction || '—'}</b></p>
                </div>

                <button
                    className="profile-edit"
                    type="button"
                    aria-label="Редактировать"
                    onClick={() => setIsEditOpen(true)}
                >
                    <img src="images/pencil.svg" alt="" />
                </button>
            </div>

            {isEditOpen && (
                <ProfileEditModal
                    profile={profile}
                    onClose={() => setIsEditOpen(false)}
                    onSave={handleSave}
                />
            )}
        </>
    );
}

export default ProfileInfo;