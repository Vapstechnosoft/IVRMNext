'use server';

import { api } from '@/lib/apiService';
import { auth } from '@/lib/auth';

const BASE_URL = '/ClgMasterCategoryFacade';

async function getMiId() {
    const session = (await auth()) as any;
    return Number(session?.mi_id || session?.user?.mi_id || 0);
}

export async function getClgMasterCategoryInitialData(id?: number) {
    try {
        const miId = id || (await getMiId());
        return await api.get<any>('clg_admission', `${BASE_URL}/getalldetails/${miId}`);
    } catch (error) {
        console.error('[Server] getClgMasterCategoryInitialData error:', error);
        return { success: false, message: 'Failed to fetch initial data' } as any;
    }
}

export async function saveClgMasterCategory(data: any) {
    const miId = data?.MI_Id || data?.mI_Id || (await getMiId());
    return await api.post<any>('clg_admission', `${BASE_URL}/Savedetails`, { ...data, MI_Id: miId, mI_Id: miId });
}

export async function deactivateClgMasterCategory(data: any) {
    const miId = data?.MI_Id || data?.mI_Id || (await getMiId());
    return await api.post<any>('clg_admission', `${BASE_URL}/deactivate`, { ...data, MI_Id: miId, mI_Id: miId });
}
