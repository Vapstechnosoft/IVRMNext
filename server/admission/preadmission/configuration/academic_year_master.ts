'use server';

import { api, getSearchParamsUrl } from '@/lib/apiService';
import type { ApiSearchparams } from '@/types';
import type { IMasterAcademicYearMasterList, IMasterSetOrderList } from '@/types/admission/preadmission/configaration';

const SEARCH_COLUMNS = 'ASMAY_Year,ASMAY_AcademicYearCode,ASMAY_Order,ASMAY_From_Date,ASMAY_Cut_Of_Date,ASMAY_To_Date';

function isMissingPropertyError(errOrRes: unknown): boolean {
    const msg =
        typeof errOrRes === 'string'
            ? errOrRes
            : (errOrRes as any)?.message || (errOrRes as any)?.errorMessage || '';
    return typeof msg === 'string' && msg.toLowerCase().includes('does not exist on type');
}

function sortByInstitutionName(list: any[], direction: string) {
    const multiplier = direction === 'desc' ? -1 : 1;
    return [...list].sort((a, b) => {
        const nameA = String(a?.mI_Name || a?.institution_name || a?.Institution_name || '');
        const nameB = String(b?.mI_Name || b?.institution_name || b?.Institution_name || '');
        return nameA.localeCompare(nameB) * multiplier;
    });
}

export async function getPreAdmissionYear(searchParams?: ApiSearchparams) {
    const sortColumnMap: Record<string, string> = {
        asmaY_Id: 'ASMAY_Id',
        id: 'ASMAY_Id',
        asmaY_Year: 'ASMAY_Year',
        asmaY_From_Date: 'ASMAY_From_Date',
        asmaY_To_Date: 'ASMAY_To_Date',
        asmaY_Cut_Of_Date: 'ASMAY_Cut_Of_Date',
        asmaY_Order: 'ASMAY_Order',
        mI_Name: 'MI_Name',
        institution_name: 'MI_Name',
        Institution_name: 'MI_Name',
        asmaY_Pre_ActiveFlag: 'ASMAY_Pre_ActiveFlag'
    };

    const rawSortCol = searchParams?.sort_column || '';
    const isInstitutionSort = ['mI_Name', 'institution_name', 'Institution_name', 'MI_Name'].includes(rawSortCol);

    const fetchWithSortColumn = async (sortCol: string) => {
        const mappedSearchParams = searchParams
            ? {
                  ...searchParams,
                  sort_column: sortCol
              }
            : {};
        const urlParams = getSearchParamsUrl(mappedSearchParams, SEARCH_COLUMNS);
        return await api.get<IMasterAcademicYearMasterList[]>('preadmission', `/configuration/academic_year?${urlParams}`);
    };

    const mappedSortCol = rawSortCol ? sortColumnMap[rawSortCol] || rawSortCol : rawSortCol;

    if (!isInstitutionSort) {
        return await fetchWithSortColumn(mappedSortCol);
    }

    // Try valid backend DTO property names first; fall back to client/server-side institution sorting if none exist on AcademicListdto
    for (const candidate of ['MI_Name', 'institution_name']) {
        try {
            const res = await fetchWithSortColumn(candidate);
            if (res?.success === false && isMissingPropertyError(res)) {
                continue;
            }
            return res;
        } catch (err) {
            if (isMissingPropertyError(err)) {
                continue;
            }
            throw err;
        }
    }

    const fallbackRes = await fetchWithSortColumn('');
    const direction = searchParams?.sort_direction === 'desc' ? 'desc' : 'asc';
    const rawData: any = fallbackRes?.data;

    if (Array.isArray(rawData)) {
        return { ...fallbackRes, data: sortByInstitutionName(rawData, direction) };
    }
    if (rawData && typeof rawData === 'object') {
        return {
            ...fallbackRes,
            data: {
                ...rawData,
                ...(Array.isArray(rawData.paginatedList) ? { paginatedList: sortByInstitutionName(rawData.paginatedList, direction) } : {}),
                ...(Array.isArray(rawData.academicList) ? { academicList: sortByInstitutionName(rawData.academicList, direction) } : {})
            }
        };
    }

    return fallbackRes;
}

export async function getPreAdmissionYearEditData(id: number) {
    const url = `/configuration/editdata?ASMAY_Id=${id}`;
    return await api.post<any>('preadmission', url);
}

export async function getPreAdmissionSetOrder() {
    const url = '/configuration/academic_year_set_order_list';
    return await api.get<IMasterSetOrderList[]>('preadmission', url);
}

export async function addOrUpdatePreAdmissionYear(data: any) {
    const url = '/configuration/AddOrUpdateAcademicYear';
    return await api.post<any>('preadmission', url, data);
}
export async function togglePreAdmissionAcademicYear(id: number) {
    const url = `/configuration/academic_year/toggle/${id}`;
    return await api.put('preadmission', url);
}

export async function getInstitutionList() {
    const url = '/configuration/institution_list';
    return await api.get<{ mI_Id: number; mI_Name: string }[]>('preadmission', url);
}

export async function updateAcademicYearSetorder(data: any) {
    const url = '/configuration/academic_year/set_order';
    return await api.put<any>('preadmission', url, data);
}
