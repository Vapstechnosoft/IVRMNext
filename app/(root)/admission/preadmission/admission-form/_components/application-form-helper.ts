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

type ContactRecord = Record<string, unknown>;

const getContactField = (value: unknown, ...keys: string[]): unknown => {
    if (!value || typeof value !== 'object') return undefined;
    const record = value as ContactRecord;
    for (const key of keys) {
        const match = Object.keys(record).find((candidate) => candidate.toLowerCase() === key.toLowerCase());
        if (match && record[match] !== undefined && record[match] !== null && record[match] !== '') return record[match];
    }
    return undefined;
};

const contactCandidates = (value: unknown): unknown[] => {
    const items = toArray(value);
    return items.length > 0 ? items : value == null ? [] : [value];
};

const getFirstContact = (source: unknown, sourceKeys: string[], valueKeys: string[]) => {
    for (const key of sourceKeys) {
        const value = getContactField(source, key);
        for (const candidate of contactCandidates(value)) {
            const contactValue =
                getContactField(candidate, ...valueKeys) ??
                (typeof candidate === 'string' || typeof candidate === 'number' ? candidate : undefined);
            if (contactValue !== undefined && String(contactValue).trim() !== '') return { value: contactValue, entry: candidate };
        }
    }
    return { value: undefined, entry: undefined };
};

const firstEmailValue = (value: unknown): string => {
    if (Array.isArray(value)) {
        for (const item of value) {
            const email = firstEmailValue(item);
            if (email) return email;
        }
        return '';
    }
    if (value && typeof value === 'object') {
        return firstEmailValue(
            getContactField(value, 'emailId', 'amsT_FatheremailId', 'amsT_MotherEmailId', 'amstE_EmailId', 'email', 'emailAddress')
        );
    }
    return String(value ?? '').trim();
};

export const getExpectedPhoneLength = (countryData: unknown): number | undefined => {
    if (!countryData || typeof countryData !== 'object') return undefined;
    const country = countryData as ContactRecord;
    const dialCode = String(
        country.dialCode ??
            country.amstsmS_CountryCode ??
            country.AMSTSMS_CountryCode ??
            country.mobileCountryCode ??
            country.countryCode ??
            country.MobileCountryCode ??
            country.ivrmmC_CountryCode ??
            ''
    ).replace(/\D/g, '');
    const format = country.format;
    if (typeof format !== 'string') return undefined;
    const placeholders = (format.match(/[0-9xX.#]/g) || []).length;
    return placeholders > 0 ? Math.max(placeholders - dialCode.length, 0) : undefined;
};

export const parsePhoneInputChange = (
    phone: string,
    countryData: unknown,
    expectedLength?: number
): { countryCode: string; numberPart: string; formattedPhone: string; expectedLength?: number } => {
    const country = countryData && typeof countryData === 'object' ? (countryData as ContactRecord) : {};
    const countryCode = String(country.dialCode ?? '').replace(/\D/g, '');
    const digits = phone.replace(/\D/g, '');
    const hasExplicitDialCode = Boolean(countryCode && phone.trim().startsWith('+') && digits.startsWith(countryCode));
    const includesDialCode =
        Boolean(countryCode && digits.startsWith(countryCode)) &&
        (hasExplicitDialCode || (expectedLength !== undefined && digits.length > expectedLength));
    const numberPart = includesDialCode ? digits.slice(countryCode.length) : digits;

    return {
        countryCode,
        numberPart,
        formattedPhone: !digits || (countryCode && digits === countryCode) ? '' : countryCode ? `+${countryCode}${numberPart ? ` ${numberPart}` : ''}` : phone.trim(),
        expectedLength
    };
};

export const formatPhoneForBind = (rawPhone: unknown, rawCountryCode?: unknown, expectedLength?: number): string => {
    const phoneKeys = [
        'amsT_MobileNo',
        'amsT_FatherMobleNo',
        'amsT_MotherMobileNo',
        'pasR_FatherMobleNo',
        'pasR_MotherMobleNo',
        'amstG_MobileNo',
        'amstG_GuardianPhoneNo',
        'pasrG_MobileNo',
        'pasrG_GuardianPhoneNo',
        'mobileNo',
        'mobileNumber',
        'phone',
        'guardianPhone'
    ];
    const entries = toArray(rawPhone);
    const candidates = entries.length > 0 ? entries : rawPhone == null ? [] : [rawPhone];
    const phoneEntry = candidates.find(
        (entry) => getContactField(entry, ...phoneKeys) != null || (typeof entry !== 'object' && String(entry).trim() !== '')
    );
    const phoneRecord = phoneEntry && typeof phoneEntry === 'object' ? (phoneEntry as ContactRecord) : undefined;
    const phoneValue = getContactField(phoneEntry, ...phoneKeys) ?? phoneEntry;
    const countryCodeValue =
        rawCountryCode ??
        getContactField(
            phoneRecord,
            'MobileCountryCode',
            'amstsmS_CountryCode',
            'AMSTSMS_CountryCode',
            'countryCode',
            'mobileCountryCode',
            'ivrmmC_CountryCode',
            'countryDialCode',
            'dialCode',
            'guardianCountryCode',
            'amstG_CountryCode',
            'pasrG_CountryCode'
        );
    const countryCode = String(
        (countryCodeValue && typeof countryCodeValue === 'object'
            ? getContactField(countryCodeValue, 'dialCode', 'countryCode', 'ivrmmC_CountryCode')
            : countryCodeValue) ?? ''
    ).replace(/\D/g, '');
    const phone = String(phoneValue ?? '').trim();
    const digits = phone.replace(/\D/g, '');
    if (!digits || phone === '0') return '';
    if (!countryCode) return phone.startsWith('+') ? `+${digits}` : phone;

    const nationalLength = expectedLength ?? getExpectedPhoneLength(phoneRecord);
    const includesDialCode =
        digits.startsWith(countryCode) &&
        (phone.startsWith('+') || (nationalLength !== undefined && digits.length > nationalLength));
    const localNumber = digits === countryCode ? '' : includesDialCode ? digits.slice(countryCode.length) : digits;
    return `+${countryCode}${localNumber ? ` ${localNumber}` : ''}`;
};

export const normalizeParentContactsForEdit = <T extends ContactRecord>(payload: T): T & ContactRecord => {
    const fatherPhoneContact = getFirstContact(
        payload,
        ['multiplemobileno', 'fatherMultipleMobileNoDTO', 'fatherMobileNumbers', 'fatherMobileNo', 'pasR_FatherMobleNo', 'amsT_FatherMobleNo'],
        ['amsT_FatherMobleNo', 'pasR_FatherMobleNo', 'mobileNo', 'mobileNumber', 'phone']
    );
    const motherPhoneContact = getFirstContact(
        payload,
        [
            'multiplemobilenomother',
            'motherMultipleMobileNoDTO',
            'motherMobileNumbers',
            'motherMobileNo',
            'pasR_MotherMobleNo',
            'amsT_MotherMobileNo'
        ],
        ['amsT_MotherMobileNo', 'pasR_MotherMobleNo', 'mobileNo', 'mobileNumber', 'phone']
    );
    const fatherPhone = formatPhoneForBind(
        fatherPhoneContact.entry ?? fatherPhoneContact.value,
        getContactField(payload, 'fatherMobileCountryCode', 'fatherCountryCode', 'amstsmS_CountryCode', 'countryCode')
    );
    const motherPhone = formatPhoneForBind(
        motherPhoneContact.entry ?? motherPhoneContact.value,
        getContactField(payload, 'motherMobileCountryCode', 'motherCountryCode', 'amstsmS_CountryCode', 'countryCode')
    );
    const fatherEmailContact = getFirstContact(
        payload,
        ['multipleemailid', 'fatherMultipleEmailIdDTO', 'fatherEmailIds', 'fatherEmail', 'amsT_FatheremailId', 'fatherEmailId'],
        ['amsT_FatheremailId', 'fatherEmail', 'fatherEmailId', 'emailId', 'email', 'emailAddress', 'amstE_EmailId']
    );
    const motherEmailContact = getFirstContact(
        payload,
        ['multipleemailidmother', 'motherMultipleEmailIdDTO', 'motherEmailIds', 'motherEmail', 'amsT_MotherEmailId', 'motherEmailId'],
        ['amsT_MotherEmailId', 'motherEmail', 'motherEmailId', 'emailId', 'email', 'emailAddress', 'amstE_EmailId']
    );
    const fatherEmail = firstEmailValue(fatherEmailContact.entry ?? fatherEmailContact.value);
    const motherEmail = firstEmailValue(motherEmailContact.entry ?? motherEmailContact.value);
    const data = getContactField(payload, 'data') ?? {};
    const fourthTab = getContactField(payload, 'fourthTab') ?? {};
    const guardianSource =
        getContactField(payload, 'guardian', 'guardians', 'guardianDetails', 'guardianList') ??
        getContactField(data, 'guardian', 'guardians', 'guardianDetails', 'guardianList') ??
        getContactField(fourthTab, 'guardian', 'guardians', 'guardianDetails', 'guardianList') ??
        getContactField(getContactField(data, 'fourthTab') ?? {}, 'guardian', 'guardians', 'guardianDetails', 'guardianList');
    const guardians = toArray(guardianSource).map((value) => {
        const guardian = value && typeof value === 'object' ? (value as ContactRecord) : {};
        return {
            ...guardian,
            guardianName: getContactField(guardian, 'guardianName', 'amstG_GuardianName', 'pasrG_GuardianName', 'amstG_Name', 'pasrG_Name', 'name') ?? '',
            guardianPhone: formatPhoneForBind(
                guardian,
                getContactField(guardian, 'guardianCountryCode', 'amstG_CountryCode', 'pasrG_CountryCode', 'amstsmS_CountryCode', 'countryCode')
            ),
            guardianEmail:
                getContactField(
                    guardian,
                    'guardianEmail',
                    'amstG_GuardianEmailId',
                    'pasrG_GuardianEmailId',
                    'amstG_EmailId',
                    'pasrG_EmailId',
                    'email',
                    'emailId'
                ) ?? '',
            guardianAddress:
                getContactField(
                    guardian,
                    'guardianAddress',
                    'amstG_GuardianAddress',
                    'pasrG_GuardianAddress',
                    'amstG_Address',
                    'pasrG_Address',
                    'address'
                ) ?? ''
        };
    });

    return {
        ...payload,
        fatherMobileNumbers: fatherPhone,
        fatherEmailIds: fatherEmail,
        fatherEmail,
        motherMobileNumbers: motherPhone,
        motherEmailIds: motherEmail,
        motherEmail,
        amsT_FatherMobleNo: fatherPhone,
        pasR_FatherMobleNo: fatherPhone,
        amsT_FatherEmailId: fatherEmail,
        amsT_MotherMobileNo: motherPhone,
        pasR_MotherMobleNo: motherPhone,
        amsT_MotherEmailId: motherEmail,
        ...(guardianSource != null ? { guardian: guardians, guardians } : {})
    };
};

export const firstNonEmptyArray = <T = any>(...values: unknown[]): T[] => {
    for (const value of values) {
        const array = toArray(value);
        if (array.length > 0) return array as T[];
    }
    return [];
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
