import { calculateAge } from '@/lib/utils';
import type { IPreadmissionClassDropdown } from '@/types/admission/preadmission/transactions';

export const firstNonEmptyArray = <T = any>(...values: unknown[]): T[] => {
    for (const value of values) {
        const array = Array.isArray(value)
            ? value
            : value && typeof value === 'object' && Array.isArray((value as { $values?: unknown[] }).$values)
              ? (value as { $values: unknown[] }).$values
              : [];
        if (array.length > 0) return array as T[];
    }
    return [];
};

export const validateAgeForClass = (
    dob: Date,
    classData: IPreadmissionClassDropdown,
    config: any
): { isValid: boolean; reason?: string } => {
    // Validate that DOB is valid
    if (!dob || !(dob instanceof Date) || Number.isNaN(dob.getTime())) {
        return {
            isValid: false,
            reason: 'Invalid date of birth provided'
        };
    }

    // If no master configuration exists for the academic year, do not block class selection
    if (!config) {
        return { isValid: true };
    }

    const rawCutOff =
        config.ispaC_ApplCutOffDateFlag === 1 && config.asmaY_Cut_Of_Date ? new Date(config.asmaY_Cut_Of_Date) : new Date();
    const cutOffDate = Number.isNaN(rawCutOff.getTime()) ? new Date() : rawCutOff;

    // Validate that DOB is not after cutoff date
    if (dob > cutOffDate) {
        return {
            isValid: false,
            reason: 'Date of birth cannot be after the application cutoff date'
        };
    }

    const age = calculateAge(dob, cutOffDate);

    // Check minimum age if flag is enabled
    if (config.ispaC_DOBMinAgeFlag === 1) {
        const minYear = Number(classData.asmcL_MinAgeYear) || 0;
        const minMonth = Number(classData.asmcL_MinAgeMonth) || 0;
        const minDays = Number(classData.asmcL_MinAgeDays) || 0;
        const minAgeInMonths = minYear * 12 + minMonth;
        const currentAgeInMonths = age.years * 12 + age.months;

        if (currentAgeInMonths < minAgeInMonths) {
            return {
                isValid: false,
                reason: `Minimum age required: ${minYear}y ${minMonth}m ${minDays}d`
            };
        }

        if (currentAgeInMonths === minAgeInMonths && age.days < minDays) {
            return {
                isValid: false,
                reason: `Minimum age required: ${minYear}y ${minMonth}m ${minDays}d`
            };
        }
    }

    // Check maximum age if flag is enabled
    if (config.ispaC_DOBMaxAgeFlag === 1) {
        const maxYear = Number(classData.asmcL_MaxAgeYear) || 0;
        const maxMonth = Number(classData.asmcL_MaxAgeMonth) || 0;
        const maxDays = Number(classData.asmcL_MaxAgeDays) || 0;
        const maxAgeInMonths = maxYear * 12 + maxMonth;
        const currentAgeInMonths = age.years * 12 + age.months;

        if (currentAgeInMonths > maxAgeInMonths) {
            return {
                isValid: false,
                reason: `Maximum age allowed: ${maxYear}y ${maxMonth}m ${maxDays}d`
            };
        }

        if (currentAgeInMonths === maxAgeInMonths && age.days > maxDays) {
            return {
                isValid: false,
                reason: `Maximum age allowed: ${maxYear}y ${maxMonth}m ${maxDays}d`
            };
        }
    }

    return { isValid: true };
};

export const validateMobileNumber = (
    rawVal: string,
    dialCode?: string,
    expectedDigits?: number,
    countryName?: string
): { isValid: boolean; message?: string } => {
    const digits = rawVal.replace(/\D/g, '');
    if (!digits) {
        return { isValid: false, message: 'Mobile number is required' };
    }

    const cleanDial = (dialCode || '').replace(/\D/g, '');
    const isIndiaByPrefix = rawVal.trim().startsWith('+91') || (digits.length === 12 && digits.startsWith('91'));
    const isIndia = cleanDial === '91' || (!cleanDial && isIndiaByPrefix);

    let localDigits = digits;
    if (cleanDial && digits.startsWith(cleanDial)) {
        localDigits = digits.slice(cleanDial.length);
    } else if (isIndiaByPrefix && digits.startsWith('91')) {
        localDigits = digits.slice(2);
    }

    if (isIndia) {
        if (localDigits.length !== 10 || !/^[6-9]\d{9}$/.test(localDigits)) {
            return {
                isValid: false,
                message: 'Please enter a valid 10-digit mobile number'
            };
        }
        return { isValid: true };
    }

    if (expectedDigits !== undefined && digits.length !== expectedDigits && localDigits.length !== expectedDigits) {
        return {
            isValid: false,
            message: `Mobile number must be exactly ${expectedDigits} digits for ${countryName ?? 'selected country'}`
        };
    }

    if (localDigits.length > 0 && /^(\d)\1+$/.test(localDigits)) {
        return {
            isValid: false,
            message: 'Please enter a valid mobile number'
        };
    }

    return { isValid: true };
};

export const normalizePhoneForBind = (val: unknown): { raw: string; formatted: string } => {
    if (val === null || val === undefined) return { raw: '', formatted: '' };
    const str = String(val).trim();
    if (!str || str === '0') return { raw: '', formatted: '' };

    const digits = str.replace(/\D/g, '');
    if (!digits || /^0+$/.test(digits)) {
        return { raw: str, formatted: str };
    }

    // If explicitly prefixed with '+', preserve the saved country dial code
    if (str.startsWith('+')) {
        return { raw: digits, formatted: str };
    }

    // Saved without '+' country dial code: return as-is without forcing India (+91) or guessing a prefix
    return { raw: digits, formatted: str };
};
