'use client';

import { PayrollTab } from '@/app/(root)/hrms/employee/_components/payroll-tab';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
    useReportDepartments,
    useReportDesignations,
    useReportEmployeesByGroupTypeDeptAndDesignation,
    useReportGroupTypes
} from '@/hooks/hrms/useReports';
import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

interface FilterOption {
    id: number;
    label: string;
}

interface EmployeeOption {
    id: number;
    code: string;
    name: string;
}

interface SelectionFilterProps {
    title: string;
    options: FilterOption[];
    selectedIds: number[];
    onChange: (ids: number[]) => void;
    disabled?: boolean;
    isLoading?: boolean;
    error?: string;
}

interface AppliedFilters {
    groupTypeIds: number[];
    departmentIds: number[];
    designationIds: number[];
}

const EMPTY_IDS: number[] = [];

function SelectionFilter({ title, options, selectedIds, onChange, disabled = false, isLoading = false, error }: SelectionFilterProps) {
    const allSelected = options.length > 0 && selectedIds.length === options.length;

    return (
        <div className='space-y-2'>
            <div className='flex items-center gap-2'>
                <Label className='font-medium text-sm'>
                    {title}:<span className='text-red-500'>*</span>
                </Label>
                <Checkbox
                    checked={allSelected}
                    disabled={disabled || isLoading || options.length === 0}
                    onCheckedChange={(checked) => onChange(checked ? options.map((option) => option.id) : [])}
                    aria-label={`Select all ${title.toLowerCase()}s`}
                />
                <span className='text-sm'>All</span>
            </div>
            <div className='h-36 overflow-y-auto border border-blue-400 p-2'>
                {isLoading ? (
                    <p className='text-muted-foreground text-sm'>Loading...</p>
                ) : options.length > 0 ? (
                    <div className='space-y-1'>
                        {options.map((option) => (
                            <div key={option.id} className='flex items-center gap-2 text-sm'>
                                <Checkbox
                                    id={`${title.toLowerCase().replaceAll(' ', '-')}-${option.id}`}
                                    checked={selectedIds.includes(option.id)}
                                    disabled={disabled}
                                    onCheckedChange={(checked) =>
                                        onChange(checked ? [...selectedIds, option.id] : selectedIds.filter((id) => id !== option.id))
                                    }
                                />
                                <Label htmlFor={`${title.toLowerCase().replaceAll(' ', '-')}-${option.id}`} className='cursor-pointer'>
                                    {option.label}
                                </Label>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className='text-muted-foreground text-sm'>No options available</p>
                )}
            </div>
            {error && <p className='text-destructive text-sm'>{error}</p>}
        </div>
    );
}

function getOptions(data: any, idFields: string[], labelFields: string[]): FilterOption[] {
    const rows = Array.isArray(data?.data) ? data.data : [];
    return rows
        .map((row: any) => {
            const rawId = idFields.map((field) => row?.[field]).find((value) => value !== undefined && value !== null);
            const rawLabel = labelFields.map((field) => row?.[field]).find((value) => value !== undefined && value !== null);
            return { id: Number(rawId), label: String(rawLabel ?? '') };
        })
        .filter((option: FilterOption) => option.id > 0 && option.label);
}

function getEmployees(data: any): EmployeeOption[] {
    const responseData = data?.data;
    const rows = Array.isArray(responseData)
        ? responseData
        : Array.isArray(responseData?.employeeNames)
          ? responseData.employeeNames
          : Array.isArray(responseData?.data)
            ? responseData.data
            : [];

    return rows
        .map((employee: any) => {
            const id = Number(employee.hrmE_Id ?? employee.HRME_Id ?? employee.id ?? employee.key);
            const name =
                employee.employeeFullName ||
                employee.employeeName ||
                [
                    employee.hrmE_EmployeeFirstName ?? employee.HRME_EmployeeFirstName,
                    employee.hrmE_EmployeeMiddleName ?? employee.HRME_EmployeeMiddleName,
                    employee.hrmE_EmployeeLastName ?? employee.HRME_EmployeeLastName
                ]
                    .filter(Boolean)
                    .join(' ');

            return {
                id,
                code: String(employee.hrmE_EmployeeCode ?? employee.HRME_EmployeeCode ?? ''),
                name: String(name || employee.hrmE_EmployeeCode || employee.HRME_EmployeeCode || 'Unknown Employee')
            };
        })
        .filter((employee: EmployeeOption) => employee.id > 0);
}

export default function EmployeeSalaryDetailsReportPage() {
    const [selectedGroupTypeIds, setSelectedGroupTypeIds] = useState<number[] | null>(null);
    const [selectedDepartmentIds, setSelectedDepartmentIds] = useState<number[] | null>(null);
    const [selectedDesignationIds, setSelectedDesignationIds] = useState<number[] | null>(null);
    const [appliedFilters, setAppliedFilters] = useState<AppliedFilters | null>(null);
    const [selectedEmployeeId, setSelectedEmployeeId] = useState('');

    const {
        data: groupTypesData,
        isLoading: isLoadingGroupTypes,
        isError: isGroupTypesError,
        error: groupTypesError
    } = useReportGroupTypes();
    const groupTypeOptions = useMemo(
        () => getOptions(groupTypesData, ['key', 'hrmgT_Id', 'id'], ['value', 'hrmgT_EmployeeGroupType', 'name']),
        [groupTypesData]
    );
    const groupTypeIds = selectedGroupTypeIds ?? EMPTY_IDS;
    const groupTypeIdsKey = groupTypeIds.join(',');

    const {
        data: departmentsData,
        isLoading: isLoadingDepartments,
        isError: isDepartmentsError,
        error: departmentsError
    } = useReportDepartments(groupTypeIdsKey);
    const departmentOptions = useMemo(
        () =>
            getOptions(
                departmentsData,
                ['hrmD_Id', 'hrmd_id', 'key', 'id'],
                ['hrmD_DepartmentName', 'hrmd_departmentName', 'value', 'name']
            ),
        [departmentsData]
    );
    const departmentIds = selectedDepartmentIds ?? EMPTY_IDS;
    const departmentIdsKey = departmentIds.join(',');

    const {
        data: designationsData,
        isLoading: isLoadingDesignations,
        isError: isDesignationsError,
        error: designationsError
    } = useReportDesignations(groupTypeIdsKey, departmentIdsKey);
    const designationOptions = useMemo(
        () =>
            getOptions(
                designationsData,
                ['hrmdeS_Id', 'hrmdes_id', 'key', 'id'],
                ['hrmdeS_DesignationName', 'hrmdes_designationName', 'value', 'name']
            ),
        [designationsData]
    );
    const designationIds = selectedDesignationIds ?? EMPTY_IDS;

    useEffect(() => {
        if (selectedGroupTypeIds === null && groupTypeOptions.length > 0) {
            setSelectedGroupTypeIds(groupTypeOptions.map((option) => option.id));
        }
    }, [groupTypeOptions, selectedGroupTypeIds]);

    useEffect(() => {
        if (selectedDepartmentIds !== null || selectedGroupTypeIds === null) return;
        if (groupTypeIds.length === 0) {
            setSelectedDepartmentIds([]);
            return;
        }
        if (!isLoadingDepartments && departmentsData) {
            setSelectedDepartmentIds(departmentOptions.map((option) => option.id));
        }
    }, [departmentOptions, departmentsData, groupTypeIds.length, isLoadingDepartments, selectedDepartmentIds, selectedGroupTypeIds]);

    useEffect(() => {
        if (selectedDesignationIds !== null || selectedDepartmentIds === null) return;
        if (groupTypeIds.length === 0 || departmentIds.length === 0) {
            setSelectedDesignationIds([]);
            return;
        }
        if (!isLoadingDesignations && designationsData) {
            setSelectedDesignationIds(designationOptions.map((option) => option.id));
        }
    }, [
        departmentIds.length,
        designationOptions,
        designationsData,
        groupTypeIds.length,
        isLoadingDesignations,
        selectedDepartmentIds,
        selectedDesignationIds
    ]);

    const {
        data: employeeSearchData,
        isLoading: isSearchingEmployees,
        isError: isEmployeeSearchError,
        error: employeeSearchError
    } = useReportEmployeesByGroupTypeDeptAndDesignation(
        appliedFilters?.groupTypeIds ?? EMPTY_IDS,
        appliedFilters?.departmentIds ?? EMPTY_IDS,
        appliedFilters?.designationIds ?? EMPTY_IDS
    );
    const employees = useMemo(() => getEmployees(employeeSearchData), [employeeSearchData]);
    const selectedEmployee = employees.find((employee) => String(employee.id) === selectedEmployeeId);

    const clearSearchResults = () => {
        setAppliedFilters(null);
        setSelectedEmployeeId('');
    };

    const handleGroupTypeChange = (ids: number[]) => {
        setSelectedGroupTypeIds(ids);
        setSelectedDepartmentIds(null);
        setSelectedDesignationIds(null);
        clearSearchResults();
    };

    const handleDepartmentChange = (ids: number[]) => {
        setSelectedDepartmentIds(ids);
        setSelectedDesignationIds(null);
        clearSearchResults();
    };

    const handleDesignationChange = (ids: number[]) => {
        setSelectedDesignationIds(ids);
        clearSearchResults();
    };

    const handleSearch = () => {
        if (groupTypeIds.length === 0 || departmentIds.length === 0 || designationIds.length === 0) {
            toast.error('Select at least one group type, department, and designation.');
            return;
        }

        setSelectedEmployeeId('');
        setAppliedFilters({
            groupTypeIds: [...groupTypeIds],
            departmentIds: [...departmentIds],
            designationIds: [...designationIds]
        });
    };

    const handleClear = () => {
        setSelectedGroupTypeIds(null);
        setSelectedDepartmentIds(null);
        setSelectedDesignationIds(null);
        clearSearchResults();
    };

    const groupErrorMessage = isGroupTypesError
        ? groupTypesError instanceof Error
            ? groupTypesError.message
            : 'Unable to load group types.'
        : groupTypesData?.success === false
          ? 'Unable to load group types.'
          : undefined;
    const departmentErrorMessage = isDepartmentsError
        ? departmentsError instanceof Error
            ? departmentsError.message
            : 'Unable to load departments.'
        : departmentsData?.success === false
          ? 'Unable to load departments.'
          : undefined;
    const designationErrorMessage = isDesignationsError
        ? designationsError instanceof Error
            ? designationsError.message
            : 'Unable to load designations.'
        : designationsData?.success === false
          ? 'Unable to load designations.'
          : undefined;
    const employeeErrorMessage = isEmployeeSearchError
        ? employeeSearchError instanceof Error
            ? employeeSearchError.message
            : 'Unable to load employees.'
        : employeeSearchData?.success === false
          ? 'Unable to load employees.'
          : undefined;

    return (
        <div className='min-h-screen p-8'>
            <div className='container space-y-4 p-1'>
                <CollapsibleSection title='Employee Salary Details' defaultOpen variant='outline' size='md' className='shadow-lg'>
                    <div className='space-y-6'>
                        <div className='grid grid-cols-1 gap-5 lg:grid-cols-3'>
                            <SelectionFilter
                                title='Group Type'
                                options={groupTypeOptions}
                                selectedIds={groupTypeIds}
                                onChange={handleGroupTypeChange}
                                disabled={isLoadingGroupTypes || isGroupTypesError}
                                isLoading={isLoadingGroupTypes}
                                error={groupErrorMessage}
                            />
                            <SelectionFilter
                                title='Department'
                                options={departmentOptions}
                                selectedIds={departmentIds}
                                onChange={handleDepartmentChange}
                                disabled={groupTypeIds.length === 0 || isLoadingDepartments || isDepartmentsError}
                                isLoading={isLoadingDepartments}
                                error={departmentErrorMessage}
                            />
                            <SelectionFilter
                                title='Designation'
                                options={designationOptions}
                                selectedIds={designationIds}
                                onChange={handleDesignationChange}
                                disabled={
                                    groupTypeIds.length === 0 || departmentIds.length === 0 || isLoadingDesignations || isDesignationsError
                                }
                                isLoading={isLoadingDesignations}
                                error={designationErrorMessage}
                            />
                        </div>

                        <div className='flex justify-center gap-4'>
                            <Button
                                type='button'
                                onClick={handleSearch}
                                disabled={
                                    isLoadingGroupTypes ||
                                    isLoadingDepartments ||
                                    isLoadingDesignations ||
                                    isSearchingEmployees ||
                                    groupTypeIds.length === 0 ||
                                    departmentIds.length === 0 ||
                                    designationIds.length === 0
                                }>
                                <Search className='mr-2 size-4' />
                                SEARCH
                            </Button>
                            <Button type='button' variant='destructive' onClick={handleClear}>
                                <X className='mr-2 size-4' />
                                CLEAR
                            </Button>
                        </div>
                    </div>
                </CollapsibleSection>

                {appliedFilters && (
                    <CollapsibleSection title='Employee' defaultOpen variant='outline' size='md' className='shadow-lg'>
                        <div className='flex justify-center'>
                            <div className='w-full max-w-md space-y-2'>
                                <Label htmlFor='employee' className='font-medium text-sm'>
                                    Employee: <span className='text-red-500'>*</span>
                                </Label>
                                <Select
                                    value={selectedEmployeeId}
                                    onValueChange={setSelectedEmployeeId}
                                    disabled={isSearchingEmployees || Boolean(employeeErrorMessage) || employees.length === 0}>
                                    <SelectTrigger id='employee' className='w-full'>
                                        <SelectValue placeholder={isSearchingEmployees ? 'Loading employees...' : 'Select Employee'} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {employees.map((employee) => (
                                            <SelectItem key={employee.id} value={String(employee.id)}>
                                                {employee.name} {employee.code ? `(${employee.code})` : ''}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {employeeErrorMessage && <p className='text-destructive text-sm'>{employeeErrorMessage}</p>}
                                {!isSearchingEmployees && !employeeErrorMessage && employees.length === 0 && (
                                    <p className='text-muted-foreground text-sm'>No employees found for the selected filters.</p>
                                )}
                            </div>
                        </div>
                    </CollapsibleSection>
                )}

                {selectedEmployee && (
                    <CollapsibleSection title='Payroll Details' defaultOpen variant='outline' size='md' className='shadow-lg'>
                        <p className='mb-4 text-sm'>
                            <span className='font-semibold'>Employee:</span> {selectedEmployee.name}
                            {selectedEmployee.code ? ` (${selectedEmployee.code})` : ''}
                        </p>
                        <fieldset disabled className='m-0 w-full min-w-0 border-0 p-0'>
                            <PayrollTab
                                key={selectedEmployee.id}
                                employeeId={selectedEmployee.id}
                                employeeCode={selectedEmployee.code}
                                hideSaveButton
                            />
                        </fieldset>
                    </CollapsibleSection>
                )}
            </div>
        </div>
    );
}
