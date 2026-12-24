'use server';

import { type ApiResponse, api } from '@/lib/apiService';
import { auth } from '@/lib/auth';
import type { IEmployeeDailyTimetableResponse, IEmployeeTimetableResponse } from '@/types/staff-portal/timetable';

/**
 * Fetch employee full timetable details (weekly view, periods, days, allocations)
 */
export async function getEmployeeTimetableDetails(): Promise<ApiResponse<IEmployeeTimetableResponse>> {
    
    // 1. Try IVRMUX controller on default base URL
    try {
        const res = await api.get<IEmployeeTimetableResponse>('portal', '/EmployeeTTFacade/getalldetails');
        if (res?.success && res.data) {
            return res;
        }
    } catch (err: any) {
        console.error('Error fetching employee daily timetable:', err?.message || err);

    }

    return {
        success: false,
        message: 'Failed to fetch timetable details',
        data: null
    };
}

/**
 * Fetch daily timetable details for a selected day (TTMD_Id)
 */
export async function getEmployeeDailyTimetable(ttmd_id: number): Promise<ApiResponse<IEmployeeDailyTimetableResponse>> {
    try {
        const res = await api.get<IEmployeeDailyTimetableResponse>('portal', `/EmployeeTTFacade/getdaily_data/${ttmd_id}`);
        if (res?.success && res.data) {
            return res;
        }
    } catch (err: any) {
        console.error('Error fetching employee daily timetable:', err?.message || err);
    }

    return {
        success: false,
        message: 'Failed to fetch daily timetable data',
        data: null
    };
}
