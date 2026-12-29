'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { ArrowUpDown, ChevronLeft, ChevronRight, FileSpreadsheet, FileText, Printer, RotateCcw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { FormError } from '@/components/ui/extension/field';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { useAcademicYearDropdown } from '@/hooks/fees/useMasters';
import { feeReceiptLogo } from '@/hooks/fees/useReports';
import { collegeFeeReceiptDeleteReportSchema } from '@/schemas/fees/reports';
import { getCollegeFeeReceiptDeleteReport } from '@/server/fees/reports/college_fee_receipt_delete_report';
import type { ICollegeFeeReceiptDeleteItem } from '@/types/fees/reports/college_fee_receipt_delete_report';
import { exportToExcel, printTable } from './_components/print-and-export-excel';

type FormFields = z.infer<typeof collegeFeeReceiptDeleteReportSchema>;

export default function CollegeFeeReceiptDeleteReportPage() {
    const today = format(new Date(), 'yyyy-MM-dd');

    const {
        control,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting }
    } = useForm<FormFields>({
        resolver: zodResolver(collegeFeeReceiptDeleteReportSchema),
        defaultValues: {
            academicYearId: undefined as any,
            fromDate: today,
            toDate: today
        }
    });

    const { data: academicYearsData, isLoading: loadingYears } = useAcademicYearDropdown();
    const { data: logoData } = feeReceiptLogo();

    const [reportData, setReportData] = useState<ICollegeFeeReceiptDeleteItem[]>([]);
    const [selectedRows, setSelectedRows] = useState<ICollegeFeeReceiptDeleteItem[]>([]);
    const [searchTerm, setSearchTerm] = useState('');

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [sortColumn, setSortColumn] = useState<keyof ICollegeFeeReceiptDeleteItem>('FYP_ReceiptDate');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

    const academicYears = useMemo(() => {
        if (!academicYearsData?.data || !Array.isArray(academicYearsData.data)) return [];
        return academicYearsData.data;
    }, [academicYearsData]);

    const onSubmit = async (data: FormFields) => {
        try {
            setReportData([]);
            setSelectedRows([]);
            setCurrentPage(1);

            const payload = {
                ASMAY_Id: Number(data.academicYearId),
                Fromdate: data.fromDate,
                Todate: data.toDate
            };

            const response = await getCollegeFeeReceiptDeleteReport(payload);
            const rawResponse: any = response?.data || response?.rawResponse || response;
            const list: ICollegeFeeReceiptDeleteItem[] = rawResponse?.reportdatelist || (Array.isArray(rawResponse) ? rawResponse : []);

            if (list && list.length > 0) {
                setReportData(list);
                toast.success(`Found ${list.length} records`);
            } else {
                toast.info('No Record Found');
            }
        } catch (error: any) {
            toast.error(error?.message || 'Failed to fetch report');
        }
    };

    const handleReset = () => {
        reset({
            academicYearId: undefined as any,
            fromDate: today,
            toDate: today
        });
        setReportData([]);
        setSelectedRows([]);
        setSearchTerm('');
        setCurrentPage(1);
    };

    const filteredData = useMemo(() => {
        if (!searchTerm.trim()) return reportData;
        const query = searchTerm.toLowerCase().trim();
        return reportData.filter((item) => {
            return (
                (item.Student_Name?.toLowerCase().includes(query) ?? false) ||
                (item.AMCST_AdmNo?.toLowerCase().includes(query) ?? false) ||
                (item.FYP_ReceiptNo?.toLowerCase().includes(query) ?? false) ||
                (item.AMB_BranchName?.toLowerCase().includes(query) ?? false) ||
                (item.ACMS_SectionName?.toLowerCase().includes(query) ?? false)
            );
        });
    }, [reportData, searchTerm]);

    const sortedData = useMemo(() => {
        return [...filteredData].sort((a, b) => {
            const valA = a[sortColumn] ?? '';
            const valB = b[sortColumn] ?? '';

            if (typeof valA === 'number' && typeof valB === 'number') {
                return sortDirection === 'asc' ? valA - valB : valB - valA;
            }
            return sortDirection === 'asc' ? String(valA).localeCompare(String(valB)) : String(valB).localeCompare(String(valA));
        });
    }, [filteredData, sortColumn, sortDirection]);

    const paginatedData = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return sortedData.slice(start, start + pageSize);
    }, [sortedData, currentPage, pageSize]);

    const totalPages = Math.ceil(sortedData.length / pageSize) || 1;

    const totalAmount = useMemo(() => {
        return reportData.reduce((sum, item) => sum + (Number(item.FTCP_PaidAmount) || 0), 0);
    }, [reportData]);

    const isAllSelected = filteredData.length > 0 && selectedRows.length === filteredData.length;
    const isIndeterminate = selectedRows.length > 0 && selectedRows.length < filteredData.length;

    const handleSelectAll = (checked: boolean | 'indeterminate') => {
        if (checked === true) {
            setSelectedRows([...filteredData]);
        } else {
            setSelectedRows([]);
        }
    };

    const handleRowSelect = (item: ICollegeFeeReceiptDeleteItem) => {
        setSelectedRows((prev) =>
            prev.some((r) => r.FYP_ReceiptNo === item.FYP_ReceiptNo)
                ? prev.filter((r) => r.FYP_ReceiptNo !== item.FYP_ReceiptNo)
                : [...prev, item]
        );
    };

    const handleSort = (column: keyof ICollegeFeeReceiptDeleteItem) => {
        if (sortColumn === column) {
            setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortColumn(column);
            setSortDirection('asc');
        }
    };

    return (
        <div className='space-y-6'>
            <CollapsibleSection title='College Fee Receipt Delete Report' defaultOpen={true}>
                <form onSubmit={handleSubmit(onSubmit)} className='space-y-6'>
                    <div className='grid grid-cols-1 gap-6 md:grid-cols-3'>
                        {/* Academic Year */}
                        <div className='space-y-2'>
                            <Label htmlFor='academicYearId'>
                                Academic Year <span className='text-destructive'>*</span>
                            </Label>
                            <Controller
                                name='academicYearId'
                                control={control}
                                render={({ field }) => (
                                    <Select
                                        value={field.value ? String(field.value) : undefined}
                                        onValueChange={(val) => field.onChange(Number(val))}>
                                        <SelectTrigger id='academicYearId' className='w-full'>
                                            <SelectValue placeholder={loadingYears ? 'Loading...' : '-- Select Year --'} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {academicYears.map((year: any) => (
                                                <SelectItem key={year.asmaY_Id} value={String(year.asmaY_Id)}>
                                                    {year.asmaY_Year}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                            {errors.academicYearId && <FormError>{errors.academicYearId.message}</FormError>}
                        </div>

                        {/* From Date */}
                        <div className='space-y-2'>
                            <Label htmlFor='fromDate'>
                                From Date <span className='text-destructive'>*</span>
                            </Label>
                            <Controller
                                name='fromDate'
                                control={control}
                                render={({ field }) => <Input id='fromDate' type='date' {...field} className='w-full' />}
                            />
                            {errors.fromDate && <FormError>{errors.fromDate.message}</FormError>}
                        </div>

                        {/* To Date */}
                        <div className='space-y-2'>
                            <Label htmlFor='toDate'>
                                To Date <span className='text-destructive'>*</span>
                            </Label>
                            <Controller
                                name='toDate'
                                control={control}
                                render={({ field }) => <Input id='toDate' type='date' {...field} className='w-full' />}
                            />
                            {errors.toDate && <FormError>{errors.toDate.message}</FormError>}
                        </div>
                    </div>

                    <div className='flex flex-wrap items-center justify-center gap-3 border-t pt-4'>
                        <Button type='submit' disabled={isSubmitting} className='min-w-[120px]'>
                            <FileText className='mr-2 h-4 w-4' />
                            {isSubmitting ? 'Loading...' : 'Report'}
                        </Button>
                        <Button type='button' variant='outline' onClick={handleReset} className='min-w-[100px]'>
                            <RotateCcw className='mr-2 h-4 w-4' />
                            Cancel
                        </Button>

                        {reportData.length > 0 && (
                            <>
                                <Button
                                    type='button'
                                    variant='secondary'
                                    onClick={() => exportToExcel(selectedRows.length > 0 ? selectedRows : reportData)}>
                                    <FileSpreadsheet className='mr-2 h-4 w-4' />
                                    Export to Excel {selectedRows.length > 0 && `(${selectedRows.length})`}
                                </Button>
                                <Button
                                    type='button'
                                    variant='secondary'
                                    onClick={() => {
                                        const printItems = selectedRows.length > 0 ? selectedRows : reportData;
                                        printTable(printItems, (logoData?.data as any)?.asC_Logo_Path);
                                    }}>
                                    <Printer className='mr-2 h-4 w-4' />
                                    Print {selectedRows.length > 0 && `(${selectedRows.length})`}
                                </Button>
                            </>
                        )}
                    </div>
                </form>
            </CollapsibleSection>

            {reportData.length > 0 && (
                <CollapsibleSection title='College Fee Receipt Delete Records' defaultOpen={true}>
                    <Card className='space-y-4 p-4'>
                        <div className='flex flex-col items-center justify-between gap-4 md:flex-row'>
                            <div className='flex items-center gap-4 font-medium text-sm'>
                                <div>
                                    Total Records: <Badge variant='secondary'>{reportData.length}</Badge>
                                </div>
                                {searchTerm && (
                                    <div>
                                        Filtered: <Badge variant='outline'>{filteredData.length}</Badge>
                                    </div>
                                )}
                                {selectedRows.length > 0 && (
                                    <div>
                                        Selected: <Badge variant='default'>{selectedRows.length}</Badge>
                                    </div>
                                )}
                            </div>

                            <div className='relative w-full md:w-72'>
                                <Search className='absolute top-2.5 left-3 h-4 w-4 text-muted-foreground' />
                                <Input
                                    placeholder='Search here...'
                                    value={searchTerm}
                                    onChange={(e) => {
                                        setSearchTerm(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className='pl-9'
                                />
                            </div>
                        </div>

                        <div className='overflow-x-auto rounded-md border'>
                            <table className='w-full text-sm'>
                                <thead className='border-b bg-muted/60 font-medium text-muted-foreground text-xs uppercase'>
                                    <tr>
                                        <th className='w-10 p-3 text-center'>
                                            <Checkbox
                                                checked={isAllSelected ? true : isIndeterminate ? 'indeterminate' : false}
                                                onCheckedChange={handleSelectAll}
                                                aria-label='Select All'
                                            />
                                        </th>
                                        <th className='w-14 p-3 text-center'>SL.NO</th>
                                        <th className='cursor-pointer p-3' onClick={() => handleSort('Student_Name')}>
                                            <div className='flex items-center gap-1'>
                                                Student Name <ArrowUpDown className='h-3 w-3' />
                                            </div>
                                        </th>
                                        <th className='cursor-pointer p-3' onClick={() => handleSort('AMCST_AdmNo')}>
                                            <div className='flex items-center gap-1'>
                                                Admission No <ArrowUpDown className='h-3 w-3' />
                                            </div>
                                        </th>
                                        <th className='p-3'>Branch / Section</th>
                                        <th className='cursor-pointer p-3' onClick={() => handleSort('FYP_ReceiptNo')}>
                                            <div className='flex items-center gap-1'>
                                                Receipt No <ArrowUpDown className='h-3 w-3' />
                                            </div>
                                        </th>
                                        <th className='cursor-pointer p-3 text-center' onClick={() => handleSort('FYP_ReceiptDate')}>
                                            <div className='flex items-center justify-center gap-1'>
                                                Payment Date <ArrowUpDown className='h-3 w-3' />
                                            </div>
                                        </th>
                                        <th className='cursor-pointer p-3 text-right' onClick={() => handleSort('FTCP_PaidAmount')}>
                                            <div className='flex items-center justify-end gap-1'>
                                                Total Amount <ArrowUpDown className='h-3 w-3' />
                                            </div>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className='divide-y'>
                                    {paginatedData.map((row, index) => {
                                        const isSelected = selectedRows.some((r) => r.FYP_ReceiptNo === row.FYP_ReceiptNo);
                                        return (
                                            <tr
                                                key={row.FYP_ReceiptNo || index}
                                                className={`transition-colors hover:bg-muted/40 ${isSelected ? 'bg-primary/5' : ''}`}>
                                                <td className='p-3 text-center'>
                                                    <Checkbox
                                                        checked={isSelected}
                                                        onCheckedChange={() => handleRowSelect(row)}
                                                        aria-label='Select Row'
                                                    />
                                                </td>
                                                <td className='p-3 text-center'>{(currentPage - 1) * pageSize + index + 1}</td>
                                                <td className='p-3 font-medium'>{row.Student_Name || '-'}</td>
                                                <td className='p-3'>{row.AMCST_AdmNo || '-'}</td>
                                                <td className='p-3 text-muted-foreground'>
                                                    {row.AMB_BranchName} : {row.ACMS_SectionName}
                                                </td>
                                                <td className='p-3 font-mono text-xs'>{row.FYP_ReceiptNo}</td>
                                                <td className='p-3 text-center'>
                                                    {row.FYP_ReceiptDate ? new Date(row.FYP_ReceiptDate).toLocaleDateString('en-GB') : '-'}
                                                </td>
                                                <td className='p-3 text-right font-medium'>
                                                    {(Number(row.FTCP_PaidAmount) || 0).toFixed(2)}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    <tr className='border-t bg-muted/80 font-bold'>
                                        <td colSpan={7} className='p-3 text-right'>
                                            Grand Total:
                                        </td>
                                        <td className='p-3 text-right'>{totalAmount.toFixed(2)}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <div className='flex flex-col items-center justify-between gap-4 pt-2 sm:flex-row'>
                            <div className='flex items-center gap-2 text-muted-foreground text-sm'>
                                <span>Rows per page:</span>
                                <Select
                                    value={String(pageSize)}
                                    onValueChange={(val) => {
                                        setPageSize(Number(val));
                                        setCurrentPage(1);
                                    }}>
                                    <SelectTrigger className='h-8 w-16'>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value='10'>10</SelectItem>
                                        <SelectItem value='25'>25</SelectItem>
                                        <SelectItem value='50'>50</SelectItem>
                                        <SelectItem value='100'>100</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className='flex items-center gap-4 font-medium text-sm'>
                                <span>
                                    Page {currentPage} of {totalPages}
                                </span>
                                <div className='flex items-center gap-1'>
                                    <Button
                                        variant='outline'
                                        size='icon'
                                        className='h-8 w-8'
                                        disabled={currentPage <= 1}
                                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}>
                                        <ChevronLeft className='h-4 w-4' />
                                    </Button>
                                    <Button
                                        variant='outline'
                                        size='icon'
                                        className='h-8 w-8'
                                        disabled={currentPage >= totalPages}
                                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}>
                                        <ChevronRight className='h-4 w-4' />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </Card>
                </CollapsibleSection>
            )}
        </div>
    );
}
