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

const toArray = (val: unknown): any[] => {
    if (Array.isArray(val)) return val;
    if (val && typeof val === 'object' && Array.isArray((val as any).$values)) {
        return (val as any).$values;
    }
    return [];
};

export const firstNonEmptyArray = <T = any>(...values: unknown[]): T[] => {
    for (const value of values) {
        const array = toArray(value);
        if (array.length > 0) return array as T[];
    }
    return [];
};

export const formatPhoneForBind = (rawPhone: unknown, rawCountryCode?: unknown): string => {
    const phoneArray = toArray(rawPhone);
    const phoneEntry = phoneArray.length > 0 ? phoneArray[0] : rawPhone;
    const phoneRecord = phoneEntry && typeof phoneEntry === 'object' ? (phoneEntry as Record<string, unknown>) : undefined;
    const phoneValue = phoneRecord
        ? (phoneRecord.amsT_MobileNo ??
          phoneRecord.amstsmS_MobileNo ??
          phoneRecord.AMSTSMS_MobileNo ??
          phoneRecord.mobileNo ??
          phoneRecord.MobileNo ??
          phoneRecord.mobileNumber ??
          phoneRecord.MobileNumber ??
          phoneRecord.phone ??
          phoneRecord.guardianPhone)
        : phoneEntry;
    const countryCodeValue = [
        rawCountryCode,
        phoneRecord?.MobileCountryCode,
        phoneRecord?.amstsmS_CountryCode,
        phoneRecord?.AMSTSMS_CountryCode,
        phoneRecord?.countryCode,
        phoneRecord?.mobileCountryCode,
        phoneRecord?.countryDialCode,
        phoneRecord?.dialCode,
        phoneRecord?.guardianCountryCode
    ].find((value) => value != null && String(value).trim() !== '');
    const phone = String(phoneValue ?? '').trim();
    if (!phone || phone === '0') return '';

    const digits = phone.replace(/\D/g, '');
    if (!digits) return '';

    const countryCode = String(countryCodeValue ?? '').replace(/\D/g, '');
    if (countryCode) {
        const localNumber =
            digits === countryCode
                ? ''
                : digits.startsWith(countryCode) && (phone.startsWith('+') || digits.length > 10)
                  ? digits.slice(countryCode.length)
                  : digits;
        return `+${countryCode}${localNumber ? ` ${localNumber}` : ''}`;
    }

    if (phone.startsWith('+')) return `+${digits}`;

    return phone;
};

/**
 * Builds a lookup map of asmaY_Id -> asmaY_Order from an academic year list.
 */
export const buildAcademicYearOrderMap = (items: any[] = []): Map<number, number> => {
    const map = new Map<number, number>();
    if (!Array.isArray(items)) return map;
    for (const item of items) {
        const id = Number(item?.asmaY_Id ?? item?.ASMAY_Id ?? 0);
        const order = Number(item?.asmaY_Order ?? item?.ASMAY_Order);
        if (id > 0 && !Number.isNaN(order)) {
            map.set(id, order);
        }
    }
    return map;
};

/**
 * Sorts academic years in descending order based on ASMAY_Order (fallback: ASMAY_Year desc, ASMAY_Id desc).
 */
export const sortAcademicYearsDesc = <T extends Record<string, any>>(
    years: T[] = [],
    orderMap?: Map<number, number>
): T[] => {
    if (!Array.isArray(years) || years.length === 0) return [];
    return [...years].sort((a, b) => {
        const idA = Number(a?.asmaY_Id ?? a?.ASMAY_Id ?? 0);
        const idB = Number(b?.asmaY_Id ?? b?.ASMAY_Id ?? 0);
        const rawOrderA = orderMap?.get(idA) ?? a?.asmaY_Order ?? a?.ASMAY_Order;
        const rawOrderB = orderMap?.get(idB) ?? b?.asmaY_Order ?? b?.ASMAY_Order;
        const hasOrderA = rawOrderA !== undefined && rawOrderA !== null && !Number.isNaN(Number(rawOrderA));
        const hasOrderB = rawOrderB !== undefined && rawOrderB !== null && !Number.isNaN(Number(rawOrderB));

        if (hasOrderA && hasOrderB) {
            const orderDiff = Number(rawOrderB) - Number(rawOrderA);
            if (orderDiff !== 0) return orderDiff;
        }

        const yearA = String(a?.asmaY_Year ?? a?.ASMAY_Year ?? '');
        const yearB = String(b?.asmaY_Year ?? b?.ASMAY_Year ?? '');
        const yearDiff = yearB.localeCompare(yearA);
        if (yearDiff !== 0) return yearDiff;

        return idB - idA;
    });
};

/**
 * Extracts normalized academic year list from Getdetails response, supporting camelCase, PascalCase, and $values wrappers.
 */
export const extractAcademicYears = (admissionDetails: any): any[] => {
    if (!admissionDetails || typeof admissionDetails !== 'object') return [];
    const candidates = [
        admissionDetails.allAcademicYear,
        admissionDetails.academicYearOnLoad,
        admissionDetails.allAcademicYearList,
        admissionDetails.AllAcademicYear,
        admissionDetails.AcademicYearOnLoad,
        admissionDetails.academicyear
    ];
    for (const candidate of candidates) {
        const arr = toArray(candidate);
        if (arr.length > 0) return sortAcademicYearsDesc(arr);
    }
    return [];
};

/**
 * Resolves the academic year id and display label from selected page state, fallback year list, and Getdetails payload.
 */
export const resolveAcademicYear = ({
    selectedAsmayId,
    selectedAcademicYear,
    academicYearList = [],
    admissionDetails
}: {
    selectedAsmayId?: number | null;
    selectedAcademicYear?: string;
    academicYearList?: any[];
    admissionDetails?: any;
}): { id: number; year: string } => {
    const propYears = sortAcademicYearsDesc(toArray(academicYearList));
    const detailYears = extractAcademicYears(admissionDetails);
    const combinedYears = propYears.length > 0 ? propYears : detailYears;

    if (selectedAsmayId && Number(selectedAsmayId) > 0) {
        const matched =
            propYears.find((y: any) => Number(y?.asmaY_Id ?? y?.ASMAY_Id) === Number(selectedAsmayId)) ||
            detailYears.find((y: any) => Number(y?.asmaY_Id ?? y?.ASMAY_Id) === Number(selectedAsmayId));
        return {
            id: Number(selectedAsmayId),
            year: String(selectedAcademicYear || matched?.asmaY_Year || matched?.ASMAY_Year || '')
        };
    }

    if (selectedAcademicYear) {
        const matched = combinedYears.find((y: any) => (y?.asmaY_Year ?? y?.ASMAY_Year) === selectedAcademicYear);
        return {
            id: Number(matched?.asmaY_Id ?? matched?.ASMAY_Id ?? 0),
            year: selectedAcademicYear
        };
    }

    const activeYear =
        detailYears.find(
            (y: any) => y?.asmaY_ActiveFlag === 1 || y?.asmaY_ActiveFlag === true || y?.ASMAY_ActiveFlag === 1 || y?.ASMAY_ActiveFlag === true
        ) || combinedYears[0];

    if (activeYear) {
        return {
            id: Number(activeYear.asmaY_Id ?? activeYear.ASMAY_Id ?? 0),
            year: String(activeYear.asmaY_Year ?? activeYear.ASMAY_Year ?? '')
        };
    }

    return { id: 0, year: '' };
};

/**
 * Safely extracts the first non-nullish field value from an item across key aliases.
 */
export const pickField = (item: any, ...keys: string[]): any => {
    if (!item || typeof item !== 'object') return undefined;
    for (const key of keys) {
        if (item[key] !== undefined && item[key] !== null) return item[key];
    }
    return undefined;
};
