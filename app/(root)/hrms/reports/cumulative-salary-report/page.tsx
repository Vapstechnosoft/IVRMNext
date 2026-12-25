'use client';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/extension/field';
//import { useReactToPrint } from 'react-to-print';
// Commented out due to build error
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { FormProvider } from '@/components/ui/form/form-provider';
import { MultiSelect } from '@/components/ui/multi-select';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLeaveYearDropdown } from '@/hooks/hrms/useMasters';
import { useCumulativeSalaryReport, useReportDepartments, useReportDesignations, useReportGroupTypes } from '@/hooks/hrms/useReports';
import { exportToExcel } from '@/lib/export-to-file';
import { Download, Loader2, Printer, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { printCumulativeSalaryReport } from './_components/print-utils';

// Static Month List (copied from Exam Module reference)
const MONTH_LIST = [
    { id: 1, name: 'January' },
    { id: 2, name: 'February' },
    { id: 3, name: 'March' },
    { id: 4, name: 'April' },
    { id: 5, name: 'May' },
    { id: 6, name: 'June' },
    { id: 7, name: 'July' },
    { id: 8, name: 'August' },
    { id: 9, name: 'September' },
    { id: 10, name: 'October' },
    { id: 11, name: 'November' },
    { id: 12, name: 'December' }
];

const toAmount = (value: unknown) => {
    const amount = Number(value);
    return Number.isFinite(amount) ? amount : 0;
};

const formatAmount = (value: unknown) => toAmount(value).toLocaleString('en-IN', { maximumFractionDigits: 2 });

interface FilterFormValues {
    year: string;
    month: string;
    groupType: string[];
    department: string[];
    designation: string[];
}

export default function CumulativeSalaryReportPage() {
    return (
        <FormProvider>
            <CumulativeSalaryReportContent />
        </FormProvider>
    );
}

function CumulativeSalaryReportContent() {
    const [reportData, setReportData] = useState<any>(null);
    const { control, handleSubmit, watch, reset } = useForm<FilterFormValues>({
        defaultValues: {
            year: '',
            month: '',
            groupType: [],
            department: [],
            designation: []
        }
    });

    const handleCancel = () => {
        reset();
        setReportData(null);
    };

    const watchedGroupType = watch('groupType');
    const watchedDepartment = watch('department');
    const watchedDesignation = watch('designation');

    // Queries
    const { data: yearsData, isLoading: isLoadingYears } = useLeaveYearDropdown();

    const handlePrint = () => {
        if (!reportData) {
            toast.error('No data to print');
            return;
        }

        const selectedYear = yearsData?.data?.find((y: any) => y.hrmlY_Id.toString() === watch('year'))?.hrmlY_LeaveYear || '';
        const selectedMonth = MONTH_LIST.find((m) => m.id.toString() === watch('month'))?.name || '';

        printCumulativeSalaryReport(reportData, selectedMonth, selectedYear);
    };
    const handleExport = () => {
        if (!reportData || !Array.isArray(reportData) || reportData.length === 0) {
            toast.error('No data to export');
            return;
        }

        const uniqueEarnings = new Map();
        const uniqueDeductions = new Map();
        reportData.forEach((row: any) => {
            (row.earningresult || []).forEach((e: any) => {
                if (!uniqueEarnings.has(e.hrmeD_Id)) uniqueEarnings.set(e.hrmeD_Id, e);
            });
            (row.deductionresult || []).forEach((d: any) => {
                if (!uniqueDeductions.has(d.hrmeD_Id)) uniqueDeductions.set(d.hrmeD_Id, d);
            });
        });
        const earningDetails = Array.from(uniqueEarnings.values()).sort((a: any, b: any) => a.hrmeD_Order - b.hrmeD_Order);
        const deductionDetails = Array.from(uniqueDeductions.values()).sort((a: any, b: any) => a.hrmeD_Order - b.hrmeD_Order);

        const processedContent = reportData.map((row: any) => {
            const newRow: any = { ...row };
            earningDetails.forEach((head: any) => {
                const val = (row.earningresult || []).find((e: any) => e.hrmeD_Id === head.hrmeD_Id);
                newRow[`earning_${head.hrmeD_Id}`] = val ? val.hresD_Amount : 0;
            });
            deductionDetails.forEach((head: any) => {
                const val = (row.deductionresult || []).find((d: any) => d.hrmeD_Id === head.hrmeD_Id);
                newRow[`deduction_${head.hrmeD_Id}`] = val ? val.hresD_Amount : 0;
            });
            return newRow;
        });

        const safeColumns = [
            { label: 'Employee Code', value: 'hrmE_EmployeeCode' },
            { label: 'Employee Name', value: 'hrmE_EmployeeFirstName' },
            { label: 'Designation', value: 'hrmdeS_DesignationName' },
            { label: 'Working Days', value: 'hreS_WorkingDays' },
            { label: 'Basic Salary', value: 'empGrossSal' },
            ...earningDetails.map((head: any) => ({
                label: head.hrmeD_Name,
                value: `earning_${head.hrmeD_Id}`
            })),
            { label: 'Gross Earning', value: 'grossEarning' },
            ...deductionDetails.map((head: any) => ({
                label: head.hrmeD_Name,
                value: `deduction_${head.hrmeD_Id}`
            })),
            { label: 'Total Deductions', value: 'grossDeduction' },
            { label: 'Net Pay', value: 'netSalary' }
        ];

        exportToExcel('CumulativeSalaryReport', JSON.stringify(safeColumns), JSON.stringify(processedContent));
    };
    const { data: groupTypesData, isLoading: isLoadingGroupTypes } = useReportGroupTypes();

    const groupTypeIds = watchedGroupType?.join(',') || '';
    const { data: departmentsData, isLoading: isLoadingDepartments } = useReportDepartments(groupTypeIds);

    const deptIds = watchedDepartment?.join(',') || '';
    const { data: designationsData, isLoading: isLoadingDesignations } = useReportDesignations(groupTypeIds, deptIds);

    const { mutate: generateReport, isPending: reportLoading } = useCumulativeSalaryReport();
    console.log('Report Data:', reportData);
    const onSubmit = (data: FilterFormValues) => {
        console.log('onSubmit', data);
        if (!data.year || !data.month || data.designation.length === 0) {
            toast.error('Please select Year, Month and at least one Designation');
            return;
        }

        const selectedYearObj = yearsData?.data?.find((y: any) => y.hrmlY_Id.toString() === data.year);

        const yearString = data.year;
        const monthName = data.month;

        console.log('yearString', yearString);
        console.log('monthName', monthName);
        console.log('data.designation', data.designation);
        generateReport(
            {
                hreS_Year: yearString,
                hreS_Month: monthName,
                hrmdeS_IdList: data.designation.map(Number),
                hrmD_IdList: data.department.map(Number),
                groupTypeIdList: data.groupType.map(Number),
                hrmdeS_Ids: 'string'
            },
            {
                onSuccess: (res) => {
                    console.log('API Response:', res);
                    if (res.success && res.data.length > 0) {
                        setReportData(res.data);
                        toast.success('Report generated successfully');
                    } else {
                        toast.error(res.message || 'No data found');
                    }
                }
            }
        );
    };

    const salaryHeads = useMemo(() => {
        const getHeads = (resultKey: 'earningresult' | 'deductionresult') => {
            const uniqueHeads = new Map<number, any>();

            if (Array.isArray(reportData)) {
                reportData.forEach((row: any) => {
                    (row[resultKey] || []).forEach((head: any) => {
                        const id = Number(head.hrmeD_Id);
                        if (Number.isFinite(id) && !uniqueHeads.has(id)) {
                            uniqueHeads.set(id, { ...head, hrmeD_Id: id });
                        }
                    });
                });
            }

            return Array.from(uniqueHeads.values()).sort((a: any, b: any) => toAmount(a.hrmeD_Order) - toAmount(b.hrmeD_Order));
        };

        return {
            earnings: getHeads('earningresult'),
            deductions: getHeads('deductionresult')
        };
    }, [reportData]);

    const totals = useMemo(() => {
        const earningHeadTotals = new Map<number, number>();
        const deductionHeadTotals = new Map<number, number>();
        salaryHeads.earnings.forEach((head: any) => earningHeadTotals.set(head.hrmeD_Id, 0));
        salaryHeads.deductions.forEach((head: any) => deductionHeadTotals.set(head.hrmeD_Id, 0));

        const result = {
            grossSalary: 0,
            grossEarning: 0,
            grossDeduction: 0,
            netPay: 0
        };

        if (Array.isArray(reportData)) {
            reportData.forEach((row: any) => {
                result.grossSalary += toAmount(row.empGrossSal);
                result.grossEarning += toAmount(row.grossEarning);
                result.grossDeduction += toAmount(row.grossDeduction);
                result.netPay += row.netSalary == null ? toAmount(row.grossEarning) - toAmount(row.grossDeduction) : toAmount(row.netSalary);

                (row.earningresult || []).forEach((item: any) => {
                    const id = Number(item.hrmeD_Id);
                    if (earningHeadTotals.has(id)) {
                        earningHeadTotals.set(id, (earningHeadTotals.get(id) || 0) + toAmount(item.hresD_Amount));
                    }
                });
                (row.deductionresult || []).forEach((item: any) => {
                    const id = Number(item.hrmeD_Id);
                    if (deductionHeadTotals.has(id)) {
                        deductionHeadTotals.set(id, (deductionHeadTotals.get(id) || 0) + toAmount(item.hresD_Amount));
                    }
                });
            });
        }

        return { ...result, earningHeadTotals, deductionHeadTotals };
    }, [reportData, salaryHeads]);

    return (
        <div className='container min-h-screen space-y-4 p-2'>
            {/* <div className='flex items-center justify-between'>
                <h2 className='font-bold text-2xl tracking-tight'>Cumulative Salary Report</h2>
            </div> */}

            <CollapsibleSection defaultOpen={true} title='Report Criteria' variant='outline' className='shadow-sm'>
                <form onSubmit={handleSubmit(onSubmit)} className='space-y-6'>
                    <div className='grid grid-cols-1 gap-6 lg:grid-cols-3'>
                        {/* Year */}
                        <div className='space-y-2'>
                            <Label>
                                Year <span className='text-destructive'>*</span>
                            </Label>
                            <Controller
                                name='year'
                                control={control}
                                render={({ field }) => (
                                    <Select onValueChange={field.onChange} value={field.value} disabled={isLoadingYears} key={field.value}>
                                        <SelectTrigger>
                                            <SelectValue placeholder={isLoadingYears ? 'Loading...' : 'Select Year'} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {yearsData?.data?.map((y: any) => (
                                                <SelectItem key={y.hrmlY_Id} value={y?.hrmlY_LeaveYear}>
                                                    {y?.hrmlY_LeaveYear}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                        </div>

                        {/* Month */}
                        <div className='space-y-2'>
                            <Label>
                                Month <span className='text-destructive'>*</span>
                            </Label>
                            <Controller
                                name='month'
                                control={control}
                                render={({ field }) => (
                                    <Select onValueChange={field.onChange} value={field.value} disabled={isLoadingYears} key={field.value}>
                                        <SelectTrigger>
                                            <SelectValue placeholder={isLoadingYears ? 'Loading...' : 'Select Month'} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {MONTH_LIST.map((m) => (
                                                <SelectItem key={m.id} value={m.name?.toString()}>
                                                    {m.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                        </div>

                        {/* Group Type */}
                        <div className='space-y-2'>
                            <Label>
                                Group Type <span className='text-destructive'>*</span>
                            </Label>
                            <Controller
                                name='groupType'
                                control={control}
                                render={({ field }) => (
                                    <MultiSelect
                                        options={
                                            groupTypesData?.data?.map((gt: any) => ({
                                                label: gt.value,
                                                value: gt.key.toString()
                                            })) || []
                                        }
                                        defaultValue={field.value}
                                        onValueChange={field.onChange}
                                        placeholder={isLoadingGroupTypes ? 'Loading...' : 'Select Group Types'}
                                        disabled={isLoadingGroupTypes}
                                    />
                                )}
                            />
                        </div>

                        {/* Department */}
                        <div className='space-y-2'>
                            <Label>
                                Department <span className='text-destructive'>*</span>
                            </Label>
                            <Controller
                                name='department'
                                control={control}
                                render={({ field }) => (
                                    <MultiSelect
                                        options={
                                            departmentsData?.data?.map((d: any) => ({
                                                label: d.hrmD_DepartmentName,
                                                value: d.hrmD_Id.toString()
                                            })) || []
                                        }
                                        defaultValue={field.value}
                                        onValueChange={field.onChange}
                                        placeholder={isLoadingDepartments ? 'Loading...' : 'Select Departments'}
                                        disabled={isLoadingDepartments}
                                    />
                                )}
                            />
                        </div>

                        {/* Designation */}
                        <div className='space-y-2'>
                            <Label>
                                Designation <span className='text-destructive'>*</span>
                            </Label>
                            <Controller
                                name='designation'
                                control={control}
                                render={({ field }) => (
                                    <MultiSelect
                                        options={
                                            designationsData?.data?.map((d: any) => ({
                                                label: d.hrmdeS_DesignationName,
                                                value: d.hrmdeS_Id.toString()
                                            })) || []
                                        }
                                        defaultValue={field.value}
                                        onValueChange={field.onChange}
                                        placeholder={isLoadingDesignations ? 'Loading...' : 'Select Designations'}
                                        disabled={isLoadingDesignations}
                                        maxHeight={200}
                                    />
                                )}
                            />
                        </div>
                    </div>

                    <div className='flex justify-end gap-2'>
                        <Button
                            type='button'
                            variant='outline'
                            onClick={handleCancel}
                            disabled={reportLoading}
                            className='w-32 rounded-xl border-orange-500 text-orange-600 transition-all hover:bg-orange-50'>
                            <X className='mr-2 h-4 w-4' />
                            CANCEL
                        </Button>
                        <Button type='submit' disabled={reportLoading} className='w-32 rounded-xl transition-all'>
                            {reportLoading ? <Loader2 className='mr-2 h-4 w-4 animate-spin' /> : <Search className='mr-2 h-4 w-4' />}
                            Generate
                        </Button>
                    </div>
                </form>
            </CollapsibleSection>

            {reportData && reportData.length > 0 && (
                <CollapsibleSection
                    title='Report Details'
                    defaultOpen={true}
                    className=''
                    rightElement={
                        <div className='flex gap-2'>
                            <Button variant='outline' size='sm' onClick={handleExport} className='gap-2'>
                                <Download className='h-4 w-4' />
                                Export
                            </Button>
                            <Button variant='outline' size='sm' onClick={handlePrint} className='gap-2'>
                                <Printer className='h-4 w-4' />
                                Print
                            </Button>
                        </div>
                    }>
                    <div className='max-h-[500px] overflow-auto print:hidden'>
                        <table className='w-max min-w-full border-collapse text-sm'>
                            <thead className='sticky top-0 z-20 bg-muted/50 text-left'>
                                <tr>
                                    <th rowSpan={2} className='border px-3 py-2 font-medium'>
                                        SL.No
                                    </th>
                                    <th rowSpan={2} className='min-w-32 border px-3 py-2 font-medium'>
                                        Employee Code
                                    </th>
                                    <th rowSpan={2} className='min-w-44 border px-3 py-2 font-medium'>
                                        Employee Name
                                    </th>
                                    <th rowSpan={2} className='min-w-36 border px-3 py-2 font-medium'>
                                        Designation
                                    </th>
                                    <th rowSpan={2} className='whitespace-nowrap border px-3 py-2 text-right font-medium'>
                                        Working Days
                                    </th>
                                    <th rowSpan={2} className='whitespace-nowrap border px-3 py-2 text-right font-medium'>
                                        LOP Amount
                                    </th>
                                    <th rowSpan={2} className='whitespace-nowrap border px-3 py-2 text-right font-medium'>
                                        Gross Salary
                                    </th>
                                    {salaryHeads.earnings.length > 0 && (
                                        <th
                                            colSpan={salaryHeads.earnings.length}
                                            className='border px-3 py-2 text-center font-medium text-muted-foreground'>
                                            Earnings
                                        </th>
                                    )}
                                    <th rowSpan={2} className='whitespace-nowrap border px-3 py-2 text-right font-medium'>
                                        Gross Earning
                                    </th>
                                    {salaryHeads.deductions.length > 0 && (
                                        <th
                                            colSpan={salaryHeads.deductions.length}
                                            className='border px-3 py-2 text-center font-medium text-muted-foreground'>
                                            Deductions
                                        </th>
                                    )}
                                    <th rowSpan={2} className='whitespace-nowrap border px-3 py-2 text-right font-medium'>
                                        Gross Deduction
                                    </th>
                                    <th
                                        rowSpan={2}
                                        className='whitespace-nowrap border px-3 py-2 text-right font-medium'
                                        style={{ boxShadow: 'inset -1px 0 0 #9ca3af' }}>
                                        Net Pay
                                    </th>
                                </tr>
                                <tr>
                                    {salaryHeads.earnings.map((head: any) => (
                                        <th key={`earning-head-${head.hrmeD_Id}`} className='whitespace-nowrap border px-3 py-2 font-medium'>
                                            {head.hrmeD_Name}
                                        </th>
                                    ))}
                                    {salaryHeads.deductions.map((head: any) => (
                                        <th key={`deduction-head-${head.hrmeD_Id}`} className='whitespace-nowrap border px-3 py-2 font-medium'>
                                            {head.hrmeD_Name}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {reportData.map((row: any, index: number) => (
                                    <tr key={row.hrmE_Id ?? row.HRME_Id ?? index} className='border-b transition-colors hover:bg-muted/50'>
                                        <td className='border px-3 py-2'>{index + 1}</td>
                                        <td className='border px-3 py-2'>{row.hrmE_EmployeeCode || row.HRME_EmployeeCode}</td>
                                        <td className='border px-3 py-2'>
                                            {row.employeeName ||
                                                [
                                                    row.hrmE_EmployeeFirstName || row.HRME_EmployeeFirstName,
                                                    row.hrmE_EmployeeMiddleName || row.HRME_EmployeeMiddleName,
                                                    row.hrmE_EmployeeLastName || row.HRME_EmployeeLastName
                                                ]
                                                    .filter(Boolean)
                                                    .join(' ')}
                                        </td>
                                        <td className='border px-3 py-2'>{row.hrmdeS_DesignationName || row.HRMDES_DesignationName}</td>
                                        <td className='border px-3 py-2 text-right'>{formatAmount(row.hreS_WorkingDays)}</td>
                                        <td className='border px-3 py-2 text-right'>{formatAmount(row.lopAmount)}</td>
                                        <td className='border px-3 py-2 text-right'>{formatAmount(row.empGrossSal)}</td>
                                        {salaryHeads.earnings.map((head: any) => {
                                            const amount = row.earningresult?.find((item: any) => Number(item.hrmeD_Id) === head.hrmeD_Id)
                                                ?.hresD_Amount;
                                            return (
                                                <td key={`earning-${row.HRME_Id ?? index}-${head.hrmeD_Id}`} className='border px-3 py-2 text-right'>
                                                    {formatAmount(amount)}
                                                </td>
                                            );
                                        })}
                                        <td className='border px-3 py-2 text-right font-medium'>{formatAmount(row.grossEarning)}</td>
                                        {salaryHeads.deductions.map((head: any) => {
                                            const amount = row.deductionresult?.find((item: any) => Number(item.hrmeD_Id) === head.hrmeD_Id)
                                                ?.hresD_Amount;
                                            return (
                                                <td
                                                    key={`deduction-${row.HRME_Id ?? index}-${head.hrmeD_Id}`}
                                                    className='border px-3 py-2 text-right'>
                                                    {formatAmount(amount)}
                                                </td>
                                            );
                                        })}
                                        <td className='border px-3 py-2 text-right font-medium'>{formatAmount(row.grossDeduction)}</td>
                                        <td
                                            className='border px-3 py-2 text-right font-semibold'
                                            style={{ boxShadow: 'inset -1px 0 0 #9ca3af' }}>
                                            {formatAmount(
                                                row.netSalary ?? toAmount(row.grossEarning) - toAmount(row.grossDeduction)
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot className='sticky bottom-0 z-10 bg-muted font-semibold'>
                                <tr>
                                    <td colSpan={6} className='border px-3 py-2'>
                                        Total
                                    </td>
                                    <td className='border px-3 py-2 text-right'>{formatAmount(totals.grossSalary)}</td>
                                    {salaryHeads.earnings.map((head: any) => (
                                        <td key={`earning-total-${head.hrmeD_Id}`} className='border px-3 py-2 text-right'>
                                            {formatAmount(totals.earningHeadTotals.get(head.hrmeD_Id))}
                                        </td>
                                    ))}
                                    <td className='border px-3 py-2 text-right'>{formatAmount(totals.grossEarning)}</td>
                                    {salaryHeads.deductions.map((head: any) => (
                                        <td key={`deduction-total-${head.hrmeD_Id}`} className='border px-3 py-2 text-right'>
                                            {formatAmount(totals.deductionHeadTotals.get(head.hrmeD_Id))}
                                        </td>
                                    ))}
                                    <td className='border px-3 py-2 text-right'>{formatAmount(totals.grossDeduction)}</td>
                                    <td className='border px-3 py-2 text-right' style={{ boxShadow: 'inset -1px 0 0 #9ca3af' }}>
                                        {formatAmount(totals.netPay)}
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </CollapsibleSection>
            )}
        </div>
    );
}
