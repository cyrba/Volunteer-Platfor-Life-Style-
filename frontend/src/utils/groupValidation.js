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
    '1А': {
        schoolId: '1',
        code: '11.03.04',
        name: 'Электроника и наноэлектроника'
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
    '4А': {
        schoolId: '4',
        code: '15.03.01',
        name: 'Машиностроение'
    },
    '4В': {
        schoolId: '4',
        code: '12.03.02',
        name: 'Оптотехника'
    },
    '5А': {
        schoolId: '5',
        code: '13.03.02',
        name: 'Электроэнергетика и электротехника'
    }
};

export function parseTpuGroup(rawGroup) {
    const group = rawGroup.trim().toUpperCase();
    const normalized = group.replace(/^(З-|О-)/, '');

    const match = normalized.match(/^([0-9])([А-ЯЁ])([0-9])([0-9])$/);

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