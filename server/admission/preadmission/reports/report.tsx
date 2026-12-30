'use server';

import { api, getSearchParamsUrl } from '@/lib/apiService';
import type { ApiSearchparams } from '@/types';
import type { IConcessionDropDown } from '@/types/admission/preadmission/masters';
import { format } from 'date-fns';
const formatDate = (date?: Date | null) => (date ? format(date, 'yyyy-MM-dd') : undefined);
export async function getStudentTcReport(data: any, searchParams?: ApiSearchparams) {
    const urlParams = getSearchParamsUrl(searchParams ?? {}, '');

    // Strip search_query from URL to prevent backend from filtering/crashing
    const cleanUrlParams = new URLSearchParams(urlParams);
    cleanUrlParams.delete('search_query');
    cleanUrlParams.delete('search_column');

    const url = `/StudentTcReport/GetAdmissionTcReport?${cleanUrlParams.toString()}`;

    // Strip pagination and search from body payload
    const payload = {
        ...data,
        ...searchParams
    };
    delete payload.search_query;
    delete payload.search_column;

    return await api.post<any>('admission', url, payload);
}
export async function getMonthEndReport(data: any) {
    const url = `/monthendreport/GetMonthEndReport?AcayId=${data.ASMAY_Id}&Month=${data.month}&Year=${data.year}&AMC_Id=${data.AMC_Id}`;
    return await api.post<any>('admission', url, data);
}

// reports/report.ts
export async function getExcelMonthEndReport(data: {
    ASMAY_Id: number;
    month: string;
    year: number;
    AMC_Id: number;
}) {
    const url = `/monthendreport/ExportMonthEndReportToExcel?AcayId=${data.ASMAY_Id}&Month=${data.month}&Year=${data.year}&AMC_Id=${data.AMC_Id}`;

    return api.post('admission', url, null, {
        responseType: 'blob'
    });
}

export async function getPreAdmissionMonthEndReport(data: any, searchParams?: ApiSearchparams) {
    const urlParams = getSearchParamsUrl(searchParams ?? {}, 'Name');
    const url = `/PreAdmissionMonthEndReport/GetPreAdmissionMonthEndReport?Year=${data.ASMAY_Id}&Month=${data.month}&Amay=${data.year}&${urlParams}`;
    return await api.post<any>('admission', url, data);
}
const REGISTRATION_REPORT_SEARCH_COLUMNS = 'User_Name,Name,Email_Id,Mob_No';
const REGISTRATION_REPORT_FILTER_KEYS = ['user_Name', 'name', 'email_Id', 'mob_No', 'created_Date'];

function buildRegistrationReportUrl(basePath: string, urlParams: string, data: any) {
    let url = `${basePath}?${urlParams}`;

    // YEAR WISE
    if (data?.academicYearId) {
        url += `&ASMAY_Id=${data.academicYearId}`;
    }

    // BETWEEN DATES — pass each date if available
    if (data?.fromDate !== null && data?.fromDate !== undefined) {
        url += `&From_Date=${data.fromDate}`;
    }

    if (data?.toDate !== null && data?.toDate !== undefined) {
        url += `&To_Date=${data.toDate}`;
    }

    return url;
}

export async function getPreAdmissionRegistrationReport(data: any, searchParams?: ApiSearchparams) {
    const activeParams = searchParams ?? {};
    const searchQuery = typeof activeParams.search_query === 'string' ? activeParams.search_query.trim() : '';
    const requestedColumns = typeof activeParams.search_columns === 'string' ? activeParams.search_columns.trim() : '';
    const defaultSearchColumns = requestedColumns ? undefined : REGISTRATION_REPORT_SEARCH_COLUMNS;

    const urlParams = getSearchParamsUrl(activeParams, defaultSearchColumns);
    const url = buildRegistrationReportUrl('/RegistrationReport/GetRegistrationReport', urlParams, data);

    let primaryResponse: any = null;
    try {
        primaryResponse = await api.post<any>('admission', url, {});
    } catch (error) {
        if (!searchQuery) {
            throw error;
        }
    }

    const primaryRows = primaryResponse?.data?.searchstudentDetails;
    if (!searchQuery || (Array.isArray(primaryRows) && primaryRows.length > 0)) {
        return primaryResponse;
    }

    // Fallback when backend search_column filtering doesn't match name/email/mobile/username
    const unfilteredParams: ApiSearchparams = {
        ...activeParams,
        page: 1,
        page_size: 100000,
        search_query: '',
        search_columns: ''
    };
    const fallbackUrlParams = getSearchParamsUrl(unfilteredParams);
    const fallbackUrl = buildRegistrationReportUrl('/RegistrationReport/GetRegistrationReport', fallbackUrlParams, data);
    const fallbackResponse = await api.post<any>('admission', fallbackUrl, {});
    const allRows = Array.isArray(fallbackResponse?.data?.searchstudentDetails) ? fallbackResponse.data.searchstudentDetails : [];

    const needle = searchQuery.toLowerCase();
    const filterKeys = requestedColumns
        ? requestedColumns
              .split(',')
              .map((col) => col.trim().toLowerCase())
              .filter(Boolean)
        : REGISTRATION_REPORT_FILTER_KEYS.map((col) => col.toLowerCase());

    const filteredRows = allRows.filter((row: any) => {
        if (!row || typeof row !== 'object') return false;
        const lowerKeyValues = Object.entries(row).reduce<Record<string, unknown>>((acc, [key, value]) => {
            acc[key.toLowerCase()] = value;
            return acc;
        }, {});

        return filterKeys.some((key) => {
            const rawValue = lowerKeyValues[key];
            if (rawValue === undefined || rawValue === null) return false;
            const text = String(rawValue).toLowerCase();
            if (text.includes(needle)) return true;

            if (key === 'created_date') {
                const parsedDate = new Date(rawValue as string | number);
                if (!Number.isNaN(parsedDate.getTime())) {
                    return format(parsedDate, 'dd-MM-yyyy').toLowerCase().includes(needle);
                }
            }

            return false;
        });
    });

    const page = Math.max(1, Number(activeParams.page) || 1);
    const pageSize = Math.max(1, Number(activeParams.page_size) || 10);
    const startIndex = (page - 1) * pageSize;
    const pagedRows = filteredRows.slice(startIndex, startIndex + pageSize);

    return {
        ...fallbackResponse,
        success: true,
        data: {
            ...(fallbackResponse?.data || {}),
            searchstudentDetails: pagedRows
        },
        total: filteredRows.length,
        page,
        page_Size: pageSize
    };
}
export async function getPreAdmissionExcelRegistrationReport(data: any, searchParams?: ApiSearchparams) {
    const activeParams = searchParams ?? {};
    const requestedColumns = typeof activeParams.search_columns === 'string' ? activeParams.search_columns.trim() : '';
    const defaultSearchColumns = requestedColumns ? undefined : REGISTRATION_REPORT_SEARCH_COLUMNS;
    const urlParams = getSearchParamsUrl(activeParams, defaultSearchColumns);
    const url = buildRegistrationReportUrl('/RegistrationReport/ExportRegistrationReport', urlParams, data);

    return await api.post<any>('admission', url, {});
}
export async function getPreAdmissionEmailSmsReport(data: any, searchParams?: ApiSearchparams) {
    const urlParams = getSearchParamsUrl(searchParams ?? {}, 'Name');
    let url = `/EmailSmsReport/GetSMSEmailReport?${urlParams}`;

    // YEAR WISE
    if (data?.academicYearId) {
        url += `&ASMAY_Id=${data.academicYearId}`;
    }

    // BETWEEN DATES — pass each date if available
    if (data?.fromDate !== null && data?.fromDate !== undefined) {
        url += `&From_Date=${data.fromDate}`;
    }

    if (data?.toDate !== null && data?.toDate !== undefined) {
        url += `&To_Date=${data.toDate}`;
    }

    return await api.post<any>('admission', url);
}
export async function getStudyCertficateReport(data: any) {
    const url = `/StudyCertificateReport/GetStudyCertificateReport?&ASMAY_Id=${data.ASMAY_Id}&AllOrInd=${data.AllOrInd}&ASMCL_Id=${data.ASMCL_Id}&ASMC_Id=${data.ASMC_Id}&AMST_Id=${data.AMST_Id}`;
    return await api.post<any>('admission', url, data);
}
export async function getCharacterCertficateReport(data: any) {
    const url = `/StudyCertificateReport/GetStudyCertificatestuddetails?&ASMAY_Id=${data.ASMAY_Id}&AllOrInd=${data.AllOrInd}&ASMCL_Id=${data.ASMCL_Id}&ASMC_Id=${data.ASMC_Id}&AMST_Id=${data.AMST_Id}`;
    return await api.post<any>('admission', url, data);
}
export async function generateQRCodeCertificate(data: any) {
    const url = '/StudyCertificate/QRCODECertificates';
    return await api.post<any>('admission', url, data);
}
export async function getConcessionDropdown() {
    const url = '/Classwisestudentdetails/GetConcessionDropdown';
    return await api.get<IConcessionDropDown[]>('admission', url);
}
export async function getclasswiseStudentDetails(
    ASMAY_Id: number,
    studentScope: number,
    fmcC_Id: number,
    payload?: any,
    searchParams?: ApiSearchparams
) {
    const urlParams = getSearchParamsUrl(searchParams ?? {}, 'AMST_FirstName,AMST_RegistrationNo,AMST_Sex,AMST_AdmNo');
    const url = `/Classwisestudentdetails/Getreportdetails?ASMAY_Id=${ASMAY_Id}&Concession_Id=${studentScope}&flag=${fmcC_Id}&${urlParams}`;

    return await api.post<any[]>('admission', url, payload);
}
export async function getAttendanceAbsentSmsReport(
    ASMAY_Id: number,
    from_date: string,
    frequency: string,
    amc_id = 0,
    att_type = 'D',
    searchParams?: ApiSearchparams
) {
    const urlParams = getSearchParamsUrl(searchParams ?? {}, 'AMST_FirstName');
    const url = `/OveralldailyattendanceabsentsmsFacade/GetOverallDailyAbsentAttendance?${urlParams}&ASMAY_Id=${ASMAY_Id}&FromDate=${from_date}&Flag=${frequency}&AMC_Id=${amc_id}&AttType=${att_type}`;
    return await api.post<any>('admission', url);
}

export async function sendAttendanceAbsentSms(data: any) {
    const url = '/OveralldailyattendanceabsentsmsFacade/sendsms';
    return await api.post<any>('admission', url, data);
}

export async function sendAttendanceAbsentEmail(data: any) {
    const url = '/OveralldailyattendanceabsentsmsFacade/sendemail';
    return await api.post<any>('admission', url, data);
}

export async function sendAttendanceAbsentNotice(data: any) {
    const url = '/OveralldailyattendanceabsentsmsFacade/sendsms';
    return await api.post<any>('admission', url, { ...data, flag: 'notice' });
}

export async function sendAttendanceAbsentOTP(data: any) {
    const url = '/Login/ForgotOTPForEmailval';
    return await api.post<any>('admission', url, data);
}

export async function verifyAttendanceAbsentOTP(data: any) {
    const url = '/Login/VerifyEmailOtpgen';
    const response = await api.post<any>('admission', url, data);
    return response;
}

export async function getAttendanceAbsentInitialDetails() {
    const url = '/OveralldailyattendanceabsentsmsFacade/getdetails/';
    return await api.get<any>('admission', url);
}
export async function getAttendanceReport(ASMAY_Id: number, from_date: string, frequency: string, searchParams?: ApiSearchparams) {
    const urlParams = getSearchParamsUrl(searchParams ?? {}, 'AMST_FirstName');
    const flag = frequency === 'twice' ? '1' : frequency === 'once' ? '0' : frequency || '0';
    const url = `/OverallAttendance/GetOverallDailyAttendance?${urlParams}&ASMAY_Id=${ASMAY_Id}&FromDate=${from_date}&Flag=${flag}`;
    return await api.post<any[]>('admission', url);
}
export async function getStudentAttendanceReport(
    ASMAY_Id: number,
    ASMCL_Id: number,
    ASMS_Id: number,
    AMST_Id: number | undefined,
    monthId: number | undefined,
    monthDateWise: number | undefined,
    fromDate: Date | null | undefined,
    toDate: Date | null | undefined,
    dailyDate: Date | null | undefined,
    selectionMode: number,
    studentStatus: number,
    searchParams?: ApiSearchparams
) {
    const urlParams = getSearchParamsUrl(searchParams ?? {}, 'AMST_FirstName');

    let baseUrl = `/StudentAttendanceReport/GetAttendanceMonthwiseData?ASMAY_Id=${ASMAY_Id}&ASMCL_Id=${ASMCL_Id}&ASMS_Id=${ASMS_Id}&RadioType=${studentStatus}&Type=${selectionMode}`;

    if (selectionMode === 2 && AMST_Id) {
        baseUrl += `&AMST_Id=${AMST_Id}`;
    }

    if (studentStatus === 1) {
        baseUrl += `&MonthId=${monthId ?? 0}&DateWise=${monthDateWise ?? 0}`;
    }

    if (studentStatus === 2 && fromDate && toDate) {
        baseUrl += `&FromDate=${formatDate(fromDate)}&ToDate=${formatDate(toDate)}`;
    }

    if (studentStatus === 3 && dailyDate) {
        baseUrl += `&DailyDate=${formatDate(dailyDate)}`;
    }

    const finalUrl = `${baseUrl}&${urlParams}`;

    return await api.post<any[]>('admission', finalUrl);
}

export async function sendStudentAttendanceNotice(data: any) {
    const url = '/StudentAttendanceReport/OnChangeClassAbsent';
    return await api.post<any>('admission', url, data);
}
