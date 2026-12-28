'use server';

import { api } from '@/lib/apiService';
import type {
    IClgExamMonthEndReportApiResponse,
    IClgExamMonthEndReportPayload
} from './types';

const DEFAULT_MONTHS = [
    { ivrM_Month_Id: 1, ivrM_Month_Name: 'January' },
    { ivrM_Month_Id: 2, ivrM_Month_Name: 'February' },
    { ivrM_Month_Id: 3, ivrM_Month_Name: 'March' },
    { ivrM_Month_Id: 4, ivrM_Month_Name: 'April' },
    { ivrM_Month_Id: 5, ivrM_Month_Name: 'May' },
    { ivrM_Month_Id: 6, ivrM_Month_Name: 'June' },
    { ivrM_Month_Id: 7, ivrM_Month_Name: 'July' },
    { ivrM_Month_Id: 8, ivrM_Month_Name: 'August' },
    { ivrM_Month_Id: 9, ivrM_Month_Name: 'September' },
    { ivrM_Month_Id: 10, ivrM_Month_Name: 'October' },
    { ivrM_Month_Id: 11, ivrM_Month_Name: 'November' },
    { ivrM_Month_Id: 12, ivrM_Month_Name: 'December' }
];

// Helper to extract arrays safely across diverse backend naming conventions
function extractArray(obj: any, keys: string[]): any[] {
    if (!obj) return [];
    if (Array.isArray(obj)) return obj;
    if (typeof obj !== 'object') return [];

    if (obj.data && typeof obj.data === 'object') {
        const nested = extractArray(obj.data, keys);
        if (nested.length > 0) return nested;
    }

    for (const key of keys) {
        const val = obj[key];
        if (Array.isArray(val) && val.length > 0) return val;
        if (val && typeof val === 'object' && Array.isArray(val.$values) && val.$values.length > 0) {
            return val.$values;
        }
    }
    return [];
}

const YEAR_KEYS = [
    'acdlist', 'yearlist', 'yearList', 'academicYearList', 'getyear', 'getYear', 'year_list', 'academicYear', 'allAcademicYear'
];

const MONTH_KEYS = [
    'monthlist', 'monthList', 'getmonth', 'getMonth', 'month_list', 'months', 'allMonths'
];

const EXAM_KEYS = [
    'exammastername', 'examlist', 'examList', 'getexam', 'getExam', 'masterExamList', 'masterexamlist',
    'clgexamlist', 'clg_exam_list', 'exam_list', 'exams', 'allExams', 'allexam', 'allexamlist', 'getexammaster', 'griddata'
];

/**
 * Fetch initial dropdown details (Academic Years, Months, Exams)
 * Endpoint: [HttpGet] /api/ClgExamMonthEndReport/GetdetailsExamDetails
 */
export async function getClgExamMonthEndReportInitialDetails() {
    try {
        let acdlist: any[] = [];
        let monthlist: any[] = [];
        let examlist: any[] = [];

        // 1. Primary GET endpoint for Academic Years, Months, and Exams
        const primaryRes: any = await api.get<IClgExamMonthEndReportApiResponse>(
            'exam',
            '/ClgExamMonthEndReport/GetdetailsExamDetails'
        );
        const primaryData = primaryRes?.data !== undefined ? primaryRes.data : primaryRes;

        if (primaryData && typeof primaryData === 'object') {
            acdlist = extractArray(primaryData, YEAR_KEYS);
            monthlist = extractArray(primaryData, MONTH_KEYS);
            examlist = extractArray(primaryData, EXAM_KEYS);
        }

        // 2. Academic Year fallback endpoints if not returned from primary endpoint
        if (acdlist.length === 0) {
            const yearFallbacks = [
                () => api.get('admission', '/master_class_category/academic_year_drop_down_list'),
                () => api.get('fees', '/fee_class_category/academicyearlist'),
                () => api.get('exam', '/exam_master/get_academic_year_list'),
                () => api.get('timetable', '/TimeTableCommon/GetAcademicYearData'),
                () => api.get('exam', '/ExamMonthEndReport/getdetails/0'),
                () => api.post('exam', '/ClgExamMaster/Getdetails', { mI_Id: 0 })
            ];

            for (const fetcher of yearFallbacks) {
                try {
                    const res: any = await fetcher();
                    const raw = res?.data || res;
                    const found = extractArray(raw, YEAR_KEYS);
                    if (found.length > 0) {
                        acdlist = found;
                        break;
                    }
                } catch {
                    // Continue to next fallback
                }
            }
        }

        // 3. Default months if not returned from backend
        if (monthlist.length === 0) {
            monthlist = DEFAULT_MONTHS;
        }

        return {
            success: true,
            message: '',
            data: {
                acdlist,
                monthlist,
                examlist
            }
        };
    } catch (error: any) {
        return {
            success: false,
            message: error?.message || 'Failed to fetch initial dropdown details',
            data: null
        };
    }
}

/**
 * Fetch Exam Month End Report data based on selected criteria
 * Endpoint: [HttpPost] /api/ClgExamMonthEndReport/Get_month_end_report
 */
export async function getClgExamMonthEndReportData(payload: IClgExamMonthEndReportPayload) {
    try {
        const requestPayload = {
            asmaY_Id: Number(payload.asmaY_Id ?? payload.ASMAY_Id),
            emE_Id: Number(payload.emE_Id ?? payload.EME_Id),
            ivrM_Month_Id: Number(payload.ivrM_Month_Id ?? payload.IVRM_Month_Id),
            year: Number(payload.year ?? new Date().getFullYear())
        };

        const res: any = await api.post<IClgExamMonthEndReportApiResponse>(
            'exam',
            '/ClgExamMonthEndReport/Get_month_end_report',
            requestPayload
        );

        return {
            success: res?.success !== false && res?.status !== false,
            message: res?.message || '',
            data: res?.data !== undefined ? res.data : res
        };
    } catch (error: any) {
        return {
            success: false,
            message: error?.message || 'Failed to fetch exam month end report',
            data: null
        };
    }
}


