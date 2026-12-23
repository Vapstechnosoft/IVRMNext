'use server';

import { api, getSearchParamsUrl } from '@/lib/apiService';
import { auth } from '@/lib/auth';
import { getStudentPortalInformation } from '@/server/staff-portal/fee-online-payment';
import type { ApiSearchparams } from '@/types';
import type { IFeeAcademicYearDropdownList } from '@/types/fees/reports/reports';
import type { IApiResponse, IAttendanceData, IAttendanceYear, ICOEData } from '@/types/student-portal/masters/attendance-details';
import type { IStudentFeedbackList } from '@/types/student-portal/masters/attendance-details';

function unwrapArray(val: any): any[] {
    if (Array.isArray(val)) return val;
    if (val && typeof val === 'object' && Array.isArray(val.$values)) return val.$values;
    return [];
}

function extractAttendanceArray(res: any): any[] {
    if (!res) return [];
    const candidates = [
        res?.data?.attList,
        res?.data?.attlist,
        res?.data?.attendanceList,
        res?.data?.attendancelist,
        res?.data?.attendanceDetails,
        res?.data?.studentAttendanceList,
        res?.data?.data,
        res?.data,
        res?.attList,
        res?.attlist,
        res?.attendanceList,
        res?.attendancelist,
        res?.attendanceDetails,
        res?.studentAttendanceList,
        res
    ];
    for (const candidate of candidates) {
        const arr = unwrapArray(candidate);
        if (arr.length > 0) return arr;
    }
    return [];
}

async function resolveStudentSessionIds(data?: any) {
    const session = await auth();
    let miId = Number(data?.MI_Id ?? data?.mI_Id ?? (session as any)?.mi_id ?? 0) || 0;
    let amstId = Number(data?.AMST_Id ?? data?.amsT_Id ?? data?.amst_id ?? (session as any)?.amst_id ?? (session as any)?.amstid ?? 0) || 0;
    let asmayId = Number(data?.ASMAY_Id ?? data?.asmaY_Id ?? data?.asmay_id ?? (session as any)?.asmay_id ?? (session as any)?.asmayid ?? 0) || 0;

    if (!miId || !amstId || !asmayId) {
        try {
            const portalInfo = await getStudentPortalInformation();
            const infoData = portalInfo?.data && typeof portalInfo.data === 'object' ? portalInfo.data : portalInfo;
            miId = miId || Number(infoData?.mI_Id ?? infoData?.MI_Id ?? infoData?.mi_id ?? 0) || 0;
            amstId = amstId || Number(infoData?.amsT_Id ?? infoData?.amst_Id ?? infoData?.AMST_Id ?? infoData?.amst_id ?? 0) || 0;
            asmayId = asmayId || Number(infoData?.asmY_Id ?? infoData?.asmaY_Id ?? infoData?.ASMAY_Id ?? infoData?.asmay_id ?? 0) || 0;
        } catch {
            // ignore fallback error
        }
    }

    return { MI_Id: miId, AMST_Id: amstId, ASMAY_Id: asmayId };
}

function normalizeYearList(raw: any[], defaultAmstId: number): IAttendanceYear[] {
    return raw
        .map((y: any) => ({
            amsT_Id: Number(y?.amsT_Id ?? y?.amst_Id ?? y?.AMST_Id ?? defaultAmstId ?? 0) || 0,
            asmaY_Id: Number(y?.asmaY_Id ?? y?.ASMAY_Id ?? y?.asmay_Id ?? y?.id ?? 0) || 0,
            asmaY_Year: String(y?.asmaY_Year ?? y?.ASMAY_Year ?? y?.asmay_Year ?? y?.name ?? '').trim(),
            asmaY_Order: Number(y?.asmaY_Order ?? y?.ASMAY_Order ?? y?.order ?? 0) || 0
        }))
        .filter((y) => y.asmaY_Id > 0 && y.asmaY_Year !== '');
}

function normalizeAttendanceRows(raw: any[]): IAttendanceData[] {
    return raw.map((row: any) => {
        const classHeld =
            Number(
                row?.class_held ??
                    row?.CLASS_HELD ??
                    row?.Class_Held ??
                    row?.classHeld ??
                    row?.classesHeld ??
                    row?.workingDays ??
                    row?.asA_ClassHeld ??
                    row?.asa_classheld ??
                    0
            ) || 0;
        const totalPresent =
            Number(
                row?.total_present ??
                    row?.TOTAL_PRESENT ??
                    row?.Total_Present ??
                    row?.totalPresent ??
                    row?.presentDays ??
                    row?.asA_Class_Attended ??
                    row?.asa_class_attended ??
                    0
            ) || 0;
        const rawAbsent = row?.absent_count ?? row?.ABSENT_COUNT ?? row?.Absent_Count ?? row?.absentCount ?? row?.absentDays;
        const absentCount = rawAbsent !== undefined && rawAbsent !== null ? Number(rawAbsent) || 0 : Math.max(0, classHeld - totalPresent);
        const rawScore = row?.score ?? row?.SCORE ?? row?.percentage ?? row?.PERCENTAGE ?? row?.presentPercentage;
        const score =
            rawScore !== undefined && rawScore !== null && !Number.isNaN(Number(rawScore))
                ? Number(Number(rawScore).toFixed(2))
                : classHeld > 0
                  ? Number(((totalPresent / classHeld) * 100).toFixed(2))
                  : 0;

        return {
            month_name: String(
                row?.month_name ?? row?.MONTH_NAME ?? row?.Month_Name ?? row?.monthName ?? row?.months ?? row?.month ?? row?.asA_MonthName ?? ''
            ).trim(),
            class_held: classHeld,
            total_present: totalPresent,
            absent_count: absentCount,
            score,
            absent_dates: String(
                row?.absent_dates ?? row?.ABSENT_DATES ?? row?.Absent_Dates ?? row?.absentDates ?? ''
            ).trim()
        };
    });
}

export async function getAttendanceInitialData(searchParams?: ApiSearchparams) {
    const ids = await resolveStudentSessionIds();
    const url = '/AttendanceDetails/get-academic-dropdown';

    try {
        const response = await api.get<any>('portal', url);
        const rawList = unwrapArray(response?.data ?? response?.attyearlist ?? response);
        const normalized = normalizeYearList(rawList, ids.AMST_Id);
        if (normalized.length > 0) {
            return {
                success: true,
                message: response?.message || 'Success',
                data: normalized,
                total: normalized.length,
                page: 1,
                page_size: normalized.length
            } as IApiResponse<IAttendanceYear[]>;
        }
    } catch {
        // Fallback to AttendanceDetailsFacade/getloaddata
    }

    if (ids.MI_Id > 0 && ids.AMST_Id > 0) {
        try {
            const legacyRes = await api.post<any>('portal', '/AttendanceDetailsFacade/getloaddata', ids);
            const rawLegacy = unwrapArray(legacyRes?.attyearlist ?? legacyRes?.currentyear ?? legacyRes?.data);
            const normalized = normalizeYearList(rawLegacy, ids.AMST_Id);
            if (normalized.length > 0) {
                return {
                    success: true,
                    message: 'Success',
                    data: normalized,
                    total: normalized.length,
                    page: 1,
                    page_size: normalized.length
                } as IApiResponse<IAttendanceYear[]>;
            }
        } catch {
            // ignore fallback failure
        }
    }

    return { success: false, message: 'No academic year data found', data: [], total: 0, page: 0, page_size: 0 } as IApiResponse<IAttendanceYear[]>;
}

export async function getAttendanceData(data: any) {
    const ids = await resolveStudentSessionIds(data);
    const payload = {
        ...data,
        ASMAY_Id: ids.ASMAY_Id,
        MI_Id: ids.MI_Id,
        AMST_Id: ids.AMST_Id
    };

    try {
        const url = '/AttendanceDetails/attendance-list';
        const response = await api.post<any>('portal', url, payload);
        const rawList = extractAttendanceArray(response);
        if (rawList.length > 0) {
            return {
                ...response,
                success: true,
                data: normalizeAttendanceRows(rawList)
            } as IApiResponse<IAttendanceData[]>;
        }
    } catch {
        // Fallback to GET /AttendanceDetails/attendance-list or AttendanceDetailsFacade/getAttdata
    }

    if (ids.ASMAY_Id > 0) {
        try {
            const query = new URLSearchParams({
                ASMAY_Id: String(ids.ASMAY_Id),
                ...(ids.AMST_Id > 0 ? { AMST_Id: String(ids.AMST_Id) } : {}),
                ...(ids.MI_Id > 0 ? { MI_Id: String(ids.MI_Id) } : {})
            }).toString();
            const getRes = await api.get<any>('portal', `/AttendanceDetails/attendance-list?${query}`);
            const rawList = extractAttendanceArray(getRes);
            if (rawList.length > 0) {
                return {
                    ...getRes,
                    success: true,
                    data: normalizeAttendanceRows(rawList)
                } as IApiResponse<IAttendanceData[]>;
            }
        } catch {
            // Fallback to AttendanceDetailsFacade/getAttdata
        }
    }

    if (ids.MI_Id > 0 && ids.AMST_Id > 0 && ids.ASMAY_Id > 0) {
        try {
            const legacyRes = await api.post<any>('portal', '/AttendanceDetailsFacade/getAttdata', payload);
            const rawList = extractAttendanceArray(legacyRes);
            return {
                success: true,
                message: 'Success',
                data: normalizeAttendanceRows(rawList),
                total: rawList.length,
                page: 1,
                page_size: rawList.length
            } as IApiResponse<IAttendanceData[]>;
        } catch {
            // ignore
        }
    }

    return { success: false, message: 'No Record Found', data: [], total: 0, page: 0, page_size: 0 } as IApiResponse<IAttendanceData[]>;
}

export async function getStudentFeedbackList(AMST_Id: number, searchParams?: ApiSearchparams) {
    const urlParams = getSearchParamsUrl(searchParams ?? {}, 'asgfE_FeedBack');
    const url = `/StudentFeedbackForm/feedback-list?AMST_Id=${AMST_Id}&${urlParams}`;
    return await api.get<IStudentFeedbackList[]>('portal', url);
}

export async function saveStudentFeedback(data: any) {
    const url = '/StudentFeedbackForm/save-feedback/';
    return await api.post<any>('portal', url, data);
}

export async function getCOEList(amst_id: number, asmay_id: number, asmcl_id: number, month_id: number, searchParams?: ApiSearchparams) {
    const urlParams = getSearchParamsUrl(searchParams ?? {}, 'coemE_EventName');
    //const url = `/COE/coe-events-list?AMST_Id=${amst_id}&ASMAY_Id=${asmay_id}&ASMCL_Id=${asmcl_id}&Month_Id=${month_id}&${urlParams}`;
    const url = `/COE/coe-events-list?asmcl_id=397&month_id=1&${urlParams}`;

    return await api.get<IApiResponse<ICOEData[]>>('portal', url);
}

export async function getAcademicYeardropdown() {
    const url = '/FeesCommon/academic-year-list';
    return await api.get<IFeeAcademicYearDropdownList[]>('fees', url);
}
