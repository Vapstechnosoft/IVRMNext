'use server';

import { api, getSearchParamsUrl } from '@/lib/apiService';
import type { ApiSearchparams } from '@/types';
import type { IMasterEmployeeEarningsDeductionsTypeList } from '@/types/hrms/hrms-config/master';

export async function getMasterEmployeeEarningsDeductionsType(searchParams?: ApiSearchparams) {
    const urlParams = getSearchParamsUrl(searchParams ?? {}, 'hrmedT_EarnDedType');
    const url = `/api/MasterEarningsDeductionsType?${urlParams}`;
    return await api.getArray<IMasterEmployeeEarningsDeductionsTypeList>('hrms', url);
}

export async function addOrUpdateMasterEmployeeEarningsDeductionsType(data: any) {
    const url = '/api/MasterEarningsDeductionsType';
    return await api.post<any>('hrms', url, data);
}

export async function toggleMasterEmployeeEarningsDeductionsType(id: number) {
    const url = `/api/MasterEarningsDeductionsType/ToggleEmployeeEarningsDeductionType/${id}`;
    return await api.put('hrms', url);
}

export async function getMasterEmployeeEarningsDeductionsTypeById(id: number) {
    const url = `/api/MasterEarningsDeductionsType/EmployeeEarningsDeductionTypeById/${id}`;
    return await api.get<IMasterEmployeeEarningsDeductionsTypeList>('hrms', url);
}
