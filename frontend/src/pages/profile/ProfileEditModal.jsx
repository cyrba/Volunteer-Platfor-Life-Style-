import { useEffect, useRef, useState } from 'react';
import { parseTpuGroup } from '../../utils/groupValidation.js';
import { showNotice } from '../../utils/notify.js';
import {
    RU_PHONE_PLACEHOLDER,
    formatRuPhone,
    getRuPhoneDigits,
    isValidRuPhone,
} from '../../utils/phoneMask.js';

const TEACHER_DEGREE = 'Преподаватель';
const LOCKED_STUDY_DEGREES = new Set([
    'Магистратура',
    'Аспирантура',
    TEACHER_DEGREE,
]);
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
        schoolId: '10',
        label: 'ЮТИ ТПУ (Юргинский технологический институт)',
    },
    {
        schoolId: '12',
        label: 'Школа общественных наук',
    },
    {
        schoolId: '17',
        label: 'ЮТИ ТПУ (Юргинский технологический институт)',
    },
];
const SCHOOL_LABELS = [...new Set(SCHOOL_OPTIONS.map(option => option.label))];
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

function getFormFromProfile(profile) {
    const isStudyLocked = LOCKED_STUDY_DEGREES.has(profile.degree);
    const group = parseTpuGroup(profile.groupUser || '');
    const derivedSchool = !isStudyLocked && group.valid
        ? getSchoolLabel(group.schoolId)
        : '';

    return {
        name: profile.name || '',
        surname: profile.surname || '',
        registeredDate: profile.registeredDate || '',
        birthDate: profile.birthDate || '',
        email: profile.email || '',
        phoneNumber: formatRuPhone(profile.phoneNumber || ''),
        school: isStudyLocked
            ? ''
            : derivedSchool || profile.school || '',
        degree: profile.degree || '',
        groupUser: isStudyLocked ? '' : profile.groupUser || '',
        direction: isStudyLocked
            ? ''
            : group.valid
                ? group.direction
                : profile.direction || '',
    };
}

function getPhotoPreviewFromProfile(profile) {
    return profile.photoPath
        ? `https://voltpu.ru/${profile.photoPath.replace(/^\//, '')}`
        : '';
}

function ProfileEditModal({ profile, onClose, onSave }) {
    const [form, setForm] = useState(() => getFormFromProfile(profile));

    const [photo, setPhoto] = useState(null);
    const [photoPreview, setPhotoPreview] = useState(() =>
        getPhotoPreviewFromProfile(profile)
    );
    const [photoPreviewLoaded, setPhotoPreviewLoaded] = useState(false);
    const photoPreviewRef = useRef(null);
    const initializedProfileIdRef = useRef(profile?.id);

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

        // Автообновление профиля не должно сбрасывать введённые данные.
        // Переинициализируем форму только при смене пользователя.
        if (profile.id === initializedProfileIdRef.current) return;

        initializedProfileIdRef.current = profile.id;
        setForm(getFormFromProfile(profile));
        setPhoto(null);
        setPhotoPreview(getPhotoPreviewFromProfile(profile));
    }, [profile]);

    if (!profile) return null;

    const isStudyLocked = LOCKED_STUDY_DEGREES.has(form.degree);

    function handleChange(event) {
        const { name, value } = event.target;

        setForm(prev => ({
            ...prev,
            [name]: value,
        }));
    }

    function handlePhoneChange(event) {
        const { value } = event.target;
        const isForeignCountryCode =
            /^\s*\+/.test(value) && !/^\s*\+7/.test(value);

        setForm(prev => ({
            ...prev,
            phoneNumber: formatRuPhone(value, {
                keepPrefix: !isForeignCountryCode,
            }),
        }));
    }

    function handlePhoneBlur(event) {
        const digits = getRuPhoneDigits(event.target.value);

        setForm(prev => ({
            ...prev,
            phoneNumber: digits ? formatRuPhone(digits) : '',
        }));
    }

    function handlePhonePaste(event) {
        const pasted = event.clipboardData.getData('text');

        if (!pasted) return;

        event.preventDefault();

        const compact = pasted.trim().replace(/[\s()-]/g, '');
        const pastedDigits = compact.replace(/\D/g, '');
        const isForeignCountryCode =
            compact.startsWith('+') && !compact.startsWith('+7');
        const hasInvalidLength =
            pastedDigits.length > 11 ||
            (pastedDigits.length === 11 && !/^[78]/.test(pastedDigits));

        if (!pastedDigits) return;

        if (isForeignCountryCode || hasInvalidLength) {
            showNotice({
                text: 'Можно ввести только российский номер в формате +7 XXX XXX-XX-XX',
            });
            return;
        }

        const digits = getRuPhoneDigits(pasted);

        if (!digits) return;

        setForm(prev => ({
            ...prev,
            phoneNumber: formatRuPhone(digits),
        }));
    }

    function handleDegreeChange(event) {
        const { value } = event.target;

        setForm(prev => {
            if (prev.degree === value) return prev;

            return {
                ...prev,
                degree: value,
                school: '',
                groupUser: '',
                direction: '',
            };
        });
    }

    function handleGroupChange(event) {
        if (isStudyLocked) return;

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
        const phoneDigits = getRuPhoneDigits(form.phoneNumber);

        if (phoneDigits && !isValidRuPhone(phoneDigits)) {
            showNotice({
                text: 'Введите российский номер телефона в формате +7 XXX XXX-XX-XX',
            });
            return;
        }

        const normalizedForm = {
            ...form,
            phoneNumber: phoneDigits ? formatRuPhone(phoneDigits) : '',
        };

        if (isStudyLocked) {
            const updatedForm = {
                ...normalizedForm,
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
            showNotice({ text: group.error });
            return;
        }

        if (!form.school.includes(group.school)) {
            showNotice({ text: 'Группа не соответствует выбранной школе' });
            return;
        }

        if (group.level !== form.degree) {
            showNotice({ text: 'Группа не соответствует выбранному уровню образования' });
            return;
        }

        const updatedForm = {
            ...normalizedForm,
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
                            placeholder={RU_PHONE_PLACEHOLDER}
                            inputMode="numeric"
                            autoComplete="tel"
                            onChange={handlePhoneChange}
                            onBlur={handlePhoneBlur}
                            onPaste={handlePhonePaste}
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
                            <option value=""></option>
                            {SCHOOL_LABELS.map(label => (
                                <option key={label} value={label}>
                                    {label}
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
                            placeholder="Введите номер или направление"
                            autoComplete="off"
                            value={form.groupUser}
                            onChange={handleGroupChange}
                            disabled={isStudyLocked}
                        />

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
                            disabled={isStudyLocked}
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