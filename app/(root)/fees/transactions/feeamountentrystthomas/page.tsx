'use client';
import { Button } from '@/components/ui/button';
import { GenericDataTable, useDataTableProps } from '@/components/ui/data-table/generic-data-table';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { FormProvider, useFormContext } from '@/components/ui/form/form-provider';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFeeDefaulterReport } from '@/hooks/fees/useReports';
import { useFeeAmountEntryforStThomas } from '@/hooks/fees/useTrasactions';
import { tableSearchVariables } from '@/lib/data-table.config';
import type { ApiSearchparams } from '@/types';
import type { IFeeAmountEntryList } from '@/types/fees/transactions/transactions';
import { Plus, X } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { parseAsString, useQueryState } from 'nuqs';
import { use, useEffect, useMemo, useState } from 'react';
import AddAmountEntryFormStThomas from './_components/add-form';
import { feeAmountEntryColumns } from './_components/columns';
import ToggleMasterAmountEntryFormStThomas from './_components/toggle-form';

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function FeeAmountEntryPageForStThomas(props: { searchParams: SearchParams }) {
    const resolvedSearchParams = use(props.searchParams);
    const clientSearchParams = useSearchParams();
    const [searchQuery] = useQueryState(tableSearchVariables.search, parseAsString.withOptions({ shallow: false }).withDefault(''));
    const trimmedSearchQuery = searchQuery.trim();
    const [knownTotal, setKnownTotal] = useState<number>(0);

    const effectiveSearchParams = useMemo<ApiSearchparams>(() => {
        const merged: Record<string, string | string[] | undefined> = { ...resolvedSearchParams };
        clientSearchParams.forEach((value, key) => {
            merged[key] = value;
        });
        if (trimmedSearchQuery) {
            merged[tableSearchVariables.search] = trimmedSearchQuery;
            merged[tableSearchVariables.page] = '1';
            merged[tableSearchVariables.page_size] = String(Math.max(knownTotal, 1000));
        } else {
            delete merged[tableSearchVariables.search];
        }
        return merged as ApiSearchparams;
    }, [resolvedSearchParams, clientSearchParams, trimmedSearchQuery, knownTotal]);

    const { data: academicYearData, isLoading: loadingYears } = useFeeDefaulterReport();
    const [selectedAsmayId, setSelectedAsmayId] = useState<number | null>(null);
    const { data: response, isLoading, error, refetch } = useFeeAmountEntryforStThomas(selectedAsmayId ?? 0, effectiveSearchParams);

    useEffect(() => {
        if (!trimmedSearchQuery && typeof (response as any)?.total === 'number' && (response as any).total > 0) {
            setKnownTotal((response as any).total);
        }
    }, [response, trimmedSearchQuery]);

    useEffect(() => {
        if (!loadingYears && academicYearData?.data && academicYearData.data.length > 0) {
            const firstId = academicYearData.data[0].asmaY_Id;
            setSelectedAsmayId((prev) => prev ?? firstId);
        }
    }, [loadingYears, academicYearData]);

    useEffect(() => {
        refetch();
    }, [selectedAsmayId, trimmedSearchQuery, refetch]);

    return (
        <FormProvider<IFeeAmountEntryList>>
            <MasterFeeAmountEntryPageContent
                response={response}
                isLoading={isLoading}
                error={error}
                selectedAsmayId={selectedAsmayId}
                setSelectedAsmayId={setSelectedAsmayId}
                academicYearData={academicYearData}
                loadingYears={loadingYears}
                searchQuery={trimmedSearchQuery}
            />
        </FormProvider>
    );
}

function MasterFeeAmountEntryPageContent({
    response,
    isLoading,
    error,
    selectedAsmayId,
    setSelectedAsmayId,
    loadingYears,
    academicYearData,
    searchQuery
}: {
    response: any;
    isLoading: boolean;
    error: any;
    selectedAsmayId: number | null;
    setSelectedAsmayId: (id: number | null) => void;
    loadingYears: boolean;
    academicYearData: any;
    searchQuery: string;
}) {
    const { openAddForm } = useFormContext<IFeeAmountEntryList>();
    const tableProps = useDataTableProps(response);

    const filteredTableProps = useMemo(() => {
        if (!searchQuery) return tableProps;
        const query = searchQuery.toLowerCase();
        const filteredData = (tableProps.data || []).filter((row: IFeeAmountEntryList) =>
            [row.fmG_GroupName, row.fmH_FeeName, row.ftI_Name, row.fmA_Amount].some(
                (val) => val != null && String(val).toLowerCase().includes(query)
            )
        );
        return {
            ...tableProps,
            data: filteredData,
            totalItems: filteredData.length
        };
    }, [tableProps, searchQuery]);

    return (
        <div className='min-h-screen'>
            <div className='container space-y-4 p-1'>
                {/* Header */}
                <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
                    <div className='flex items-center gap-6 rounded-lg border bg-white px-5 py-4 shadow-sm'>
                        <Label className='whitespace-nowrap text-right'>
                            Academic Year <span className='text-red-500'>*</span>
                        </Label>
                        <Select
                            value={selectedAsmayId?.toString() || ''}
                            onValueChange={(v) => setSelectedAsmayId(Number(v))}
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
                        Add Amount Entry
                    </Button>
                </div>

                <CollapsibleSection
                    defaultOpen={true}
                    variant='default'
                    size='lg'
                    className='shadow-lg transition-shadow duration-300 hover:shadow-xl'>
                    <GenericDataTable<IFeeAmountEntryList>
                        {...filteredTableProps}
                        columns={feeAmountEntryColumns}
                        isLoading={isLoading}
                        error={error}
                        searchQuery={searchQuery}
                        manualFiltering={searchQuery ? true : undefined}
                        manualPagination={searchQuery ? false : undefined}
                        columnPinning={{ right: ['actions'] }}
                        loadingMessage='Loading Fee Amount Entries...'
                        noDataTitle='No Fee Amount Entries Found'
                        noDataDescription='Get started by adding a new Fee Amount Entry.'
                        errorTitle='Error Loading Fee Amount Entries'
                    />
                </CollapsibleSection>

                <FormSections selectedAsmayId={selectedAsmayId} />
            </div>
        </div>
    );
}

function FormSections({ selectedAsmayId }: { selectedAsmayId: number | null }) {
    const { isAddFormOpen, selectedRow, isDeleteFormOpen, closeAddForm, closeToggleForm, addFormRef } =
        useFormContext<IFeeAmountEntryList>();

    return (
        <>
            {isAddFormOpen && (
                <div ref={addFormRef}>
                    <CollapsibleSection
                        title='Add New Fee Amount Entry'
                        description='Fill in the details below to create a new Amount Entry.'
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
                            <AddAmountEntryFormStThomas onSuccess={closeAddForm} />
                        </div>
                    </CollapsibleSection>
                </div>
            )}
            {isDeleteFormOpen && selectedRow && (
                <ToggleMasterAmountEntryFormStThomas rowData={selectedRow} onClose={closeToggleForm} asmay_Id={Number(selectedAsmayId)} />
            )}
        </>
    );
}
