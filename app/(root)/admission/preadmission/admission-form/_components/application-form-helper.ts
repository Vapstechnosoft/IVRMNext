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
        if (arr.length > 0) return arr;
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
    const propYears = toArray(academicYearList);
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
