export const TPU_SCHOOLS = {
    '0': 'Инженерная школа ядерных технологий',
    '1': 'Инженерная школа неразрушающего контроля и безопасности',
    '2': 'Инженерная школа природных ресурсов',
    '3': 'Школа инженерного предпринимательства',
    '4': 'Инженерная школа новых производственных технологий',
    '5': 'Инженерная школа энергетики',
    '6': 'Инженерная школа «Интеллектуальные энергетические системы»',
    '8': 'Инженерная школа информационных технологий и робототехники',
    '9': 'Исследовательская школа химических и биомедицинских технологий',
    '12': 'Школа общественных наук'
};

export const TPU_DIRECTIONS = {
    '0А': {
        schoolId: '0',
        code: '14.03.02',
        name: 'Ядерные физика и технологии'
    },
    '0Б': {
        schoolId: '0',
        code: '03.03.02',
        name: 'Физика'
    },
    '0В': {
        schoolId: '0',
        code: '01.03.02',
        name: 'Прикладная математика и информатика'
    },
    '1А': {
        schoolId: '1',
        code: '11.03.04',
        name: 'Электроника и наноэлектроника'
    },
    '1Б': {
        schoolId: '1',
        code: '12.03.01',
        name: 'Приборостроение'
    },
    '1В': {
        schoolId: '1',
        code: '15.03.04',
        name: 'Автоматизация технологических процессов и производств'
    },
    '1Г': {
        schoolId: '1',
        code: '27.03.02',
        name: 'Управление качеством'
    },
    '1Д': {
        schoolId: '1',
        code: '12.03.04',
        name: 'Биотехнические системы и технологии'
    },
    '1Е': {
        schoolId: '1',
        code: '20.03.01',
        name: 'Техносферная безопасность'
    },
    '2Б': {
        schoolId: '2',
        code: '21.03.01',
        name: 'Нефтегазовое дело'
    },
    '2Г': {
        schoolId: '2',
        code: '05.03.06',
        name: 'Экология и природопользование'
    },
    '2Д': {
        schoolId: '2',
        code: '18.03.01',
        name: 'Химическая технология'
    },
    '2Е': {
        schoolId: '2',
        code: '15.03.02',
        name: 'Технологические машины и оборудование'
    },
    '2У': {
        schoolId: '2',
        code: '21.03.02',
        name: 'Землеустройство и кадастры'
    },
    '2Э': {
        schoolId: '2',
        code: '20.03.01',
        name: 'Техносферная безопасность'
    },
    '3А': {
        schoolId: '3',
        code: '38.03.02',
        name: 'Менеджмент'
    },
    '3Б': {
        schoolId: '3',
        code: '38.03.01',
        name: 'Экономика'
    },
    '3Н': {
        schoolId: '3',
        code: '27.03.05',
        name: 'Инноватика'
    },
    '4А': {
        schoolId: '4',
        code: '15.03.01',
        name: 'Машиностроение'
    },
    '4Б': {
        schoolId: '4',
        code: '22.03.01',
        name: 'Материаловедение и технологии материалов'
    },
    '4В': {
        schoolId: '4',
        code: '12.03.02',
        name: 'Оптотехника'
    },
    '4Г': {
        schoolId: '4',
        code: '18.03.01',
        name: 'Химическая технология'
    },
    '4Д': {
        schoolId: '4',
        code: '19.03.01',
        name: 'Биотехнология'
    },
    '5А': {
        schoolId: '5',
        code: '13.03.02',
        name: 'Электроэнергетика и электротехника'
    },
    '5Б': {
        schoolId: '5',
        code: '13.03.01',
        name: 'Теплоэнергетика и теплотехника'
    },
    '6В': {
        schoolId: '6',
        code: '09.03.01',
        name: 'Информатика и вычислительная техника'
    },
    '8В': {
        schoolId: '8',
        code: '09.03.01',
        name: 'Информатика и вычислительная техника'
    },
    '8К': {
        schoolId: '8',
        code: '09.03.04',
        name: 'Программная инженерия'
    },
    '8Д': {
        schoolId: '8',
        code: '09.03.03',
        name: 'Прикладная информатика'
    },
    '8И': {
        schoolId: '8',
        code: '09.03.02',
        name: 'Информационные системы и технологии'
    },
    '8Е': {
        schoolId: '8',
        code: '15.03.06',
        name: 'Мехатроника и робототехника'
    },
    '8Т': {
        schoolId: '8',
        code: '15.03.04',
        name: 'Автоматизация технологических процессов и производств'
    },
    '12А': {
        schoolId: '12',
        code: '43.03.02',
        name: 'Туризм'
    }
};

function getAllowedAdmissionYearDigits(year = new Date().getFullYear()) {
    return Array.from(
        { length: 4 },
        (_, offset) => String((((year - offset) % 10) + 10) % 10)
    ).sort();
}

export function parseTpuGroup(rawGroup) {
    const group = rawGroup.trim().toUpperCase();
    const normalized = group.replace(/^(З-|О-)/, '');

    const match = normalized.match(/^([0-9]{1,2})([А-ЯЁ])([0-9])([0-9])$/);

    if (!match) {
        return {
            valid: false,
            error: 'Некорректный формат группы бакалавриата'
        };
    }

    const [, schoolId, directionLetter, admissionYear, groupNumber] = match;

    const directionKey = `${schoolId}${directionLetter}`;
    const direction = TPU_DIRECTIONS[directionKey];
    const school = TPU_SCHOOLS[schoolId];

    if (!school) {
        return { valid: false, error: 'Школа не найдена' };
    }

    if (!direction) {
        return { valid: false, error: 'Направление не найдено в справочнике' };
    }

    const allowedYearDigits = getAllowedAdmissionYearDigits();

    if (!allowedYearDigits.includes(admissionYear)) {
        return {
            valid: false,
            error: `Третья цифра группы (год набора) должна быть одной из: ${allowedYearDigits.join(', ')}`
        };
    }

    return {
        valid: true,
        group,
        schoolId,
        school,
        directionKey,
        direction: direction.name,
        directionCode: direction.code,
        level: 'Бакалавриат',
        admissionYear,
        groupNumber
    };
}