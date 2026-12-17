
import { useEffect, useRef, useState } from 'react';
import { parseTpuGroup } from '../../utils/groupValidation.js';

const TEACHER_DEGREE = 'Преподаватель';
const SCHOOL_OPTIONS = [
    {
        schoolId: '0',
        label: 'ИЯТШ (Инженерная школа ядерных технологий)',
    },
    {
        schoolId: '1',
        label: 'ИШНКБ (Инженерная школа неразрушающего контроля и безопасности)',
    },
    {
        schoolId: '2',
        label: 'ИШПР (Инженерная школа природных ресурсов)',
    },
    {
        schoolId: '3',
        label: 'ШИП (Школа инженерного предпринимательства)',
    },
    {
        schoolId: '4',
        label: 'ИШНПТ (Инженерная школа новых производственных технологий)',
    },
    {
        schoolId: '5',
        label: 'ИШЭ (Инженерная школа энергетики)',
    },
    {
        schoolId: '6',
        label: 'Инженерная школа «Интеллектуальные энергетические системы»',
    },
    {
        schoolId: '8',
        label: 'ИШИТР (Инженерная школа информационных технологий и робототехники)',
    },
    {
        schoolId: '9',
        label: 'Исследовательская школа химических и биомедицинских технологий',
    },
    {
        schoolId: '12',
        label: 'Школа общественных наук',
    },
];
const DEGREE_OPTIONS = [
    'Бакалавриат',
    'Специалитет',
    'Магистратура',
    'Аспирантура',
    TEACHER_DEGREE,
];

function getSchoolLabel(schoolId) {
    return (
        SCHOOL_OPTIONS.find(option => option.schoolId === schoolId)?.label ||
        ''
    );
}

function ProfileEditModal({ profile, onClose, onSave }) {
    const [form, setForm] = useState({
        name: '',
        surname: '',
        registeredDate: '',
        birthDate: '',
        email: '',
        phoneNumber: '',
        school: '',
        degree: '',
        groupUser: '',
        direction: '',
    });

    const [photo, setPhoto] = useState(null);
    const [photoPreview, setPhotoPreview] = useState('');
    const [photoPreviewLoaded, setPhotoPreviewLoaded] = useState(false);
    const photoPreviewRef = useRef(null);

    useEffect(() => {
        setPhotoPreviewLoaded(false);

        // Фото из профиля часто уже в кэше браузера: onLoad может не сработать.
        const image = photoPreviewRef.current;

        if (image?.complete && image.naturalWidth > 0) {
            setPhotoPreviewLoaded(true);
        }
    }, [photoPreview]);

    useEffect(() => {
        if (!profile) return;

        const isTeacher = profile.degree === TEACHER_DEGREE;
        const group = parseTpuGroup(profile.groupUser || '');
        const derivedSchool = !isTeacher && group.valid
            ? getSchoolLabel(group.schoolId)
            : '';

        setForm({
            name: profile.name || '',
            surname: profile.surname || '',
            registeredDate: profile.registeredDate || '',
            birthDate: profile.birthDate || '',
            email: profile.email || '',
            phoneNumber: profile.phoneNumber || '',
            school: isTeacher
                ? ''
                : derivedSchool || profile.school || '',
            degree: profile.degree || '',
            groupUser: isTeacher ? '' : profile.groupUser || '',
            direction: isTeacher
                ? ''
                : group.valid
                    ? group.direction
                    : profile.direction || '',
        });

        setPhoto(null);
        setPhotoPreview(
            profile.photoPath
                ? `https://voltpu.ru/${profile.photoPath.replace(/^\//, '')}`
                : ''
        );
    }, [profile]);

    if (!profile) return null;

    const isTeacher = form.degree === TEACHER_DEGREE;

    function handleChange(event) {
        const { name, value } = event.target;

        setForm(prev => ({
            ...prev,
            [name]: value,
        }));
    }

    function handleDegreeChange(event) {
        const { value } = event.target;

        setForm(prev => ({
            ...prev,
            degree: value,
            ...(value === TEACHER_DEGREE
                ? { school: '', groupUser: '', direction: '' }
                : {}),
        }));
    }

    function handleGroupChange(event) {
        const { value } = event.target;
        const group = parseTpuGroup(value);

        setForm(prev => ({
            ...prev,
            groupUser: value,
            school: group.valid ? getSchoolLabel(group.schoolId) : '',
            direction: group.valid ? group.direction : '',
        }));
    }

    function handlePhotoChange(event) {
        const file = event.target.files[0];

        if (!file) return;

        setPhoto(file);
        setPhotoPreview(URL.createObjectURL(file));
    }

    function handleSave() {
        if (form.degree === TEACHER_DEGREE) {
            const updatedForm = {
                ...form,
                school: '',
                groupUser: '',
                direction: '',
            };

            setForm(updatedForm);
            onSave(updatedForm, photo);
            return;
        }

        const group = parseTpuGroup(form.groupUser);

        if (!group.valid) {
            alert(group.error);
            return;
        }

        if (!form.school.includes(group.school)) {
            alert('Группа не соответствует выбранной школе');
            return;
        }

        if (group.level !== form.degree) {
            alert('Группа не соответствует выбранному уровню образования');
            return;
        }

        const updatedForm = {
            ...form,
            direction: group.direction,
        };

        setForm(updatedForm);
        onSave(updatedForm, photo);
    }

    return (
        <div className="profile-modal-overlay active" onClick={onClose}>
            <div className="profile-modal" onClick={e => e.stopPropagation()}>
                <button
                    className="profile-modal-close"
                    type="button"
                    onClick={onClose}
                    aria-label="Закрыть"
                >
                    <img src="images/cross.svg" alt="" />
                </button>

                <div className="profile-modal-left">
                    <h2 className="profile-modal-title">
                        Личная информация
                    </h2>

                    <form
                        id="profileForm"
                        className="profile-form"
                        autoComplete="off"
                    >
                        <div className="profile-form-row">
                            <div className="profile-form-group">
                                <label htmlFor="pfName">Имя</label>
                                <input
                                    type="text"
                                    id="pfName"
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="profile-form-group">
                                <label htmlFor="pfSurname">Фамилия</label>
                                <input
                                    type="text"
                                    id="pfSurname"
                                    name="surname"
                                    value={form.surname}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>

                        <label htmlFor="pfRegDate">
                            Дата регистрации
                        </label>
                        <input
                            type="date"
                            id="pfRegDate"
                            value={form.registeredDate}
                            disabled
                            readOnly
                        />

                        <label htmlFor="pfBirth">Дата рождения</label>
                        <input
                            type="date"
                            id="pfBirth"
                            name="birthDate"
                            value={form.birthDate}
                            onChange={handleChange}
                        />

                        <label htmlFor="pfEmail">E-mail</label>
                        <input
                            type="email"
                            id="pfEmail"
                            value={form.email}
                            disabled
                            readOnly
                        />

                        <label htmlFor="pfPhone">Телефон</label>
                        <input
                            type="tel"
                            id="pfPhone"
                            name="phoneNumber"
                            value={form.phoneNumber}
                            onChange={handleChange}
                        />

                        <input
                            type="file"
                            id="pfPhotoInput"
                            accept="image/jpeg,image/png,image/webp"
                            hidden
                            onChange={handlePhotoChange}
                        />

                        <button
                            type="button"
                            className="profile-photo-link"
                            onClick={() =>
                                document.getElementById('pfPhotoInput').click()
                            }
                        >
                            <img src="images/folder.svg" alt="" />
                            <span>Изменить фотографию профиля</span>
                        </button>
                    </form>
                </div>

                <div className="profile-modal-right">
                    <h3 className="profile-modal-subtitle">
                        Фото профиля
                    </h3>

                    <div className="profile-modal-avatar">
                        {photoPreview && (
                            <img
                                ref={photoPreviewRef}
                                className={
                                    photoPreviewLoaded
                                        ? 'profile-avatar-image fade-photo loaded'
                                        : 'profile-avatar-image fade-photo'
                                }
                                src={photoPreview}
                                alt=""
                                decoding="async"
                                onLoad={() => setPhotoPreviewLoaded(true)}
                            />
                        )}
                    </div>

                    <h3 className="profile-modal-subtitle">
                        Информация об обучении
                    </h3>

                    <div className="profile-study-box">
                        <label className="study-label" htmlFor="pfDegree">
                            Уровень образования:
                        </label>

                        <select
                            className="study-input"
                            id="pfDegree"
                            name="degree"
                            form="profileForm"
                            value={form.degree}
                            onChange={handleDegreeChange}
                        >
                            <option value="">Выберите уровень образования</option>
                            {DEGREE_OPTIONS.map(degree => (
                                <option key={degree} value={degree}>
                                    {degree}
                                </option>
                            ))}
                        </select>

                        <label className="study-label" htmlFor="pfSchool">
                            Школа:
                        </label>

                        <select
                            className="study-input"
                            id="pfSchool"
                            name="school"
                            form="profileForm"
                            value={form.school}
                            title={form.school}
                            disabled
                        >
                            <option value="">Выберите школу</option>
                            {SCHOOL_OPTIONS.map(option => (
                                <option
                                    key={option.schoolId}
                                    value={option.label}
                                >
                                    {option.label}
                                </option>
                            ))}
                        </select>

                        <label className="study-label" htmlFor="pfGroup">
                            Номер группы:
                        </label>

                        <input
                            className="study-input"
                            type="text"
                            id="pfGroup"
                            name="groupUser"
                            form="profileForm"
                            list="groupList"
                            placeholder="Введите номер или направление"
                            autoComplete="off"
                            value={form.groupUser}
                            onChange={handleGroupChange}
                            disabled={isTeacher}
                        />

                        <datalist id="groupList"></datalist>

                        <label className="study-label" htmlFor="pfDirection">
                            Направление подготовки:
                        </label>

                        <input
                            className="study-input"
                            type="text"
                            id="pfDirection"
                            name="direction"
                            form="profileForm"
                            value={form.direction}
                            readOnly
                            disabled={isTeacher}
                        />
                    </div>

                    <button
                        type="button"
                        form="profileForm"
                        className="profile-save-btn"
                        onClick={handleSave}
                    >
                        <span>Сохранить изменения</span>
                    </button>
                </div>
            </div>
        </div>
    );
}

export default ProfileEditModal;
