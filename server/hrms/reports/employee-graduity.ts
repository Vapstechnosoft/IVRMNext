'use server';

import { api } from '@/lib/apiService';

export interface employeeGraduityRequest {
    hrmgt_ids: number[];
    hrmd_ids: number[];
    hrmdes_ids: number[];
    hrme_id: number;
}

export interface GraduityReportEmployee {
    hrmE_Id: number;
    hrmE_EmployeeFirstName?: string | null;
    hrmE_EmployeeMiddleName?: string | null;
    hrmE_EmployeeLastName?: string | null;
    hrmE_EmployeeCode?: string | null;
}

interface GraduityReportEmployeesResponse {
    success: boolean;
    data: GraduityReportEmployee[];
    message?: string;
}

function isGraduityReportEmployee(value: unknown): value is GraduityReportEmployee {
    if (!value || typeof value !== 'object') return false;
    const employee = value as Record<string, unknown>;
    const firstName = employee.hrmE_EmployeeFirstName;

    return (
        typeof employee.hrmE_Id === 'number' &&
        (firstName === undefined || firstName === null || typeof firstName === 'string')
    );
}

function extractGraduityEmployees(value: unknown): GraduityReportEmployee[] | null {
    if (Array.isArray(value)) {
        const employees: GraduityReportEmployee[] = [];
        for (const employee of value) {
            if (!isGraduityReportEmployee(employee)) return null;
            employees.push(employee);
        }
        return employees;
    }

    if (!value || typeof value !== 'object') return null;
    const response = value as Record<string, unknown>;

    for (const key of ['data', 'employeeNames', '$values']) {
        const employees = extractGraduityEmployees(response[key]);
        if (employees) return employees;
    }

    return null;
}

export async function getEmployeeGraduityReport(data: employeeGraduityRequest) {
    try {
        const response = await api.post<any>('hrms', '/api/ReportHeadwise/GenerateEmployeeGraduity', data);
        if (response.success) {
            return { success: true, data: response.data, message: response.message };
        }
        return { success: false, data: response.data, message: response.message };
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error ? error.message : 'Failed to generate employee gratuity report'
        };
    }
}


export async function getGraduityReportEmployeesByGroupTypeDeptAndDesignation(
    groupTypeIds: number[],
    deptIds: number[],
    desigIds: number[]
): Promise<GraduityReportEmployeesResponse> {
    const requestBody = {
        hrmgt_ids: groupTypeIds,
        hrmd_ids: deptIds,
        hrmdes_ids: desigIds
    };
    const url = '/api/ReportHeadwise/report_employee_profile_get_employee_names';
    try {
        const response = await api.post<unknown>('hrms', url, requestBody);
        if (response && typeof response === 'object' && 'success' in response && response.success === false) {
            return {
                success: false,
                data: [],
                message: typeof response.message === 'string' ? response.message : 'Failed to load employees'
            };
        }

        const employees = extractGraduityEmployees(response);
        if (!employees) {
            return { success: false, data: [], message: 'Employee response was not a valid list' };
        }

        return { success: true, data: employees };
    } catch (error) {
        return {
            success: false,
            data: [],
            message: error instanceof Error ? error.message : 'Failed to load employees'
        };
    }
}
