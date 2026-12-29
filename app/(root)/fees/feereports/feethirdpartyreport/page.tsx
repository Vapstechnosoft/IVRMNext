'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { FormError } from '@/components/ui/extension/field';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicYearDropdown } from '@/hooks/fees/useMasters';
import { feeItemWiseReportSophia } from '@/schemas/fees/reports';
import { getFeeThirdPartyReportData } from '@/server/fees/reports/fee_thirdparty_report';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { useEffect, useMemo, useState } from 'react';
import { Controller, type SubmitHandler, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import type { z } from 'zod';

type FormFields = z.infer<typeof feeItemWiseReportSophia>;

interface IAcademicYear {
    asmaY_Id: string | number;
    asmaY_Year: string;
    asmaY_Order?: number;
}

type ThirdPartyReportRow = Record<string, any> & {
    _rowId: number;
};

const KNOWN_COLUMN_LABELS: Record<string, string> = {
    fyptp_name: 'Name',
    studentname: 'Student Name',
    name: 'Name',
    fmh_feename: 'Head Name',
    fee_itemname: 'Item Name',
    headname: 'Head Name',
    asmay_year: 'Academic Year',
    fyp_receipt_no: 'Receipt No',
    receiptno: 'Receipt No',
    fyp_date: 'Date',
    date: 'Date',
    fyp_tot_amount: 'Paid Amount',
    paid: 'Paid Amount',
    paidamount: 'Paid Amount',
    amount: 'Amount',
    actual: 'Actual Amount',
    fine: 'Fine',
    discount: 'Discount',
    excess: 'Excess',
    balance: 'Balance',
    fyp_bank_or_cash: 'Mode of Payment',
    paymentmode: 'Mode of Payment',
    fyp_bank_name: 'Bank Name',
    bankname: 'Bank Name',
    fyp_dd_cheque_no: 'Cheque / DD No',
    fyptp_towards: 'Towards / Remarks',
    remarks: 'Remarks'
};

const HIDDEN_KEYS = new Set(['_rowid', '$id', '$type', '__typename', 'mi_id', 'asmay_id', 'fyptp_id', 'fyp_id', 'fmh_id']);

/** Format a backend field key into a readable table column header. */
function formatColumnLabel(key: string): string {
    const known = KNOWN_COLUMN_LABELS[key.toLowerCase()];
    if (known) return known;
    const stripped = key.replace(/^[a-zA-Z]+_/, '');
    return stripped
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
        .trim();
}

/** Extract an array of report rows from varying backend response structures. */
function extractThirdPartyReportRows(responseJson: any): any[] {
    if (!responseJson) return [];
    if (Array.isArray(responseJson)) return responseJson;

    const extractFromContainer = (container: any): any[] | null => {
        if (!container) return null;
        if (Array.isArray(container)) return container;
        if (Array.isArray(container.$values)) return container.$values;
        if (typeof container !== 'object') return null;

        if (Array.isArray(container.list) && container.list.length > 0) {
            const first = container.list[0];
            if (typeof first?.result_data === 'string') {
                try {
                    const parsed = JSON.parse(first.result_data);
                    if (Array.isArray(parsed)) return parsed;
                } catch {
                    // Fall back to container.list if result_data is not JSON
                }
            }
            return container.list;
        }

        const preferredKeys = [
            'thirdpartyreport',
            'thirdPartyReportData',
            'thirdpartyReportData',
            'getthirdpartyreport',
            'reportdatelist',
            'reportdata',
            'reportData',
            'reportlist',
            'result',
            'items'
        ];
        for (const k of preferredKeys) {
            if (Array.isArray(container[k])) return container[k];
            if (Array.isArray(container[k]?.$values)) return container[k].$values;
        }

        for (const val of Object.values(container)) {
            if (Array.isArray(val)) return val;
            if (val && typeof val === 'object' && Array.isArray((val as any).$values)) {
                return (val as any).$values;
            }
        }
        return null;
    };

    return extractFromContainer(responseJson.data) ?? extractFromContainer(responseJson) ?? [];
}

/** Format a cell value for display in the table, Excel export, and print view. */
function formatCellValue(value: any, key: string): string {
    if (value === null || value === undefined || value === '') return '-';
    if (typeof value === 'number') return value.toLocaleString();
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    const str = String(value).trim();
    if (!str) return '-';

    if (key.toLowerCase().includes('date') && /^\d{4}-\d{2}-\d{2}/.test(str)) {
        const parsed = new Date(str);
        if (!Number.isNaN(parsed.getTime())) {
            return parsed.toLocaleDateString('en-GB', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            });
        }
    }
    return str;
}

function escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export default function FeeThirdPartyReport() {
    const {
        handleSubmit,
        control,
        formState: { errors, isSubmitting }
    } = useForm<FormFields>({
        resolver: zodResolver(feeItemWiseReportSophia),
        defaultValues: {
            academicYearId: undefined,
            classId: undefined,
            sectionId: undefined,
            classwise: false,
            fromDate: format(new Date(), 'yyyy-MM-dd'),
            toDate: format(new Date(), 'yyyy-MM-dd')
        }
    });

    const [academicYears, setAcademicYears] = useState<IAcademicYear[]>([]);
    const [reportData, setReportData] = useState<ThirdPartyReportRow[]>([]);
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [hasSearched, setHasSearched] = useState(false);

    const { data: academicData, isLoading: loadingAcademic, error: academicError } = useAcademicYearDropdown();

    useEffect(() => {
        if (academicError) {
            toast.error(academicError?.message || 'Failed to load academic years');
            setAcademicYears([]);
            return;
        }
        if (academicData?.data && Array.isArray(academicData.data)) {
            const formatted: IAcademicYear[] = academicData.data.map((item: any) => ({
                asmaY_Id: item.asmaY_Id ?? '',
                asmaY_Year: item.asmaY_Year ?? 'Unknown Year',
                asmaY_Order: item.asmaY_Order ?? 0
            }));
            setAcademicYears(formatted);
        }
    }, [academicData, academicError]);

    const columns = useMemo(() => {
        if (reportData.length === 0) return [] as Array<{ key: string; label: string; isNumeric: boolean }>;
        const seen = new Set<string>();
        const keys: string[] = [];

        for (const row of reportData) {
            for (const key of Object.keys(row)) {
                const lower = key.toLowerCase();
                if (HIDDEN_KEYS.has(lower) || seen.has(key)) continue;
                seen.add(key);
                keys.push(key);
            }
        }

        return keys.map((key) => ({
            key,
            label: formatColumnLabel(key),
            isNumeric: reportData.some((row) => typeof row[key] === 'number')
        }));
    }, [reportData]);

    const toggleAllRows = () => {
        if (selectedIds.length === reportData.length) {
            setSelectedIds([]);
        } else {
            setSelectedIds(reportData.map((r) => r._rowId));
        }
    };

    const toggleRow = (rowId: number) => {
        setSelectedIds((prev) => (prev.includes(rowId) ? prev.filter((x) => x !== rowId) : [...prev, rowId]));
    };

    const onSubmit: SubmitHandler<FormFields> = async (data) => {
        try {
            setHasSearched(true);
            const apiData = await getFeeThirdPartyReportData(Number(data.academicYearId), data.fromDate, data.toDate);
            const responseJson = typeof apiData === 'string' ? JSON.parse(apiData) : apiData;

            if (responseJson?.success === false) {
                setReportData([]);
                setSelectedIds([]);
                toast.error(responseJson.message || 'Failed to generate report');
                return;
            }

            const rawRows = extractThirdPartyReportRows(responseJson);
            const rows: ThirdPartyReportRow[] = rawRows
                .filter((item) => item && typeof item === 'object')
                .map((item, index) => ({
                    ...item,
                    _rowId: index + 1
                }));

            setReportData(rows);
            setSelectedIds(rows.map((r) => r._rowId));

            if (rows.length > 0) {
                toast.success('Report Generated Successfully');
            } else {
                toast.info(responseJson?.message || 'No Data Found');
            }
        } catch (error: any) {
            console.error('Error generating third party report:', error);
            setReportData([]);
            setSelectedIds([]);
            toast.error(typeof error === 'string' ? error : error?.message || 'Failed to generate report');
        }
    };

    const selectedRows = reportData.filter((r) => selectedIds.includes(r._rowId));

    const handleExport = () => {
        if (!selectedRows.length) {
            toast.error('Please select at least one record');
            return;
        }

        const dataForExcel = selectedRows.map((row, index) => {
            const excelRow: Record<string, any> = { 'Sl No': index + 1 };
            for (const col of columns) {
                const raw = row[col.key];
                excelRow[col.label] = typeof raw === 'number' ? raw : formatCellValue(raw, col.key);
            }
            return excelRow;
        });

        const worksheet = XLSX.utils.json_to_sheet(dataForExcel);
        const workbook = XLSX.utils.book_new();
        worksheet['!cols'] = Object.keys(dataForExcel[0] || {}).map((key) => ({
            wch: Math.min(Math.max(key.length, ...dataForExcel.map((r) => String(r[key] ?? '').length)) + 2, 50)
        }));

        XLSX.utils.book_append_sheet(workbook, worksheet, 'Third Party Report');
        XLSX.writeFile(workbook, 'Fee_Third_Party_Report.xlsx');
    };

    const handlePrint = () => {
        if (!selectedRows.length) {
            toast.error('No data selected to print');
            return;
        }

        const printWindow = window.open('', '', 'width=1200,height=800');
        if (!printWindow) return;

        const headersHtml = ['Sl No', ...columns.map((c) => c.label)].map((label) => `<th>${escapeHtml(label)}</th>`).join('');
        const bodyHtml = selectedRows
            .map((row, index) => {
                const cells = [
                    `<td style="text-align:center">${index + 1}</td>`,
                    ...columns.map(
                        (col) =>
                            `<td style="text-align:${col.isNumeric ? 'right' : 'left'}">${escapeHtml(formatCellValue(row[col.key], col.key))}</td>`
                    )
                ].join('');
                return `<tr>${cells}</tr>`;
            })
            .join('');

        printWindow.document.write(`
            <html>
            <head>
                <title>Fee Third Party Report</title>
                <style>
                    body { font-family: Arial, sans-serif; padding: 20px; }
                    h2 { text-align: center; margin-bottom: 16px; }
                    table { width: 100%; border-collapse: collapse; }
                    th, td { border: 1px solid #333; padding: 6px; font-size: 12px; }
                    th { background: #eaeaea; }
                    tr:nth-child(even) td { background: #fafafa; }
                    @media print { body { margin: 0; } }
                </style>
            </head>
            <body>
                <h2>Fee Third Party Report</h2>
                <table>
                    <thead><tr>${headersHtml}</tr></thead>
                    <tbody>${bodyHtml}</tbody>
                </table>
            </body>
            </html>
        `);

        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
    };

    return (
        <div className='min-h-screen bg-gray-50 py-8'>
            <form onSubmit={handleSubmit(onSubmit)} className='space-y-8'>
                <div className='mx-auto max-w-7xl'>
                    <Card className='border-0 shadow-xl'>
                        <div className='place-items-center p-8'>
                            <div className='space-y-8'>
                                <div className='flex items-center gap-12'>
                                    {/* Academic Year */}
                                    <div className='flex w-[420px] items-center gap-4'>
                                        <Label className='w-36 text-right'>
                                            Academic Year <span className='text-red-500'>*</span>
                                        </Label>

                                        <div className='flex-1'>
                                            <Controller
                                                name='academicYearId'
                                                control={control}
                                                render={({ field }) => (
                                                    <Select
                                                        value={field.value?.toString()}
                                                        onValueChange={(v) => field.onChange(Number(v))}>
                                                        <SelectTrigger className='w-full'>
                                                            <SelectValue placeholder='--Select Academic Year--' />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {loadingAcademic ? (
                                                                <SelectItem value='loading' disabled>
                                                                    Loading...
                                                                </SelectItem>
                                                            ) : (
                                                                academicYears?.map((item: any) => (
                                                                    <SelectItem key={item.asmaY_Id} value={item.asmaY_Id.toString()}>
                                                                        {item.asmaY_Year}
                                                                    </SelectItem>
                                                                ))
                                                            )}
                                                        </SelectContent>
                                                    </Select>
                                                )}
                                            />
                                            {errors.academicYearId && <FormError>{errors.academicYearId.message}</FormError>}
                                        </div>
                                    </div>
                                </div>

                                {/* Dates */}
                                <div className='flex items-center gap-12'>
                                    <div className='flex w-[420px] items-center gap-4'>
                                        <Label htmlFor='fromDate'>
                                            From Date: <span className='text-red-500'>*</span>
                                        </Label>
                                        <Controller
                                            name='fromDate'
                                            control={control}
                                            render={({ field }) => (
                                                <div className='flex-1'>
                                                    <Input
                                                        id='fromDate'
                                                        type='date'
                                                        {...field}
                                                        className='w-full rounded border px-3 py-1'
                                                    />
                                                    {errors.fromDate && <FormError>{errors.fromDate.message}</FormError>}
                                                </div>
                                            )}
                                        />
                                    </div>

                                    <div className='flex w-[420px] items-center gap-4'>
                                        <Label htmlFor='toDate'>
                                            To Date: <span className='text-red-500'>*</span>
                                        </Label>
                                        <Controller
                                            name='toDate'
                                            control={control}
                                            render={({ field }) => (
                                                <div className='flex-1'>
                                                    <Input id='toDate' type='date' {...field} className='w-full rounded border px-3 py-1' />
                                                    {errors.toDate && <FormError>{errors.toDate.message}</FormError>}
                                                </div>
                                            )}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <div className='flex justify-end gap-4 border-t pt-8'>
                                        <Button
                                            size='lg'
                                            variant='outline'
                                            className='px-8'
                                            onClick={() => window.location.reload()}
                                            type='button'>
                                            Cancel
                                        </Button>
                                        <Button type='submit' disabled={isSubmitting} className='px-12'>
                                            {isSubmitting ? 'Generating...' : 'Report'}
                                        </Button>
                                    </div>

                                    {reportData.length > 0 ? (
                                        <div className='mx-10 mt-10'>
                                            <CollapsibleSection
                                                defaultOpen={true}
                                                variant='default'
                                                size='lg'
                                                className='shadow-lg transition-shadow duration-300 hover:shadow-xl'>
                                                <div className='flex items-center justify-between border-b bg-primary/5 px-8 py-6'>
                                                    <div className='text-center'>
                                                        <h2 className='font-bold text-2xl text-primary'>Fee Third Party Report</h2>
                                                    </div>
                                                    <div className='flex gap-2'>
                                                        <Button
                                                            type='button'
                                                            size='sm'
                                                            className='h-8 w-auto px-3 text-xs'
                                                            onClick={handleExport}>
                                                            Export Excel
                                                        </Button>

                                                        <Button
                                                            type='button'
                                                            size='sm'
                                                            variant='outline'
                                                            className='h-8 w-auto px-3 text-xs'
                                                            onClick={handlePrint}>
                                                            Print
                                                        </Button>
                                                    </div>
                                                </div>
                                                <div>
                                                    <div className='overflow-x-auto px-8 pb-8'>
                                                        <table className='w-full border-collapse border border-gray-300 text-sm'>
                                                            <thead className='bg-primary text-white'>
                                                                <tr>
                                                                    <th className='p-2 text-center'>
                                                                        <Checkbox
                                                                            checked={
                                                                                selectedIds.length === reportData.length &&
                                                                                reportData.length > 0
                                                                            }
                                                                            onCheckedChange={toggleAllRows}
                                                                        />
                                                                    </th>
                                                                    <th className='border px-2 py-2 text-center font-semibold'>Sl No</th>
                                                                    {columns.map((col) => (
                                                                        <th
                                                                            key={col.key}
                                                                            className='border px-2 py-2 text-center font-semibold'>
                                                                            {col.label}
                                                                        </th>
                                                                    ))}
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {reportData.map((row, index) => (
                                                                    <tr
                                                                        key={row._rowId}
                                                                        className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                                                                        <td className='p-2 text-center'>
                                                                            <Checkbox
                                                                                checked={selectedIds.includes(row._rowId)}
                                                                                onCheckedChange={() => toggleRow(row._rowId)}
                                                                            />
                                                                        </td>
                                                                        <td className='border px-2 py-2 text-center'>{index + 1}</td>
                                                                        {columns.map((col) => (
                                                                            <td
                                                                                key={col.key}
                                                                                className={`border px-2 py-2 ${col.isNumeric ? 'text-right' : 'text-left'}`}>
                                                                                {formatCellValue(row[col.key], col.key)}
                                                                            </td>
                                                                        ))}
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                </div>
                                            </CollapsibleSection>
                                        </div>
                                    ) : (
                                        hasSearched &&
                                        !isSubmitting && (
                                            <div className='mt-8 text-center text-gray-500 text-sm'>
                                                No records found for the selected academic year and date range.
                                            </div>
                                        )
                                    )}
                                </div>
                            </div>
                        </div>
                    </Card>
                </div>
            </form>
        </div>
    );
}
