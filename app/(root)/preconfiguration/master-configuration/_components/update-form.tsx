'use client';

import { Spinner } from '@/components/ui/spinner';
import { useMasterConfigurationEdit } from '@/hooks/preconfiguration/useMasterConfiguration';
import type { IMasterConfiguration, IMasterConfigurationResponse } from '@/types/preconfiguration/master-configuration';
import { useMemo } from 'react';
import MasterConfigurationForm from './add-form';

function normalizeAcademicYears(list: unknown) {
    if (!Array.isArray(list)) return [];
    return (list as any[])
        .map((item) => ({
            ...item,
            asmaY_Id: Number(item?.asmaY_Id ?? item?.ASMAY_Id ?? item?.asmay_Id ?? 0),
            asmaY_Year: String(item?.asmaY_Year ?? item?.ASMAY_Year ?? item?.asmay_Year ?? '').trim()
        }))
        .filter((item) => item.asmaY_Id > 0 && item.asmaY_Year !== '');
}

export default function UpdateMasterConfigurationForm({
    selectedRow,
    response,
    onSuccess
}: {
    selectedRow: IMasterConfiguration;
    response: IMasterConfigurationResponse | undefined;
    onSuccess: () => void;
}) {
    const { data: editData, isLoading, error } = useMasterConfigurationEdit(selectedRow.ispaC_Id);

    const flag =
        editData?.mI_SchoolCollegeFlag ||
        editData?.schoolCollegeFlag ||
        (editData as any)?.SchoolCollegeFlag ||
        response?.mI_SchoolCollegeFlag ||
        response?.schoolCollegeFlag ||
        (response as any)?.SchoolCollegeFlag ||
        'S';

    const editYears = useMemo(() => normalizeAcademicYears(editData?.academicList), [editData?.academicList]);
    const responseYears = useMemo(() => normalizeAcademicYears(response?.academicList), [response?.academicList]);
    const academicList = editYears.length > 0 ? editYears : responseYears;

    const initialData = useMemo(() => {
        if (isLoading) return null;
        const config = editData?.mstConfigList?.[0] || selectedRow;
        if (!config) return null;

        // Map the selected category back for the UI
        const catId =
            config.amC_Id ??
            (config as any).AMC_Id ??
            (config as any).amc_Id ??
            selectedRow.amC_Id ??
            (selectedRow as any).AMC_Id;

        const colCatId =
            config.amcoC_Id ??
            (config as any).AMCOC_Id ??
            (config as any).amcoc_Id ??
            selectedRow.amcoC_Id ??
            (selectedRow as any).AMCOC_Id;

        const isCollege = flag === 'U' || flag === 'C';
        const amC_Id = !isCollege && catId ? Number(catId) : undefined;
        const amcoC_Id = isCollege && colCatId ? Number(colCatId) : undefined;

        const rawYearId = Number(
            config.asmaY_Id ??
                (config as any).ASMAY_Id ??
                (config as any).asmay_Id ??
                selectedRow.asmaY_Id ??
                (selectedRow as any).ASMAY_Id ??
                (selectedRow as any).asmay_Id ??
                0
        );
        const matchedYear =
            (rawYearId > 0 ? academicList.find((y) => y.asmaY_Id === rawYearId) : undefined) ?? academicList[0];
        const asmaY_Id = matchedYear?.asmaY_Id || 0;

        return {
            ...config,
            asmaY_Id,
            amC_Id,
            amcoC_Id,
            // Ensure flags are mapped correctly to camelCase expected by form if backend returns PascalCase or different case
            ispaC_EnquiryApplFlag: config.ispaC_EnquiryApplFlag || 0,
            ispaC_EnqSMSFlag: config.ispaC_EnqSMSFlag || 0,
            ispaC_EnqMailFlag: config.ispaC_EnqMailFlag || 0,
            ispaC_ProsptFeeApp: config.ispaC_ProsptFeeApp || 0,
            ispaC_ProspectusFlag: config.ispaC_ProspectusFlag || 0,
            ispaC_ApplCutOffDateFlag: config.ispaC_ApplCutOffDateFlag || 0,
            ispaC_DOBMaxAgeFlag: config.ispaC_DOBMaxAgeFlag || 0,
            ispaC_DOBMinAgeFlag: config.ispaC_DOBMinAgeFlag || 0,
            ispaC_HostelFlag: config.ispaC_HostelFlag || 0,
            ispaC_TransaportFlag: config.ispaC_TransaportFlag || 0,
            ispaC_SibblingConcessionFlag: config.ispaC_SibblingConcessionFlag || 0,
            ispaC_ParentConcessionFlag: config.ispaC_ParentConcessionFlag || 0,
            ispaC_ECSFlag: config.ispaC_ECSFlag || 0,
            ispaC_GymFlag: config.ispaC_GymFlag || 0,
            ispaC_FatherAliveFlag: config.ispaC_FatherAliveFlag || 0,
            ispaC_MotherAliveFlag: config.ispaC_MotherAliveFlag || 0,
            ispaC_MaritalStatusFlag: config.ispaC_MaritalStatusFlag || 0,
            ispaC_RegFeeFlag: config.ispaC_RegFeeFlag || 0,
            ispaC_RegSMSFlag: config.ispaC_RegSMSFlag || 0,
            ispaC_RegMailFlag: config.ispaC_RegMailFlag || 0,
            ispaC_ApplFeeFlag: config.ispaC_ApplFeeFlag || 0,
            ispaC_ApplSMSFlag: config.ispaC_ApplSMSFlag || 0,
            ispaC_ApplMailFlag: config.ispaC_ApplMailFlag || 0,
            ispaC_Healthapp: config.ispaC_Healthapp || 0,
            ispaC_NoofApplications: config.ispaC_NoofApplications || 1,
            ispaC_ApplNoIncrementBy: config.ispaC_ApplNoIncrementBy || 0,
            ispaC_OralTestSchApplFlag: config.ispaC_OralTestSchApplFlag || 0,
            ispaC_OralTestBy: config.ispaC_OralTestBy || 0,
            ispaC_OralMarksFlag: config.ispaC_OralMarksFlag || 0,
            ispaC_OralByMax_Marks: config.ispaC_OralByMax_Marks || 0,
            ispaC_WrittenTestSchApplFlag: config.ispaC_WrittenTestSchApplFlag || 0,
            ispaC_CommonScheduleFlag: config.ispaC_CommonScheduleFlag || 0,
            ispaC_Transfer_Settings_after_payment_Flag: config.ispaC_Transfer_Settings_after_payment_Flag || 0,
            ispaC_AdmissionTransfer: config.ispaC_AdmissionTransfer || 0,
            ispaC_FeePaymentFlag: config.ispaC_FeePaymentFlag || 0,
            ispaC_Transfer_Settings_Flag: config.ispaC_Transfer_Settings_Flag || 0,
            ispaC_OfflineFee_Flag: config.ispaC_OfflineFee_Flag || 0
        };
    }, [isLoading, editData, selectedRow, flag, academicList]);

    if (isLoading || !initialData) {
        return (
            <div className='flex justify-center p-8'>
                <Spinner className='h-8 w-8' />
            </div>
        );
    }

    if (error) {
        return <div className='p-4 text-center text-red-500'>Failed to load configuration data.</div>;
    }

    // Merge response with edit data specifically for lists if necessary
    const mergedResponse = {
        ...response,
        academicList,
        studentlicategorylist: editData?.studentlicategorylist || response?.studentlicategorylist || [],
        mI_SchoolCollegeFlag: flag,
        schoolCollegeFlag: flag,
        masterConfigList: response?.masterConfigList || [],
        mstConfigList: editData?.mstConfigList || []
    } as IMasterConfigurationResponse;

    return (
        <MasterConfigurationForm
            key={`${selectedRow.ispaC_Id}-${initialData.asmaY_Id}`}
            response={mergedResponse}
            onSuccess={onSuccess}
            initialData={initialData}
        />
    );
}
