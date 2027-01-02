'use client';

import { Button } from '@/components/ui/button';
import { FormError, Label } from '@/components/ui/extension/field';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { MultiSelect } from '@/components/ui/multi-select';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
    useReportDepartments,
    useReportDesignations,
    useReportGroupTypes,
    useEmployeeGraduityReport,
    useGraduityReportEmployeesByGroupTypeDeptAndDesignation
} from '@/hooks/hrms/useReports';
import { type EmployeeGraduityReportFormFields, EmployeeGraduityReportSchema } from '@/schemas/hrms/report';
import type { employeeGraduityRequest } from '@/server/hrms/reports/employee-graduity';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Printer, Search as SearchIcon, X } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';

interface EmployeeGraduityReportData {
    institute?: {
        mI_Name?: string | null;
        mI_Address1?: string | null;
        mI_Address2?: string | null;
        mI_Address3?: string | null;
        ivrmmcT_Name?: string | null;
        mI_Pincode?: string | number | null;
    }[];
    emmployee?: {
        hrmE_EmployeeFirstName?: string | null;
        hrmE_EmployeeMiddleName?: string | null;
        hrmE_EmployeeLastName?: string | null;
        hrmE_LocStreet?: string | null;
        hrmE_LocArea?: string | null;
        hrmE_LocCity?: string | null;
        hrmE_LocAdd4?: string | null;
        hrmE_LocPincode?: string | number | null;
        hrmE_PerStreet?: string | null;
        hrmE_PerArea?: string | null;
        hrmE_PerCity?: string | null;
        hrmE_PerAdd4?: string | null;
        hrmE_PerPincode?: string | number | null;
        hrmE_DOJ?: string | null;
        hrmE_DOL?: string | null;
        hrmE_LeavingReason?: string | null;
    } | null;
    departmentName?: string | null;
    designationName?: string | null;
}

export default function EmployeeGraduityReportPage() {
    const [isSearching, setIsSearching] = useState(false);
    const [reportData, setReportData] = useState<EmployeeGraduityReportData | null>(null);
    const [resetKey, setResetKey] = useState(0); // State to force reset the form

    const {
        watch,
        control,
        handleSubmit,
        clearErrors,
        reset,
        formState: { errors }
    } = useForm<EmployeeGraduityReportFormFields>({
        resolver: zodResolver(EmployeeGraduityReportSchema),
        defaultValues: {
            groupType: [],
            department: [],
            designation: [],
            employee: 0
        },
        mode: 'onSubmit'
    });

    const selectedGroupType = watch('groupType');
    const selectedDepartment = watch('department');
    const selectedDesignation = watch('designation');
    

    const { data: masterGroupTypes, isLoading: isGroupTypeLoading } = useReportGroupTypes();

    const groupTypeIds = selectedGroupType?.join(',') || '';
    const { data: masterDepartments, isLoading: isDepartmentLoading } = useReportDepartments(groupTypeIds);

    const deptIds = selectedDepartment?.join(',') || '';
    const { data: masterDesignations, isLoading: isDesignationLoading } = useReportDesignations(groupTypeIds, deptIds);
    const { mutateAsync: getEmployeeGraduityReport } = useEmployeeGraduityReport();

    const groupTypeIdsArray = useMemo(() => selectedGroupType?.map(Number).filter(Boolean) || [], [selectedGroupType]);
    const deptIdsArray = useMemo(() => selectedDepartment?.map(Number).filter(Boolean) || [], [selectedDepartment]);
    const desigIdsArray = useMemo(() => selectedDesignation?.map(Number).filter(Boolean) || [], [selectedDesignation]);

    const { data: employeesData, isLoading: isEmployeeLoading } = useGraduityReportEmployeesByGroupTypeDeptAndDesignation(
        groupTypeIdsArray,
        deptIdsArray,
        desigIdsArray
    );

    // Formate the Type, department, designation
    const groupTypeOptions =
        masterGroupTypes?.data?.map((item: any) => ({
            label: item.value || item.hrmgT_EmployeeGroupType,
            value: (item.key ?? item.hrmgT_Id)?.toString() ?? ''
        })) || [];

    const departmentsOptions =
        masterDepartments?.data?.map((item: any) => ({
            label: item.hrmD_DepartmentName || item.value,
            value: (item.hrmD_Id ?? item.key)?.toString() ?? ''
        })) || [];

    const designationsOptions =
        masterDesignations?.data?.map((item: any) => ({
            label: item.value || item.hrmdeS_DesignationName,
            value: (item.key ?? item.hrmdeS_Id)?.toString() ?? ''
        })) || [];

    // Get the employees
    const employeeOptions = useMemo(() => {
        const list = employeesData?.data;
        if (!Array.isArray(list)) return [];

        return list
            .filter((employee) => Number.isInteger(employee.hrmE_Id) && employee.hrmE_Id > 0)
            .map((employee) => {
                const name = [
                    employee.hrmE_EmployeeFirstName,
                    employee.hrmE_EmployeeMiddleName,
                    employee.hrmE_EmployeeLastName
                ]
                    .map((part) => part?.trim())
                    .filter((part): part is string => Boolean(part))
                    .join(' ');
                const label = name
                    ? employee.hrmE_Id
                        ? `${name} (${employee.hrmE_Id})`
                        : name
                    : employee.hrmE_Id || `Employee ${employee.hrmE_EmployeeCode}`;

                return { label, value: String(employee.hrmE_Id) };
            });
    }, [employeesData]);

    useEffect(() => {
        if (reportData) {
            document.getElementById('printable-certificate')?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [reportData]);

    const onSearch = async (data: EmployeeGraduityReportFormFields) => {
        setIsSearching(true);

        const payload: employeeGraduityRequest = {
            hrmgt_ids: data.groupType.map(Number).filter((id) => Number.isInteger(id) && id > 0),
            hrmd_ids: data.department.map(Number).filter((id) => Number.isInteger(id) && id > 0),
            hrmdes_ids: data.designation.map(Number).filter((id) => Number.isInteger(id) && id > 0),
            hrme_id: Number(data.employee)
        };
        try {
            const res = await getEmployeeGraduityReport(payload);
            if (res.success) {
                setReportData(res.data as EmployeeGraduityReportData);
                toast.success('Employee gratuity report generated successfully!');
            } else {
                toast.error(res.message || 'Failed to generate gratuity report');
            }
        } catch (error: any) {
            toast.error(error.message || 'Failed to generate gratuity report');
        } finally {
            setIsSearching(false);
        }
    };

    const handleReset = () => {
        reset();
        clearErrors();
        setResetKey((prev) => prev + 1); // Force reset the form
        setReportData(null);
        
    };

    const employee = reportData?.emmployee;
    const institute = reportData?.institute?.[0];
    const employeeName = [
        employee?.hrmE_EmployeeFirstName,
        employee?.hrmE_EmployeeMiddleName,
        employee?.hrmE_EmployeeLastName
    ]
        .map((part) => part?.trim())
        .filter((part): part is string => Boolean(part))
        .join(' ');
    const employeeAddress = formatAddress([
        employee?.hrmE_LocStreet,
        employee?.hrmE_LocArea,
        employee?.hrmE_LocCity,
        employee?.hrmE_LocAdd4,
        employee?.hrmE_LocPincode
    ]) || formatAddress([
        employee?.hrmE_PerStreet,
        employee?.hrmE_PerArea,
        employee?.hrmE_PerCity,
        employee?.hrmE_PerAdd4,
        employee?.hrmE_PerPincode
    ]);
    const instituteAddressParts = [
        institute?.mI_Address1,
        // institute?.mI_Address2,
        // institute?.mI_Address3,
        // institute?.ivrmmcT_Name
    ].filter((part): part is string => Boolean(part?.trim()));
    const instituteAddress = [...new Set(instituteAddressParts)].join(', ');
    const joiningDate = formatReportDate(employee?.hrmE_DOJ);
    const leavingDate = formatReportDate(employee?.hrmE_DOL);
    const serviceDays = getServiceDays(employee?.hrmE_DOJ, employee?.hrmE_DOL);

    return (
        <div className='container min-h-screen space-y-2 p-2'>
            <style>
                {`
                @page {
                    size: auto;
                    margin: 12mm;
                }
                @media print {
                    html,
                    body {
                        height: auto !important;
                        min-height: 0 !important;
                        overflow: visible !important;
                    }
                    body * {
                        visibility: hidden !important;
                    }
                    #printable-certificate,
                    #printable-certificate * {
                        visibility: visible !important;
                    }
                    #printable-certificate {
                        position: relative !important;
                        inset: auto !important;
                        width: 100% !important;
                        max-width: none !important;
                        margin: 0 auto !important;
                        padding: 0 !important;
                        overflow: visible !important;
                        border: 0 !important;
                        box-shadow: none !important;
                    }
                    #printable-certificate table {
                        width: 100%;
                        border-collapse: collapse;
                    }
                    #printable-certificate tr {
                        break-inside: avoid;
                        page-break-inside: avoid;
                    }
                    .no-print {
                        display: none !important;
                    }
                }
                `}
            </style>

            <CollapsibleSection
                title='Employee Gratuity Report Configuration'
                defaultOpen={true}
                variant='outline'
                className='no-print shadow-md'>
                <form onSubmit={handleSubmit(onSearch)} className='space-y-6'>
                    {/* Basic Filters */}
                    <div className='grid grid-cols-1 gap-6 rounded-md border bg-slate-50 p-4 lg:grid-cols-3 dark:bg-slate-900/50'>
                        <div className='space-y-2'>
                            <Label>
                                Group Type <span className='text-destructive'>*</span>
                            </Label>
                            <Controller
                                name='groupType'
                                control={control}
                                render={({ field }) => (
                                    <MultiSelect
                                        options={groupTypeOptions}
                                        defaultValue={field.value}
                                        onValueChange={field.onChange}
                                        placeholder={isGroupTypeLoading ? 'Loading...' : 'Select Group Type'}
                                    />
                                )}
                            />
                            {errors?.groupType && <FormError>{errors.groupType.message}</FormError>}
                        </div>

                        <div className='space-y-2'>
                            <Label>
                                Department <span className='text-destructive'>*</span>
                            </Label>
                            <Controller
                                name='department'
                                control={control}
                                render={({ field }) => (
                                    <MultiSelect
                                        options={departmentsOptions}
                                        defaultValue={field.value}
                                        onValueChange={field.onChange}
                                        placeholder={isDepartmentLoading ? 'Loading...' : 'Select Department'}
                                    />
                                )}
                            />
                            {errors?.department && <FormError>{errors.department.message}</FormError>}
                        </div>

                        <div className='space-y-2'>
                            <Label>
                                Designation <span className='text-destructive'>*</span>
                            </Label>
                            <Controller
                                name='designation'
                                control={control}
                                render={({ field }) => (
                                    <MultiSelect
                                        options={designationsOptions}
                                        defaultValue={field.value}
                                        onValueChange={field.onChange}
                                        placeholder={isDesignationLoading ? 'Loading...' : 'Select Designation'}
                                    />
                                )}
                            />
                            {errors?.designation && <FormError>{errors.designation.message}</FormError>}
                        </div>
                    </div>

                    {/* Employee Selection */}
                    <div className='grid grid-cols-1 gap-6 rounded-md border bg-slate-50 p-4 lg:grid-cols-3 dark:bg-slate-900/50'>
                        
                        <div className='space-y-2'>
                            <Label>
                                Employee <span className='text-destructive'>*</span>
                            </Label>
                            <Controller
                                key={resetKey}
                                name='employee'
                                control={control}
                                render={({ field }) => (
                                    <Select onValueChange={(value) => field.onChange(Number(value))} value={field.value?.toString()}>
                                        <SelectTrigger>
                                            <SelectValue placeholder='Select Employee' />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {isEmployeeLoading ? (
                                                <SelectItem value='loading' disabled>
                                                    Loading...
                                                </SelectItem>
                                            ) : employeeOptions?.length === 0 ? (
                                                <SelectItem value='no-data' disabled>
                                                    No Employees Found
                                                </SelectItem>
                                            ) : (
                                                employeeOptions?.map((opt: any) => (
                                                    <SelectItem key={opt.value} value={opt.value}>
                                                        {opt.label}
                                                    </SelectItem>
                                                ))
                                            )}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                            {errors.employee && <FormError>{errors.employee.message}</FormError>}
                        </div>
                    </div>

                    <div className='flex justify-center gap-4'>
                        <Button type='submit' disabled={isSearching} className='w-32'>
                            {isSearching ? <Loader2 className='mr-2 h-4 w-4 animate-spin' /> : <SearchIcon className='mr-2 h-4 w-4' />}
                            Search
                        </Button>
                        <Button type='button' variant='destructive' onClick={handleReset} className='w-32'>
                            <X className='mr-2 h-4 w-4' />
                            Cancel
                        </Button>
                    </div>
                </form>
            </CollapsibleSection>

            {reportData && (
                <div id='printable-certificate' className='mx-auto max-w-4xl border bg-white p-8 text-black shadow-md print:p-0 print:shadow-none'>
                    <div className='space-y-5 font-serif text-sm leading-relaxed'>
                        <header className='space-y-1 text-center'>
                            <h1 className='font-bold text-base'>F O R M – ‘I’</h1>
                            <p>[See Sub-rule (1) of Rule 7]</p>
                            <h2 className='font-bold text-lg'>Application of gratuity by an employee</h2>
                        </header>

                        <div>
                            <p>To</p>
                            <p className='font-semibold'>{institute?.mI_Name || '____________________________'}</p>
                            {instituteAddressParts.map((part) => <p key={part}>{part}</p>)}
                            {institute?.mI_Pincode && <p>{institute?.ivrmmcT_Name || institute?.mI_Address2} - {institute.mI_Pincode}.</p>}
                        </div>

                        <p>Sir,</p>
                        <p className='text-justify'>
                            I request to apply for payment of gratuity to which I am entitled under sub-section (1) of Section 4 of Payment of
                            Gratuity Act, 1972 on account of my superannuation / retirement / resignation after completion of not less than
                            five years of continuous service / total disablement due to accident / total disablement due to disease with
                            effect from {leavingDate || '________________'}. Necessary particulars relating to my appointment are given in
                            the statement below:
                        </p>

                        <h3 className='text-center font-bold tracking-wide'>STATEMENT</h3>
                        <table className='w-full border-collapse'>
                            <tbody>
                                <ReportRow number='1.' label='Name in full' value={employeeName || '____________________________'} />
                                <ReportRow
                                    number='2.'
                                    label='Address in full'
                                    value={employeeAddress || '____________________________'}
                                />
                                <ReportRow
                                    number='3.'
                                    label='Place of working'
                                    value={[institute?.mI_Name, instituteAddress].filter(Boolean).join(', ') || '____________________________'}
                                />
                                <ReportRow
                                    number='4.'
                                    label='Post held and name of the Office'
                                    value={[reportData.designationName, institute?.mI_Name].filter(Boolean).join(', ') || '____________________________'}
                                />
                                <ReportRow number='5.' label='Date of appointment' value={joiningDate || '____________________________'} />
                                <ReportRow
                                    number='6.'
                                    label='Date and cause termination of service.'
                                    value={[leavingDate, employee?.hrmE_LeavingReason].filter(Boolean).join(' - ') || '____________________________'}
                                />
                                <ReportRow number='7.' label='Total period of service' value={serviceDays || '____________________________'} />
                                <ReportRow
                                    number='8.'
                                    label={<>Amount of last pay drawn<br />(LPC to be enclosed)</>}
                                    value='____________________________'
                                />
                                <ReportRow number='9.' label='Amount of gratuity claimed' value='____________________________' />
                            </tbody>
                        </table>

                        <table className='w-full border-collapse'>
                            <tbody>
                                <ReportRow
                                    number='II)'
                                    label='I was rendered totally disabled as a result of'
                                    value='____________________________'
                                />
                                <ReportRow
                                    number=''
                                    label='Payment may please be made in cash/open or crossed bank Cheque.'
                                    value=''
                                />
                            </tbody>
                        </table>

                        <p className='text-justify'>
                            As the amount of gratuity payable is less than Rupees one thousand, I shall request you to arrange for payment
                            of the sum to me by Postal Money Order at the address mentioned above after deducting postal money order
                            commission therefrom.
                        </p>

                        <div className='flex justify-between pt-4'>
                            <div>
                                <p>Place: {institute?.ivrmmcT_Name || 'Mysore'}</p>
                                <p>Date: {formatReportDate(new Date().toISOString())}</p>
                            </div>
                            <div className='pt-8 text-right'>
                                <p>Yours faithfully,</p>
                                <p className='mt-8'>Signature/Thumb impression of<br />the applicant employee.</p>
                            </div>
                        </div>

                        <div className='border-t pt-3 text-xs'>
                            <p>Note:</p>
                            <p>1. Strike out words not applicable.</p>
                            <p>2. Strike out paragraph or paragraph not applicable.</p>
                        </div>

                        <div className='no-print flex justify-center gap-4 border-t pt-4'>
                            <Button type='button' variant='outline' onClick={handleReset} className='w-32'>
                                <X className='mr-2 h-4 w-4' />
                                Cancel
                            </Button>
                            <Button type='button' onClick={() => window.print()} className='w-32'>
                                <Printer className='mr-2 h-4 w-4' />
                                Print
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function formatAddress(parts: Array<string | number | null | undefined>) {
    return parts
        .map((part) => String(part ?? '').trim())
        .filter(Boolean)
        .join(', ');
}

function formatReportDate(value?: string | null) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return `${String(date.getDate()).padStart(2, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${date.getFullYear()}`;
}

function getServiceDays(startValue?: string | null, endValue?: string | null) {
    if (!startValue) return '';
    const start = new Date(startValue);
    const end = endValue ? new Date(endValue) : new Date();
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '';

    const startUtc = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
    const endUtc = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
    return `${Math.max(0, Math.floor((endUtc - startUtc) / 86_400_000))} days`;
}

function ReportRow({
    number,
    label,
    value
}: {
    number: string;
    label: ReactNode;
    value: ReactNode;
}) {
    return (
        <tr>
            <td className='w-8 py-1 align-top'>{number}</td>
            <td className='py-1 pr-2 align-top'>{label}</td>
            <td className='w-5 py-1 align-top'>:</td>
            <td className='py-1 align-top'>{value}</td>
        </tr>
    );
}
