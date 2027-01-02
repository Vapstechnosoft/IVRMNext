'use server';

import { api } from '@/lib/apiService';
import type { ISaveClgSeatDistributionPayload } from '@/types/college/transactions';

const BASE_URL = '/ClgSeatDistribution';

/** Initial Load: GET /api/ClgSeatDistribution/getalldetails */
export async function getClgSeatDistributionInitialData() {
    try {
        return await api.get<any>('college', `${BASE_URL}/getalldetails`);
    } catch (error) {
        console.error('[Server] getClgSeatDistributionInitialData error:', error);
        return { success: false, message: 'Failed to fetch initial data' } as any;
    }
}

/** Academic Year Change -> Course list: POST /api/ClgSeatDistribution/getCoursedata */
export async function getClgSeatDistributionCourses(data: { ASMAY_Id: number | string }) {
    try {
        return await api.post<any>('college', `${BASE_URL}/getCoursedata`, data.ASMAY_Id);
    } catch (error) {
        console.error('[Server] getClgSeatDistributionCourses error:', error);
        return { success: false, message: 'Failed to fetch courses' } as any;
    }
}

/** Course Change -> Branch list: POST /api/ClgSeatDistribution/getBranchdata */
export async function getClgSeatDistributionBranches(data: { ASMAY_Id: number | string; AMCO_Id: number | string }) {
    try {
        return await api.post<any>('college', `${BASE_URL}/getBranchdata?ASMAY_Id=${data.ASMAY_Id}&AMCO_Id=${data.AMCO_Id}`);
    } catch (error) {
        console.error('[Server] getClgSeatDistributionBranches error:', error);
        return { success: false, message: 'Failed to fetch branches' } as any;
    }
}

/** Branch Change -> Branch Details & Semesters: POST /api/ClgSeatDistribution/getSemesterdata */
export async function getClgSeatDistributionSemesters(data: {
    ASMAY_Id: number | string;
    AMCO_Id: number | string;
    AMB_Id: number | string;
}) {
    try {
        return await api.post<any>('college', `${BASE_URL}/getSemesterdata?ASMAY_Id=${data.ASMAY_Id}&AMCO_Id=${data.AMCO_Id}&AMB_Id=${data.AMB_Id}`);
    } catch (error) {
        console.error('[Server] getClgSeatDistributionSemesters error:', error);
        return { success: false, message: 'Failed to fetch semesters' } as any;
    }
}

/** Search / Get Seat Categories: POST /api/ClgSeatDistribution/get_Category */
export async function getClgSeatDistributionCategories(data: {
    ASMAY_Id: number | string;
    AMCO_Id: number | string;
    AMB_Id: number | string;
}) {
    try {
        return await api.post<any>('college', `${BASE_URL}/get_Category?ASMAY_Id=${data.ASMAY_Id}&AMCO_Id=${data.AMCO_Id}&AMB_Id=${data.AMB_Id}`);
    } catch (error) {
        console.error('[Server] getClgSeatDistributionCategories error:', error);
        return { success: false, message: 'Failed to fetch seat categories' } as any;
    }
}

/** Save Seat Distribution: POST /api/ClgSeatDistribution/savedata */
export async function saveClgSeatDistribution(data: ISaveClgSeatDistributionPayload) {
    try {
        return await api.post<any>('college', `${BASE_URL}/savedata`, data);
    } catch (error) {
        console.error('[Server] saveClgSeatDistribution error:', error);
        return { success: false, message: 'Failed to save seat distribution' } as any;
    }
}
