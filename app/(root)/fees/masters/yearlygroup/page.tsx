'use client';
import { Button } from '@/components/ui/button';
import { GenericDataTable, useDataTableProps } from '@/components/ui/data-table/generic-data-table';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { FormProvider, useFormContext } from '@/components/ui/form/form-provider';
import { Label } from '@/components/ui/label';
import { fetchPagedChunks } from '@/components/ui/ms-data-table/MS_data-table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FEES_QUERY_KEYS } from '@/constants/query-keys';
import { useAcademicYearDropdown, useMasterGetYearlyCategory, useMasterGroupListDropDown } from '@/hooks/fees/useMasters';
import { tableSearchVariables } from '@/lib/data-table.config';
import { getMasterYearlyCategory } from '@/server/fees/masters/fees_yearly_group';
import type { IMaasterFeesYearlyGrouping } from '@/types/fees/masters/masters';
import { useQuery } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import { parseAsInteger, useQueryState } from 'nuqs';
import { use, useMemo, useState } from 'react';
import AddMasterYearlyGroup from './_components/add-form';
import { YearlyColoumnsColumns } from './_components/columns';
import ToggleYearColumnForm from './_components/toggle-form';
import UpdateYearlyGroupForm from './_components/update-form';

const ALL_OPTION = 'all';

function matchesGroupName(rawName: unknown, targetName: string): boolean {
    const normalizedTarget = targetName.trim().toLowerCase();
    if (!normalizedTarget) return true;
    if (Array.isArray(rawName)) {
        return rawName.some(
            (n) =>
                String(n ?? '')
                    .trim()
                    .toLowerCase() === normalizedTarget
        );
    }
    const text = String(rawName ?? '')
        .trim()
        .toLowerCase();
    if (!text) return false;
    if (text === normalizedTarget) return true;
    return text
        .split(',')
        .map((part) => part.trim())
        .some((part) => part === normalizedTarget);
}

function matchesSearchQuery(row: IMaasterFeesYearlyGrouping, query: string): boolean {
    const q = query.trim().toLowerCase();
    if (!q) return true;

    const yearText = String(row.asmaY_Year ?? '').toLowerCase();
    const groupText = Array.isArray(row.fmG_GroupName)
        ? row.fmG_GroupName.join(', ').toLowerCase()
        : String(row.fmG_GroupName ?? '').toLowerCase();
    const rebateFlagText = row.fyG_RebateApplicableFlg ? 'yes true 1' : 'no false 0';
    const rebateValueText = String(row.fyG_PartialRebateAmtOrPercentageValue ?? '').toLowerCase();

    const startsWord = (text: string) => text.startsWith(q) || text.includes(` ${q}`);

    return startsWord(yearText) || startsWord(groupText) || rebateFlagText.includes(q) || rebateValueText.includes(q);
}

export default function MasterYearlyGroupClient({
    searchParams
}: {
    searchParams: Promise<Record<string, string>>;
}) {
    const unwrappedSearchParams = use(searchParams);
    const [, setCurrentPage] = useQueryState(tableSearchVariables.page, parseAsInteger.withOptions({ shallow: false }).withDefault(1));

    const [selectedYearId, setSelectedYearId] = useState<string>(ALL_OPTION);
    const [selectedGroupId, setSelectedGroupId] = useState<string>(ALL_OPTION);

    const searchQuery = String(unwrappedSearchParams?.search_query ?? '').trim();
    const hasFilterOrSearch = selectedYearId !== ALL_OPTION || selectedGroupId !== ALL_OPTION || searchQuery !== '';

    const { data: academicYearOptions, isLoading: academicYearsLoading } = useAcademicYearDropdown();
    const { data: groupOptions, isLoading: groupsLoading } = useMasterGroupListDropDown();

    const academicYears = useMemo(() => (Array.isArray(academicYearOptions?.data) ? academicYearOptions.data : []), [academicYearOptions]);
    const feeGroups = useMemo(() => (Array.isArray(groupOptions?.data) ? groupOptions.data : []), [groupOptions]);

    const { data: pagedResponse, isLoading: pagedLoading, error: pagedError } = useMasterGetYearlyCategory(unwrappedSearchParams);

    const {
        data: allRecordsResponse,
        isLoading: allRecordsLoading,
        error: allRecordsError
    } = useQuery({
        queryKey: [FEES_QUERY_KEYS.FEE_YEARLY_CATEGORY, 'all-records'],
        queryFn: async () =>
            fetchPagedChunks<IMaasterFeesYearlyGrouping>(getMasterYearlyCategory, {
                page: 1,
                page_size: 500,
                sort_column: '',
                sort_direction: 'asc'
            }),
        enabled: hasFilterOrSearch,
        staleTime: 0
    });

    const filteredResponse = useMemo(() => {
        if (!hasFilterOrSearch) return pagedResponse;

        const rawRows: IMaasterFeesYearlyGrouping[] = Array.isArray(allRecordsResponse?.data)
            ? allRecordsResponse.data
            : Array.isArray(allRecordsResponse)
              ? allRecordsResponse
              : [];

        const selectedYearObj = selectedYearId !== ALL_OPTION ? academicYears.find((y) => String(y.asmaY_Id) === selectedYearId) : null;
        const selectedGroupObj = selectedGroupId !== ALL_OPTION ? feeGroups.find((g) => String(g.fmG_Id) === selectedGroupId) : null;

        const rows = rawRows.filter((row) => {
            if (selectedYearId !== ALL_OPTION) {
                const rowYearId = row.asmaY_Id !== undefined && row.asmaY_Id !== null ? String(row.asmaY_Id) : '';
                const yearMatches = rowYearId
                    ? rowYearId === selectedYearId
                    : Boolean(
                          selectedYearObj?.asmaY_Year &&
                              String(row.asmaY_Year ?? '')
                                  .trim()
                                  .toLowerCase() === String(selectedYearObj.asmaY_Year).trim().toLowerCase()
                      );
                if (!yearMatches) return false;
            }

            if (selectedGroupId !== ALL_OPTION) {
                const rowGroupId = row.fmG_Id !== undefined && row.fmG_Id !== null ? String(row.fmG_Id) : '';
                const groupMatches = rowGroupId
                    ? rowGroupId === selectedGroupId
                    : Boolean(
                          selectedGroupObj?.fmG_GroupName && matchesGroupName(row.fmG_GroupName, String(selectedGroupObj.fmG_GroupName))
                      );
                if (!groupMatches) return false;
            }

            if (searchQuery && !matchesSearchQuery(row, searchQuery)) {
                return false;
            }

            return true;
        });

        return {
            success: allRecordsResponse?.success ?? true,
            message: allRecordsResponse?.message ?? '',
            data: rows,
            total: rows.length
        };
    }, [hasFilterOrSearch, pagedResponse, allRecordsResponse, selectedYearId, selectedGroupId, searchQuery, academicYears, feeGroups]);

    const tableProps = useDataTableProps(filteredResponse);
    const isLoading = hasFilterOrSearch ? allRecordsLoading : pagedLoading;
    const error = hasFilterOrSearch ? allRecordsError : pagedError;

    const handleYearFilterChange = (val: string) => {
        setSelectedYearId(val);
        setCurrentPage(1);
    };

    const handleGroupFilterChange = (val: string) => {
        setSelectedGroupId(val);
        setCurrentPage(1);
    };

    const handleClearFilters = () => {
        setSelectedYearId(ALL_OPTION);
        setSelectedGroupId(ALL_OPTION);
        setCurrentPage(1);
    };

    return (
        <FormProvider<IMaasterFeesYearlyGrouping>>
            <div className='min-h-screen'>
                <div className='container space-y-4 p-1'>
                    {/* Header & Filters */}
                    <div className='flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between'>
                        <div className='flex flex-wrap items-end gap-4 rounded-xl border bg-card p-4 shadow-sm'>
                            {/* Academic Year Filter */}
                            <div className='flex w-full flex-col gap-1.5 sm:w-56'>
                                <Label htmlFor='filter-academic-year' className='font-semibold text-sm'>
                                    Academic Year
                                </Label>
                                <Select value={selectedYearId} onValueChange={handleYearFilterChange} disabled={academicYearsLoading}>
                                    <SelectTrigger id='filter-academic-year'>
                                        <SelectValue placeholder='All Academic Years' />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value={ALL_OPTION}>All Academic Years</SelectItem>
                                        {academicYears.map((year) => (
                                            <SelectItem key={year.asmaY_Id} value={String(year.asmaY_Id)}>
                                                {year.asmaY_Year}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Fee Groups Filter */}
                            <div className='flex w-full flex-col gap-1.5 sm:w-64'>
                                <Label htmlFor='filter-fee-group' className='font-semibold text-sm'>
                                    Fee Groups
                                </Label>
                                <Select value={selectedGroupId} onValueChange={handleGroupFilterChange} disabled={groupsLoading}>
                                    <SelectTrigger id='filter-fee-group'>
                                        <SelectValue placeholder='All Fee Groups' />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value={ALL_OPTION}>All Fee Groups</SelectItem>
                                        {feeGroups.map((group) => (
                                            <SelectItem key={group.fmG_Id} value={String(group.fmG_Id)}>
                                                {group.fmG_GroupName}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {(selectedYearId !== ALL_OPTION || selectedGroupId !== ALL_OPTION) && (
                                <Button type='button' variant='outline' size='sm' onClick={handleClearFilters} className='h-9'>
                                    <X className='mr-1 h-4 w-4' />
                                    Clear Filters
                                </Button>
                            )}
                        </div>

                        <AddButton />
                    </div>

                    {/* Table Section */}
                    <CollapsibleSection
                        defaultOpen
                        variant='default'
                        size='lg'
                        className='shadow-lg transition-shadow duration-300 hover:shadow-xl'>
                        <GenericDataTable<IMaasterFeesYearlyGrouping>
                            {...tableProps}
                            columns={YearlyColoumnsColumns}
                            isLoading={isLoading}
                            error={error}
                            manualPagination={!hasFilterOrSearch}
                            manualFiltering={!hasFilterOrSearch}
                            manualSorting={!hasFilterOrSearch}
                            columnPinning={{ right: ['actions'] }}
                            loadingMessage='Loading yearly groups...'
                            noDataTitle='No Yearly Groups Found'
                            noDataDescription='Get started by creating your first yearly group'
                            errorTitle='Error Loading Yearly Groups'
                        />
                    </CollapsibleSection>

                    <FormSections />
                </div>
            </div>
        </FormProvider>
    );
}

function AddButton() {
    const { openAddForm } = useFormContext<IMaasterFeesYearlyGrouping>();
    return (
        <Button type='button' onClick={openAddForm} className='w-fit shadow-md transition-all duration-200 hover:scale-105 hover:shadow-lg'>
            <Plus className='h-4 w-4' />
            Add Yearly Group
        </Button>
    );
}

function FormSections() {
    const {
        isAddFormOpen,
        isEditFormOpen,
        isToggleFormOpen,
        selectedRow,
        closeAddForm,
        closeEditForm,
        closeToggleForm,
        addFormRef,
        editFormRef
    } = useFormContext<IMaasterFeesYearlyGrouping>();

    return (
        <>
            {isAddFormOpen && (
                <div ref={addFormRef}>
                    <CollapsibleSection
                        title='Add New Yearly Group'
                        description='Fill in the details below to create a new yearly group'
                        defaultOpen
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
                            <AddMasterYearlyGroup onSuccess={closeAddForm} />
                        </div>
                    </CollapsibleSection>
                </div>
            )}

            {isEditFormOpen && selectedRow && (
                <div ref={editFormRef}>
                    <CollapsibleSection
                        title='Edit Yearly Group'
                        description='Update the details of the selected yearly group'
                        defaultOpen
                        variant='outline'
                        size='md'
                        className='slide-in-from-top-4 animate-in border-primary/20 shadow-lg duration-300'>
                        <div className='relative'>
                            <Button
                                type='button'
                                onClick={closeEditForm}
                                variant='ghost'
                                size='sm'
                                className='-top-[3.5rem] absolute right-12 w-fit border p-2 shadow-md hover:bg-destructive/10'>
                                <X className='h-4 w-4 text-destructive' /> Close
                            </Button>
                            <UpdateYearlyGroupForm key={selectedRow.fyG_Id} selectedRow={selectedRow} onSuccess={closeEditForm} />
                        </div>
                    </CollapsibleSection>
                </div>
            )}

            {isToggleFormOpen && selectedRow && <ToggleYearColumnForm rowData={selectedRow} onClose={closeToggleForm} />}
        </>
    );
}
