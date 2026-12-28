export const toPrettyEuro = (value: number): string => {
    return value.toLocaleString('it-IT', {
        style: 'currency',
        currency: 'EUR',
        maximumFractionDigits: 2
    });
};

export const toPrettyNumber = (value: number): string => {
    return value.toLocaleString('it-IT', {
        maximumFractionDigits: 2
    });
};

export const toConfigurationObject = <T>(prefix: string, obj: T): Record<string, string | null> => {
    const configurationObject: Record<string, string | null> = {};
    if (obj) {
        (Object.keys(obj) as (keyof T & string)[]).forEach((key) => {
            const capitalizedKey: string = prefix + '_' + key;
            configurationObject[capitalizedKey] = obj[key] !== null ? String(obj[key]) : null;
        });
    }

    return configurationObject;
};
