'use server';

import { api } from '@/lib/apiService';
import { auth } from '@/lib/auth';

const BASE_URL = '/CLGSubjectSchemeType';

async function getMiId() {
    const session = (await auth()) as any;
    return Number(session?.mi_id || session?.user?.mi_id || 69);
}

export async function getSchemeTypes() {
    try {
        const miId = await getMiId();
        return await api.post<any>('clg_admission', `${BASE_URL}/getschema`, { MI_Id: miId, mI_Id: miId });
    } catch (error) {
        console.error('[Server] getSchemeTypes error:', error);
        return { success: false, message: 'Failed to fetch scheme types' } as any;
    }
}

export async function saveSchemeType(data: any) {
    const miId = data?.MI_Id || data?.mI_Id || (await getMiId());
    return await api.post<any>('clg_admission', `${BASE_URL}/savetype`, { ...data, MI_Id: miId, mI_Id: miId });
}

export async function toggleSchemeType(data: any) {
    const miId = data?.MI_Id || data?.mI_Id || (await getMiId());
    return await api.post<any>('clg_admission', `${BASE_URL}/activedeactivebatch`, { ...data, MI_Id: miId, mI_Id: miId });
}

export async function getSchemeNames() {
    try {
        const miId = await getMiId();
        return await api.post<any>('clg_admission', `${BASE_URL}/getsubject`, { MI_Id: miId, mI_Id: miId });
    } catch (error) {
        console.error('[Server] getSchemeNames error:', error);
        return { success: false, message: 'Failed to fetch scheme names' } as any;
    }
}

export async function saveSchemeName(data: any) {
    const miId = data?.MI_Id || data?.mI_Id || (await getMiId());
    return await api.post<any>('clg_admission', `${BASE_URL}/savename`, { ...data, MI_Id: miId, mI_Id: miId });
}

export async function toggleSchemeName(data: any) {
    const miId = data?.MI_Id || data?.mI_Id || (await getMiId());
    return await api.post<any>('clg_admission', `${BASE_URL}/activedeactivebatch1`, { ...data, MI_Id: miId, mI_Id: miId });
}

export async function getCombinations() {
    try {
        const miId = await getMiId();
        return await api.post<any>('clg_admission', `${BASE_URL}/getcombination`, { MI_Id: miId, mI_Id: miId });
    } catch (error) {
        console.error('[Server] getCombinations error:', error);
        return { success: false, message: 'Failed to fetch combinations' } as any;
    }
}

export async function saveCombination(data: any) {
    const miId = data?.MI_Id || data?.mI_Id || (await getMiId());
    return await api.post<any>('clg_admission', `${BASE_URL}/savecombination`, { ...data, MI_Id: miId, mI_Id: miId });
}

export async function toggleCombination(data: any) {
    const miId = data?.MI_Id || data?.mI_Id || (await getMiId());
    return await api.post<any>('clg_admission', `${BASE_URL}/activedeactivecomb`, { ...data, MI_Id: miId, mI_Id: miId });
}
