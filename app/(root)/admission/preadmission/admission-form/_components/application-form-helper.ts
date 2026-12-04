import { calculateAge } from '@/lib/utils';
import type { IadmissionClassDropdown } from '@/types/admission/admission';

export const validateAgeForClass = (dob: Date, classData: IadmissionClassDropdown, config: any): { isValid: boolean; reason?: string } => {
    const cutOffDate = config.ispaC_ApplCutOffDateFlag === 1 ? new Date(config.asmaY_Cut_Of_Date) : new Date();

    // Validate that DOB is not after cutoff date
    if (dob > cutOffDate) {
        return {
            isValid: false,
            reason: 'Date of birth cannot be after the application cutoff date'
        };
    }

    // Additional validation to ensure DOB is valid and not in the future
    if (!dob || Number.isNaN(dob.getTime())) {
        return {
            isValid: false,
            reason: 'Invalid date of birth provided'
        };
    }

    const age = calculateAge(dob, cutOffDate);

    // Check minimum age if flag is enabled
    if (config.ispaC_DOBMinAgeFlag === 1) {
        const minAgeInMonths = classData.asmcL_MinAgeYear * 12 + classData.asmcL_MinAgeMonth;
        const currentAgeInMonths = age.years * 12 + age.months;

        if (currentAgeInMonths < minAgeInMonths) {
            return {
                isValid: false,
                reason: `Minimum age required: ${classData.asmcL_MinAgeYear}y ${classData.asmcL_MinAgeMonth}m ${classData.asmcL_MinAgeDays}d`
            };
        }

        if (currentAgeInMonths === minAgeInMonths && age.days < classData.asmcL_MinAgeDays) {
            return {
                isValid: false,
                reason: `Minimum age required: ${classData.asmcL_MinAgeYear}y ${classData.asmcL_MinAgeMonth}m ${classData.asmcL_MinAgeDays}d`
            };
        }
    }

    // Check maximum age if flag is enabled
    if (config.ispaC_DOBMaxAgeFlag === 1) {
        const maxAgeInMonths = classData.asmcL_MaxAgeYear * 12 + classData.asmcL_MaxAgeMonth;
        const currentAgeInMonths = age.years * 12 + age.months;

        if (currentAgeInMonths > maxAgeInMonths) {
            return {
                isValid: false,
                reason: `Maximum age allowed: ${classData.asmcL_MaxAgeYear}y ${classData.asmcL_MaxAgeMonth}m ${classData.asmcL_MaxAgeDays}d`
            };
        }

        if (currentAgeInMonths === maxAgeInMonths && age.days > classData.asmcL_MaxAgeDays) {
            return {
                isValid: false,
                reason: `Maximum age allowed: ${classData.asmcL_MaxAgeYear}y ${classData.asmcL_MaxAgeMonth}m ${classData.asmcL_MaxAgeDays}d`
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
        if (localDigits.length !== 10 || !/^[6-9]\d{9}$/.test(localDigits) || /^(\d)\1+$/.test(localDigits)) {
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

export const normalizePhoneForBind = (val: unknown, dialCode = '91'): { raw: string; formatted: string } => {
    let resolvedVal = val;
    if (Array.isArray(resolvedVal)) {
        resolvedVal = resolvedVal[0];
    }
    if (resolvedVal !== null && typeof resolvedVal === 'object') {
        const obj = resolvedVal as Record<string, unknown>;
        resolvedVal =
            obj.mobileNo ??
            obj.amsT_MobileNo ??
            obj.amstsmS_MobileNo ??
            obj.mobileNumber ??
            obj.guardianPhone ??
            '';
    }
    if (resolvedVal === null || resolvedVal === undefined) return { raw: '', formatted: '' };
    const str = String(resolvedVal).trim();
    if (!str || str === '0') return { raw: '', formatted: '' };

    const digits = str.replace(/\D/g, '');
    if (!digits || /^0+$/.test(digits)) {
        return { raw: '', formatted: '' };
    }

    const rawDial = String(dialCode ?? '').replace(/\D/g, '');
    const normalizedDialCode = rawDial && rawDial !== '0' ? rawDial : '91';

    if (str.startsWith('+') && /^\+\d/.test(str)) {
        return { raw: digits, formatted: str };
    }

    if (digits.length === 10) {
        return { raw: `${normalizedDialCode}${digits}`, formatted: `+${normalizedDialCode} ${digits}` };
    }

    if (digits.length > normalizedDialCode.length && digits.startsWith(normalizedDialCode)) {
        return {
            raw: digits,
            formatted: `+${normalizedDialCode} ${digits.slice(normalizedDialCode.length)}`
        };
    }

    return { raw: digits, formatted: `+${digits}` };
};
