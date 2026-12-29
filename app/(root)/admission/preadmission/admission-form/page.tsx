'use client';

import { Button } from '@/components/ui/button';
import { GenericDataTable, useDataTableProps } from '@/components/ui/data-table/generic-data-table';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { FormProvider, useFormContext } from '@/components/ui/form/form-provider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { IadmissionStudentApplicationList } from '@/types/admission/admission';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, X } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useQueryState } from 'nuqs';
import React, { useEffect, useMemo, useState } from 'react';
import AddStudentAdmissionForm from './_components/add-form';
import { buildAcademicYearOrderMap, extractAcademicYears, sortAcademicYearsDesc } from './_components/application-form-helper';
import { studentApplicationColumns } from './_components/columns';
import ApplicationFormSuccessDialog from './_components/success-dialog';

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function StudentApplicationPage(props: {
    searchParams: SearchParams;
}) {
    const searchParams = (React as any).use(props.searchParams);
    const [selectedAsmayId, setSelectedAsmayId] = useState<number | null>(null);
    const [hasUserSelectedYear, setHasUserSelectedYear] = useState(false);
    // const { data: activePreadmission } = useGetAllAdmissionLists();
    const { data: academicYearData, isLoading: loadingYears } = useFeeDefaulterReport();
    const { data: admissionDetails, isLoading: loadingAdmissionDetails } = useAdmissionFormDetails();
    const { data: setOrderData, isLoading: loadingSetOrder } = usePreAdmissionAcademicYearSetOrder();
    const { data: response, isLoading, error, refetch } = useGetAllAdmissionLists(Number(selectedAsmayId), searchParams);
    const { data: masterConfig } = useAcademicYearMasterConfiguration(0);

    const academicYearOrderMap = useMemo(() => {
        const raw = setOrderData?.data;
        const orderList = Array.isArray(raw)
            ? raw
            : (raw as any)?.academic_year_order_list || (raw as any)?.records || [];
        return buildAcademicYearOrderMap(orderList);
    }, [setOrderData]);

    const sortedAcademicYears = useMemo(() => {
        const rawFees = academicYearData?.data as any;
        const feesList = Array.isArray(rawFees)
            ? rawFees
            : Array.isArray(rawFees?.$values)
                ? rawFees.$values
                : [];

        const detailList = extractAcademicYears(admissionDetails);

        const rawOrder = setOrderData?.data as any;
        const orderList = Array.isArray(rawOrder)
            ? rawOrder
            : rawOrder?.academic_year_order_list || rawOrder?.records || [];

        const baseList = feesList.length > 0 ? feesList : detailList.length > 0 ? detailList : orderList;
        if (!Array.isArray(baseList) || baseList.length === 0) return [];

        const enrichedList = baseList
            .map((item: any) => {
                const id = Number(item?.asmaY_Id ?? item?.ASMAY_Id ?? 0);
                const year = String(item?.asmaY_Year ?? item?.ASMAY_Year ?? '').trim();
                const orderFromSetOrder = academicYearOrderMap.get(id);
                return {
                    ...item,
                    asmaY_Id: id,
                    asmaY_Year: year,
                    ...(orderFromSetOrder !== undefined ? { asmaY_Order: orderFromSetOrder } : {})
                };
            })
            .filter((item: any) => item.asmaY_Id > 0 && item.asmaY_Year !== '');

        return sortAcademicYearsDesc(enrichedList, academicYearOrderMap);
    }, [academicYearData?.data, admissionDetails, setOrderData?.data, academicYearOrderMap]);

    const isAcademicYearsLoading = sortedAcademicYears.length === 0 && (loadingYears || loadingAdmissionDetails || loadingSetOrder);

    useEffect(() => {
        if (!loadingSetOrder && sortedAcademicYears.length > 0 && !(loadingYears && loadingAdmissionDetails)) {
            const firstItem = sortedAcademicYears[0];
            if (!hasUserSelectedYear && selectedAsmayId !== firstItem.asmaY_Id) {
                setSelectedAsmayId(firstItem.asmaY_Id);
            }
        }
    }, [loadingYears, loadingAdmissionDetails, loadingSetOrder, sortedAcademicYears, hasUserSelectedYear, selectedAsmayId]);
    return (
        <FormProvider<IadmissionStudentApplicationList>>
            <StudentApplicationPageContent
                response={response}
                isLoading={isLoading}
                error={error}
                refetch={refetch}
                masterConfig={masterConfig}
                selectedAsmayId={selectedAsmayId}
                setSelectedAsmayId={setSelectedAsmayId}
                setHasUserSelectedYear={setHasUserSelectedYear}
                sortedAcademicYears={sortedAcademicYears}
                loadingYears={isAcademicYearsLoading}
            />
        </FormProvider>
    );
}

function StudentApplicationPageContent({
    response,
    isLoading,
    error,
    refetch,
    selectedAsmayId,
    setSelectedAsmayId,
    setHasUserSelectedYear,
    loadingYears,
    sortedAcademicYears
}: {
    response: any;
    isLoading: boolean;
    error: any;
    refetch: () => void;
    masterConfig: any;
    selectedAsmayId: number | null;
    setSelectedAsmayId: (id: number | null) => void;
    setHasUserSelectedYear: (selected: boolean) => void;
    loadingYears: boolean;
    sortedAcademicYears: IFeeAcademicYearDropdownList[];
}) {
    const { openAddForm } = useFormContext();
    const tableProps = useDataTableProps(
        response?.data && response.data.studentList ? { ...response, data: response.data.studentList } : response
    );
    const [isSuccessOpen, setSuccessOpen] = useState(false);
    const [successType, setSuccessType] = useState<'create' | 'update'>('create');
    const session = useSession();

    useEffect(() => { }, [session?.data?.role]);

    useEffect(() => {
        const handler = () => refetch();
        window.addEventListener('admission:changed', handler as EventListener);
        return () => window.removeEventListener('admission:changed', handler as EventListener);
    }, [refetch]);

    const onCloseSuccessDialog = () => {
        setSuccessOpen(false);
        refetch();
    };
    const [selectedYear, setSelectedYear] = useQueryState('asmay_id', { defaultValue: '' });

    return (
        <div className='min-h-screen'>
            <div className='container space-y-4 p-1'>
                {/* Header */}
                <div className='flex justify-end'>
                    <Button
                        type='button'
                        onClick={openAddForm}
                        className='w-fit shadow-md transition-all duration-200 hover:scale-105 hover:shadow-lg'>
                        <Plus className='h-4 w-4' />
                        Add New Admission Form
                    </Button>
                </div>
                {isSuccessOpen && (
                    <ApplicationFormSuccessDialog
                        isOpen={isSuccessOpen}
                        title={successType === 'update' ? 'Application Updated Successfully' : 'Application Submitted Successfully'}
                        message={successType === 'update' ? 'Application updated successfully' : 'Successfully submitted application form'}
                        onClose={() => {
                            onCloseSuccessDialog();
                            refetch();
                        }}
                    />
                )}
                {/* Forms */}
                <FormSections
                    setSuccess={(type: 'create' | 'update') => {
                        setSuccessType(type);
                        setSuccessOpen(true);
                    }}
                    refetch={refetch}
                    academicYearList={sortedAcademicYears}
                />
                {/* Data Table Section */}
                <CollapsibleSection
                    defaultOpen={true}
                    variant='default'
                    size='lg'
                    className='shadow-lg transition-shadow duration-300 hover:shadow-xl'>
                    <div className='mb-4 flex items-center gap-4'>
                        <Label className='whitespace-nowrap text-right'>
                            Academic Year <span className='text-red-500'>*</span>
                        </Label>
                        <Select
                            value={selectedAsmayId?.toString() || ''}
                            onValueChange={(v) => {
                                const nextId = Number(v);
                                setHasUserSelectedYear(true);
                                setSelectedAsmayId(nextId);
                            }}
                            disabled={loadingYears}>
                            <SelectTrigger className='w-64'>
                                <SelectValue placeholder='Select Academic Year' />
                            </SelectTrigger>

                            <SelectContent>
                                {sortedAcademicYears.map((item: any) => (
                                    <SelectItem key={item.asmaY_Id} value={String(item.asmaY_Id)}>
                                        {item.asmaY_Year}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className='[&_table_tbody_tr:nth-child(even)]:!bg-primary/5 [&_table_tbody_tr[data-state=selected]]:!bg-purple-100 [&_table_tbody_tr:hover]:!bg-purple-200 [&_table_tbody_tr:hover_td]:!bg-purple-200 [&_table_tbody_tr]:cursor-pointer [&_table_tbody_tr]:transition-colors'>
                        <GenericDataTable<IadmissionStudentApplicationList>
                            {...tableProps}
                            columns={studentApplicationColumns as ColumnDef<IadmissionStudentApplicationList>[]}
                            isLoading={isLoading}
                            error={error}
                            showViewOptions={false}
                            columnPinning={{ right: ['actions'] }}
                            loadingMessage='Loading applications...'
                            noDataTitle='No Applications Found'
                            noDataDescription='Get started by creating your first applications'
                            errorTitle='Error Loading Applications'
                            manualFiltering={false}
                            manualPagination={true}
                        />
                    </div>
                </CollapsibleSection>
            </div>
        </div>
    );
}

import { useQueryClient } from '@tanstack/react-query';
import { ADMISSION_QUERY_KEYS } from '@/constants/query-keys';
import { useAdmissionFormDetails, useGetAllAdmissionLists } from '@/hooks/admission/admissionForm';
import { useAcademicYearMasterConfiguration, usePreAdmissionAcademicYearSetOrder } from '@/hooks/admission/preadmission/useConfigurations';
import UpdateStudentAdmissionForm from './_components/update-form';
import { useFeeDefaulterReport } from '@/hooks/fees/useReports';
import { Label } from '@/components/ui/label';
import { IFeeAcademicYearDropdownList } from '@/types/fees/reports/reports';

function FormSections({
    setSuccess,
    refetch,
    academicYearList
}: {
    setSuccess: (type: 'create' | 'update') => void;
    refetch: () => void;
    academicYearList: IFeeAcademicYearDropdownList[];
}) {
    const queryClient = useQueryClient();
    const { isAddFormOpen, closeAddForm, addFormRef, isEditFormOpen, closeEditForm, editFormRef, selectedRow } = useFormContext();

    return (
        <>
            {/* Add Form */}
            {isAddFormOpen && (
                <div ref={addFormRef}>
                    <CollapsibleSection
                        title='Add New Admission Form'
                        description='Fill in the details below to create a new admission application'
                        defaultOpen={true}
                        variant='outline'
                        size='md'
                        className='slide-in-from-top-4 animate-in shadow-lg duration-300'>
                        <div className='relative'>
                            <Button
                                type='button'
                                onClick={closeAddForm}
                                variant='ghost'
                                size='sm'
                                className='-top-[3.5rem] absolute right-12 w-fit border p-2 shadow-md hover:bg-destructive/10'>
                                <X className='h-4 w-4 text-destructive' /> Close
                            </Button>
                            <AddStudentAdmissionForm
                                academicYearList={academicYearList}
                                onSuccess={() => {
                                    closeAddForm();
                                    setSuccess('create');
                                    refetch();
                                    queryClient.invalidateQueries({
                                        queryKey: [ADMISSION_QUERY_KEYS.STUDENT_ADMISSION_FORM]
                                    });
                                }}
                            />
                        </div>
                    </CollapsibleSection>
                </div>
            )}

            {/* Edit Form */}
            {isEditFormOpen && (
                <div ref={editFormRef}>
                    <CollapsibleSection
                        title='Edit Admission Application'
                        description='Update the details below to edit the Admission application'
                        defaultOpen={true}
                        variant='outline'
                        size='md'
                        className='slide-in-from-top-4 animate-in shadow-lg duration-300'>
                        <div className='relative'>
                            <Button
                                type='button'
                                onClick={closeEditForm}
                                variant='ghost'
                                size='sm'
                                className='-top-[3.5rem] absolute right-12 w-fit border p-2 shadow-md hover:bg-destructive/10'>
                                <X className='h-4 w-4 text-destructive' /> Close
                            </Button>
                            <UpdateStudentAdmissionForm
                                rowData={selectedRow}
                                academicYearList={academicYearList}
                                onSuccess={() => {
                                    closeEditForm();
                                    setSuccess('update');
                                    refetch();
                                    queryClient.invalidateQueries({
                                        queryKey: [ADMISSION_QUERY_KEYS.STUDENT_ADMISSION_FORM]
                                    });
                                }}
                                onClose={closeEditForm}
                            />
                        </div>
                    </CollapsibleSection>
                </div>
            )}
        </>
    );
}
