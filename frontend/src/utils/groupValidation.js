import {
    TPU_BACHELOR_GROUPS,
    TPU_SPECIALIST_GROUPS,
} from './tpuGroupLists.js';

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
    '10': 'Юргинский технологический институт',
    '12': 'Школа общественных наук',
    '17': 'Юргинский технологический институт'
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
    '10А': {
        schoolId: '10',
        code: '15.03.01',
        name: 'Машиностроение'
    },
    '12А': {
        schoolId: '12',
        code: '43.03.02',
        name: 'Туризм'
    },
    '17В': {
        schoolId: '17',
        code: '09.03.03',
        name: 'Прикладная информатика'
    }
};

export const TPU_SPECIALIST_DIRECTIONS = {
    '04': {
        schoolId: '0',
        code: '18.05.02',
        name: 'Химическая технология материалов современной энергетики'
    },
    '07': {
        schoolId: '0',
        code: '14.05.04',
        name: 'Электроника и автоматика физических установок'
    },
    '121': {
        schoolId: '12',
        code: '45.05.01',
        name: 'Перевод и переводоведение'
    },
    '21': {
        schoolId: '2',
        code: '21.05.02',
        name: 'Прикладная геология'
    },
    '22': {
        schoolId: '2',
        code: '21.05.03',
        name: 'Технология геологической разведки'
    },
    '50': {
        schoolId: '5',
        code: '14.05.02',
        name: 'Атомные станции: проектирование, эксплуатация и инжиниринг'
    }
};

const TPU_BACHELOR_GROUP_OVERRIDES = {
    '150Б61': {
        schoolId: '0',
        directionKey: '0Б',
        yearIndex: 4
    }
};

function getSpecialistGroupDirectionKey(group) {
    return Object.keys(TPU_SPECIALIST_DIRECTIONS)
        .sort((a, b) => b.length - a.length)
        .find(key => {
            if (!group.startsWith(key)) return false;

            return /^[0-9]{2}$/.test(group.slice(key.length));
        });
}

function createBachelorGroupTemplate(template) {
    const override = TPU_BACHELOR_GROUP_OVERRIDES[template];
    let schoolId;
    let directionKey;
    let yearIndex;

    if (override) {
        ({ schoolId, directionKey, yearIndex } = override);
    } else {
        const match = template.match(
            /^([0-9]{1,2})([А-ЯЁ])([0-9])(.+)$/
        );

        if (!match) return null;

        const [, school, directionLetter] = match;
        schoolId = school;
        directionKey = `${school}${directionLetter}`;
        yearIndex = school.length + 1;
    }

    const direction = TPU_DIRECTIONS[directionKey];
    const school = TPU_SCHOOLS[schoolId];

    if (!direction || !school) return null;

    return {
        template,
        yearIndex,
        schoolId,
        school,
        directionKey,
        direction: direction.name,
        directionCode: direction.code,
        level: 'Бакалавриат',
        groupNumber: template
            .slice(yearIndex + 1)
            .replace(/ПИШ$/, '')
    };
}

function createSpecialistGroupTemplate(template) {
    const directionKey = getSpecialistGroupDirectionKey(template);

    if (!directionKey) return null;

    const direction = TPU_SPECIALIST_DIRECTIONS[directionKey];
    const school = TPU_SCHOOLS[direction.schoolId];

    if (!school) return null;

    const yearIndex = directionKey.length;

    return {
        template,
        yearIndex,
        schoolId: direction.schoolId,
        school,
        directionKey,
        direction: direction.name,
        directionCode: direction.code,
        level: 'Специалитет',
        groupNumber: template.slice(yearIndex + 1)
    };
}

const TPU_GROUP_TEMPLATES = [
    ...TPU_BACHELOR_GROUPS.map(createBachelorGroupTemplate),
    ...TPU_SPECIALIST_GROUPS.map(createSpecialistGroupTemplate)
].filter(Boolean);

function findGroupTemplate(group) {
    return TPU_GROUP_TEMPLATES.find(template => {
        if (template.template.length !== group.length) return false;
        if (!/^[0-9]$/.test(group[template.yearIndex] || '')) return false;

        for (let index = 0; index < group.length; index += 1) {
            if (index === template.yearIndex) continue;
            if (group[index] !== template.template[index]) return false;
        }

        return true;
    });
}

function getAllowedAdmissionYearDigits(year = new Date().getFullYear()) {
    return Array.from(
        { length: 4 },
        (_, offset) => String((((year - offset) % 10) + 10) % 10)
    ).sort();
}

export function parseTpuGroup(rawGroup) {
    const group = rawGroup.trim().toUpperCase();
    const normalized = group.replace(/^(З-|О-)/, '');
    const allowedYearDigits = getAllowedAdmissionYearDigits();

    if (!normalized) {
        return {
            valid: false,
            error: 'Некорректный формат группы бакалавриата или специалитета'
        };
    }

    const template = findGroupTemplate(normalized);

    if (!template) {
        return {
            valid: false,
            error: 'Группа не найдена в списке существующих групп на 2026 год'
        };
    }

    const admissionYear = normalized[template.yearIndex];

    if (!allowedYearDigits.includes(admissionYear)) {
        return {
            valid: false,
            error: `Год набора в номере группы должен быть одним из: ${allowedYearDigits.join(', ')}`
        };
    }

    return {
        valid: true,
        group,
        schoolId: template.schoolId,
        school: template.school,
        directionKey: template.directionKey,
        direction: template.direction,
        directionCode: template.directionCode,
        level: template.level,
        admissionYear,
        groupNumber: template.groupNumber
    };
}