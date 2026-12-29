'use client';
import { Button } from '@/components/ui/button';
import { GenericDataTable, useDataTableProps } from '@/components/ui/data-table/generic-data-table';
import { Label } from '@/components/ui/extension/field';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { FormProvider, useFormContext } from '@/components/ui/form/form-provider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFeeDefaulterReport } from '@/hooks/fees/useReports';
import { useFeeTransactionList } from '@/hooks/fees/useTrasactions';
import { tableSearchVariables } from '@/lib/data-table.config';
import type { ApiSearchparams } from '@/types';
import type { IFeeAcademicYearDropdownList } from '@/types/fees/reports/reports';
import type { Ifeetransaction } from '@/types/fees/transactions/transactions';
import { Plus, X } from 'lucide-react';
import { parseAsString, useQueryState } from 'nuqs';
import { use, useEffect, useMemo, useState } from 'react';
import StudentFeeTransaction from './_components/add-form';
import { feeTransactionColumns } from './_components/columns';
import DeleteFeeTransactionForm from './_components/delete-form';
import PaymentStatusModal from './_components/payment-status-modal';
import ReceiptViewPage from './_components/receiptview';
import UpdateStudentFeeTransaction from './_components/update-form';
type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function FeeTransactionPage(props: { searchParams: SearchParams }) {
    const searchParams = use(props.searchParams);
    const [searchQuery] = useQueryState(tableSearchVariables.search, parseAsString.withOptions({ shallow: false }).withDefault(''));
    const trimmedSearchQuery = searchQuery.trim();
    const [knownTotal, setKnownTotal] = useState<number>(0);

    const effectiveSearchParams = useMemo<ApiSearchparams>(() => {
        const {
            [tableSearchVariables.search]: _sq,
            [tableSearchVariables.search_columns]: _scs,
            search_column: _sc,
            ...rest
        } = searchParams ?? {};

        if (trimmedSearchQuery) {
            const { [tableSearchVariables.sort_column]: _sortCol, [tableSearchVariables.sort_direction]: _sortDir, ...withoutSort } = rest;
            return {
                ...withoutSort,
                [tableSearchVariables.page]: '1',
                [tableSearchVariables.page_size]: String(Math.max(knownTotal, 1000))
            } as ApiSearchparams;
        }

        return rest as ApiSearchparams;
    }, [searchParams, trimmedSearchQuery, knownTotal]);

    const [selectedAsmayId, setSelectedAsmayId] = useState<number | null>(null);
    const [selectedAcademicYear, setSelectedAcademicYear] = useState('');
    const { data: academicYearData, isLoading: loadingYears } = useFeeDefaulterReport();
    const { data: response, isLoading, error } = useFeeTransactionList(selectedAsmayId ?? 0, effectiveSearchParams);

    useEffect(() => {
        if (!trimmedSearchQuery && typeof (response as any)?.total === 'number' && (response as any).total > 0) {
            setKnownTotal((response as any).total);
        }
    }, [response, trimmedSearchQuery]);

    useEffect(() => {
        if (!loadingYears && academicYearData?.data && academicYearData.data.length > 0) {
            const firstItem = academicYearData.data[0];
            const targetId = selectedAsmayId ?? firstItem.asmaY_Id;
            const selectedItem = academicYearData.data.find((item) => item.asmaY_Id === targetId) ?? firstItem;
            if (selectedItem?.asmaY_Year) {
                setSelectedAcademicYear(selectedItem.asmaY_Year);
            }
            setSelectedAsmayId((prev) => prev ?? firstItem.asmaY_Id);
        }
    }, [loadingYears, academicYearData, selectedAsmayId]);

    return (
        <FormProvider<Ifeetransaction>>
            <FeeTransactionContent
                selectedAsmayId={selectedAsmayId}
                setSelectedAsmayId={(id) => {
                    setSelectedAsmayId(id);
                    setKnownTotal(0);
                }}
                setSelectedAcademicYear={setSelectedAcademicYear}
                academicYearData={academicYearData}
                loadingYears={loadingYears}
                isLoading={isLoading}
                response={response}
                error={error}
                selectedasmayYear={selectedAcademicYear}
                searchQuery={trimmedSearchQuery}
            />
        </FormProvider>
    );
}

function FeeTransactionContent({
    response,
    isLoading,
    error,
    selectedAsmayId,
    selectedasmayYear,
    setSelectedAsmayId,
    setSelectedAcademicYear,
    loadingYears,
    academicYearData,
    searchQuery
}: {
    selectedasmayYear: string;
    selectedAsmayId: number | null;
    setSelectedAsmayId: (id: number | null) => void;
    setSelectedAcademicYear: (year: string) => void;
    response: any;
    isLoading: boolean;
    error: any;
    loadingYears: boolean;
    academicYearData: any;
    searchQuery: string;
}) {
    const { openAddForm } = useFormContext<Ifeetransaction>();
    const tableProps = useDataTableProps(response);

    const filteredTableProps = useMemo(() => {
        if (!searchQuery) return tableProps;
        const query = searchQuery.toLowerCase();
        const filteredData = (tableProps.data || []).filter((row: Ifeetransaction) => {
            const fullName = `${row.amsT_FirstName || ''} ${row.amsT_MiddleName || ''} ${row.amsT_LastName || ''}`
                .replace(/\s+/g, ' ')
                .trim();
            const formattedDate = row.fyP_Date
                ? new Date(row.fyP_Date).toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric'
                  })
                : '';

            return [
                fullName,
                row.amsT_FirstName,
                row.amsT_MiddleName,
                row.amsT_LastName,
                row.classname,
                row.sectionname,
                row.amsT_AdmNo,
                row.fyP_Receipt_No,
                formattedDate,
                row.fyP_Date,
                row.fyP_Tot_Amount,
                row.fyP_Bank_Or_Cash
            ].some((val) => val != null && String(val).toLowerCase().includes(query));
        });

        return {
            ...tableProps,
            data: filteredData,
            totalItems: filteredData.length
        };
    }, [tableProps, searchQuery]);

    return (
        <div className='min-h-screen'>
            <div className='container space-y-4 p-1'>
                <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
                    <div className='flex items-center gap-6 rounded-lg border bg-white px-5 py-4 shadow-sm'>
                        <Label className='whitespace-nowrap text-right'>
                            Academic Year <span className='text-red-500'>*</span>
                        </Label>
                        <Select
                            value={selectedAsmayId?.toString() || ''}
                            onValueChange={(v) => {
                                setSelectedAsmayId(Number(v));
                                const selectedItem = academicYearData?.data?.find(
                                    (item: IFeeAcademicYearDropdownList) => item.asmaY_Id === Number(v)
                                );
                                setSelectedAcademicYear(selectedItem?.asmaY_Year || '');
                            }}
                            disabled={loadingYears}>
                            <SelectTrigger className='w-64'>
                                <SelectValue placeholder='Select Academic Year' />
                            </SelectTrigger>

                            <SelectContent>
                                {academicYearData?.data?.map((item: any) => (
                                    <SelectItem key={item.asmaY_Id} value={String(item.asmaY_Id)}>
                                        {item.asmaY_Year}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className='space-y-1'>{/* <Heading title='Fee Amount Entries' description='' /> */}</div>

                    <Button
                        type='button'
                        onClick={openAddForm}
                        className='w-fit shadow-md transition-all duration-200 hover:scale-105 hover:shadow-lg'>
                        <Plus className='h-4 w-4' />
                        Add Fee Student Transaction
                    </Button>
                </div>

                <CollapsibleSection
                    defaultOpen={true}
                    variant='default'
                    size='lg'
                    className='shadow-lg transition-shadow duration-300 hover:shadow-xl'>
                    <GenericDataTable<Ifeetransaction>
                        {...filteredTableProps}
                        columns={feeTransactionColumns}
                        isLoading={isLoading}
                        error={error}
                        searchQuery={searchQuery}
                        manualFiltering={searchQuery ? true : undefined}
                        manualPagination={searchQuery ? false : undefined}
                        manualSorting={searchQuery ? false : undefined}
                        columnPinning={{ right: ['actions'] }}
                        loadingMessage='Loading Fee Transactions...'
                        noDataTitle='No Fee Transactions Found'
                        noDataDescription='Get started by adding a new Fee Transaction.'
                        errorTitle='Failed to Load Fee Transactions'
                    />
                </CollapsibleSection>

                <FormSections asmayId={Number(selectedAsmayId ?? 0)} asmayYear={selectedasmayYear} />
            </div>
        </div>
    );
}

function FormSections({ asmayId, asmayYear }: { asmayId: number; asmayYear: string }) {
    const {
        isAddFormOpen,
        closeAddForm,
        isDetailsViewOpen,
        closeDetailsView,
        addFormRef,
        selectedRow,
        isDeleteFormOpen,
        closeDeleteForm,
        isEditFormOpen,
        closeEditForm,
        editFormRef,
        isStatusOpen,
        closeStatus
    } = useFormContext<Ifeetransaction>();

    return (
        <>
            {isAddFormOpen && (
                <div ref={addFormRef}>
                    <CollapsibleSection
                        title='Add Fee Student Transaction'
                        description='Fill in the details below to create a new fee student transaction.'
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
                            <StudentFeeTransaction onSuccess={closeAddForm} asmayId={asmayId} asmayYear={asmayYear} />
                        </div>
                    </CollapsibleSection>
                </div>
            )}

            {isDetailsViewOpen && selectedRow && (
                <ReceiptViewPage rowData={selectedRow} onClose={closeDetailsView} asmayId={asmayId} asmayYear={asmayYear} />
            )}
            {isStatusOpen && selectedRow && (
                <PaymentStatusModal
                    rowData={selectedRow}
                    asmayId={asmayId || Number(selectedRow.asmaY_ID || (selectedRow as any).asmaY_Id || 0)}
                    onClose={closeStatus}
                />
            )}
            {isDeleteFormOpen && selectedRow && (
                <DeleteFeeTransactionForm
                    rowData={selectedRow}
                    asmayId={asmayId}
                    onClose={closeDeleteForm}
                    onSuccess={() => {
                        closeDeleteForm();
                    }}
                />
            )}
            {isEditFormOpen && selectedRow && (
                <div ref={editFormRef}>
                    <CollapsibleSection
                        title='Update Fee Transaction Waived Off'
                        description='Updtae a Fee Transaction Waived Off record'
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
                            <UpdateStudentFeeTransaction
                                selectedRow={selectedRow}
                                onSuccess={() => {
                                    closeEditForm();
                                }}
                                asmayId={asmayId}
                            />
                        </div>
                    </CollapsibleSection>
                </div>
            )}
        </>
    );
}
