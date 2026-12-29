'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { Input } from '@/components/ui/input';
import type { IMonthlyCollectionReportRow } from '@/types/fees/reports/monthly_collection_report';
import { ArrowDown, ArrowUp, ArrowUpDown, Download, Printer, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { formatCurrencyValue, getRowAdmNo, getRowMonthAmount, getRowReceiptDetails, getRowStudentName, getRowTotal } from './columns';
import { exportMonthlyCollectionToExcel, printMonthlyCollectionTable } from './print-and-export-excel';

interface MonthlyCollectionTableProps {
    rows: IMonthlyCollectionReportRow[];
    monthColumns: string[];
    isLoading?: boolean;
    logoUrl?: string;
    userName?: string;
    copyrightText?: string;
    fromDate?: string;
    toDate?: string;
}

type SortDirection = 'asc' | 'desc';

export function MonthlyCollectionTable({
    rows,
    monthColumns,
    isLoading = false,
    logoUrl,
    userName,
    copyrightText,
    fromDate,
    toDate
}: MonthlyCollectionTableProps) {
    const [search, setSearch] = useState('');
    const [sortKey, setSortKey] = useState<string | null>(null);
    const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
    const [selectedRowIndices, setSelectedRowIndices] = useState<number[]>([]);

    const indexedRows = useMemo(() => rows.map((row, idx) => ({ row, originalIndex: idx })), [rows]);

    useEffect(() => {
        setSelectedRowIndices(rows.map((_, idx) => idx));
        setSearch('');
        setSortKey(null);
    }, [rows]);

    const filteredAndSortedRows = useMemo(() => {
        let list = indexedRows;

        const trimmed = search.trim().toLowerCase();
        if (trimmed) {
            list = list.filter(({ row }) => {
                const admNo = getRowAdmNo(row).toLowerCase();
                const studentName = getRowStudentName(row).toLowerCase();
                const receipt = getRowReceiptDetails(row).toLowerCase();
                const total = String(getRowTotal(row)).toLowerCase();
                return admNo.includes(trimmed) || studentName.includes(trimmed) || receipt.includes(trimmed) || total.includes(trimmed);
            });
        }

        if (sortKey) {
            list = [...list].sort((a, b) => {
                let valA: string | number = '';
                let valB: string | number = '';

                if (sortKey === 'AdmNo') {
                    valA = getRowAdmNo(a.row);
                    valB = getRowAdmNo(b.row);
                } else if (sortKey === 'StudentName') {
                    valA = getRowStudentName(a.row);
                    valB = getRowStudentName(b.row);
                } else if (sortKey === 'ReceiptDetails') {
                    valA = getRowReceiptDetails(a.row);
                    valB = getRowReceiptDetails(b.row);
                } else if (sortKey === 'Total') {
                    valA = getRowTotal(a.row);
                    valB = getRowTotal(b.row);
                } else {
                    valA = getRowMonthAmount(a.row, sortKey);
                    valB = getRowMonthAmount(b.row, sortKey);
                }

                if (typeof valA === 'number' && typeof valB === 'number') {
                    return sortDirection === 'asc' ? valA - valB : valB - valA;
                }

                return sortDirection === 'asc' ? String(valA).localeCompare(String(valB)) : String(valB).localeCompare(String(valA));
            });
        }

        return list;
    }, [indexedRows, search, sortKey, sortDirection]);

    const handleSort = (key: string) => {
        if (sortKey === key) {
            setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortKey(key);
            setSortDirection('asc');
        }
    };

    const renderSortIcon = (key: string) => {
        if (sortKey !== key) return <ArrowUpDown className='ml-1 inline h-3.5 w-3.5 opacity-70' />;
        return sortDirection === 'asc' ? (
            <ArrowUp className='ml-1 inline h-3.5 w-3.5' />
        ) : (
            <ArrowDown className='ml-1 inline h-3.5 w-3.5' />
        );
    };

    const visibleIndices = filteredAndSortedRows.map((item) => item.originalIndex);
    const allVisibleSelected = visibleIndices.length > 0 && visibleIndices.every((idx) => selectedRowIndices.includes(idx));
    const someVisibleSelected = visibleIndices.some((idx) => selectedRowIndices.includes(idx)) && !allVisibleSelected;

    const toggleAllVisible = () => {
        if (allVisibleSelected) {
            setSelectedRowIndices((prev) => prev.filter((idx) => !visibleIndices.includes(idx)));
        } else {
            setSelectedRowIndices((prev) => Array.from(new Set([...prev, ...visibleIndices])));
        }
    };

    const toggleRow = (originalIndex: number) => {
        setSelectedRowIndices((prev) =>
            prev.includes(originalIndex) ? prev.filter((idx) => idx !== originalIndex) : [...prev, originalIndex]
        );
    };

    const selectedRows = useMemo(
        () => filteredAndSortedRows.filter((item) => selectedRowIndices.includes(item.originalIndex)).map((item) => item.row),
        [filteredAndSortedRows, selectedRowIndices]
    );

    const visibleRowsOnly = useMemo(() => filteredAndSortedRows.map((item) => item.row), [filteredAndSortedRows]);

    const monthTotals = useMemo(() => {
        const totals: Record<string, number> = {};
        for (const col of monthColumns) {
            totals[col] = visibleRowsOnly.reduce((sum, row) => sum + getRowMonthAmount(row, col), 0);
        }
        return totals;
    }, [visibleRowsOnly, monthColumns]);

    const grandTotal = useMemo(() => visibleRowsOnly.reduce((sum, row) => sum + getRowTotal(row), 0), [visibleRowsOnly]);

    const handleExport = () => {
        if (selectedRows.length === 0) {
            toast.error('Please select at least one record to export');
            return;
        }
        exportMonthlyCollectionToExcel(selectedRows, monthColumns, 'Monthly_Collection_Report');
    };

    const handlePrint = () => {
        if (selectedRows.length === 0) {
            toast.error('Please select at least one record to print');
            return;
        }
        printMonthlyCollectionTable({
            rows: selectedRows,
            monthColumns,
            logoUrl,
            userName,
            copyrightText,
            fromDate,
            toDate
        });
    };

    if (isLoading) {
        return (
            <div className='rounded-lg border bg-white p-16 text-center shadow-sm'>
                <div className='inline-block h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent' />
                <p className='mt-4 text-muted-foreground text-sm'>Generating report, please wait...</p>
            </div>
        );
    }

    if (rows.length === 0) return null;

    return (
        <CollapsibleSection
            title='Grid View'
            description='Fee Monthly Collection Extract Register'
            defaultOpen={true}
            rightElement={
                <div className='flex flex-wrap items-center gap-2'>
                    <Button type='button' size='sm' variant='outline' onClick={handleExport}>
                        <Download className='mr-1.5 h-4 w-4' />
                        Export to Excel
                    </Button>
                    <Button type='button' size='sm' onClick={handlePrint}>
                        <Printer className='mr-1.5 h-4 w-4' />
                        Print
                    </Button>
                </div>
            }>
            <div className='space-y-4'>
                <div className='flex flex-wrap items-center justify-between gap-4'>
                    <div className='flex flex-wrap items-center gap-3 text-sm'>
                        <div className='flex items-center gap-1.5'>
                            <span className='font-medium text-muted-foreground'>Total Grid Records:</span>
                            <Badge variant='secondary'>{rows.length}</Badge>
                        </div>
                        {search.trim() !== '' && (
                            <div className='flex items-center gap-1.5'>
                                <span className='font-medium text-muted-foreground'>Searched Records:</span>
                                <Badge variant='secondary'>{filteredAndSortedRows.length}</Badge>
                            </div>
                        )}
                        <div className='flex items-center gap-1.5'>
                            <span className='font-medium text-muted-foreground'>Selected:</span>
                            <Badge variant='outline'>{selectedRows.length}</Badge>
                        </div>
                    </div>

                    <div className='relative w-full max-w-xs'>
                        <Search className='-translate-y-1/2 absolute top-1/2 left-3 h-4 w-4 text-muted-foreground' />
                        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder='Search here...' className='pl-9' />
                    </div>
                </div>

                <div className='max-h-[460px] overflow-auto rounded-md border'>
                    <table className='w-full border-collapse text-sm'>
                        <thead className='sticky top-0 z-10 bg-primary text-white'>
                            <tr>
                                <th className='w-10 border border-primary-foreground/20 px-3 py-2.5 text-center'>
                                    <Checkbox
                                        checked={allVisibleSelected ? true : someVisibleSelected ? 'indeterminate' : false}
                                        onCheckedChange={toggleAllVisible}
                                        className='border-white data-[state=checked]:bg-white data-[state=checked]:text-primary'
                                    />
                                </th>
                                <th className='whitespace-nowrap border border-primary-foreground/20 px-3 py-2.5 text-center'>SLNO</th>
                                <th
                                    onClick={() => handleSort('AdmNo')}
                                    className='cursor-pointer select-none whitespace-nowrap border border-primary-foreground/20 px-3 py-2.5 text-left'>
                                    Adm.No {renderSortIcon('AdmNo')}
                                </th>
                                <th
                                    onClick={() => handleSort('StudentName')}
                                    className='cursor-pointer select-none whitespace-nowrap border border-primary-foreground/20 px-3 py-2.5 text-left'>
                                    Student Name {renderSortIcon('StudentName')}
                                </th>
                                <th
                                    onClick={() => handleSort('ReceiptDetails')}
                                    className='cursor-pointer select-none whitespace-nowrap border border-primary-foreground/20 px-3 py-2.5 text-left'>
                                    ReceiptNo/Date {renderSortIcon('ReceiptDetails')}
                                </th>
                                {monthColumns.map((col) => (
                                    <th
                                        key={col}
                                        onClick={() => handleSort(col)}
                                        className='cursor-pointer select-none whitespace-nowrap border border-primary-foreground/20 px-3 py-2.5 text-right'>
                                        {col} {renderSortIcon(col)}
                                    </th>
                                ))}
                                <th
                                    onClick={() => handleSort('Total')}
                                    className='cursor-pointer select-none whitespace-nowrap border border-primary-foreground/20 px-3 py-2.5 text-right'>
                                    Total {renderSortIcon('Total')}
                                </th>
                            </tr>
                        </thead>

                        <tbody>
                            {filteredAndSortedRows.length === 0 ? (
                                <tr>
                                    <td colSpan={6 + monthColumns.length} className='px-4 py-8 text-center text-muted-foreground'>
                                        No matching records found.
                                    </td>
                                </tr>
                            ) : (
                                <>
                                    {filteredAndSortedRows.map(({ row, originalIndex }, displayIdx) => (
                                        <tr
                                            key={originalIndex}
                                            className='border-b transition-colors odd:bg-white even:bg-muted/20 hover:bg-muted/40'>
                                            <td className='border px-3 py-2 text-center'>
                                                <Checkbox
                                                    checked={selectedRowIndices.includes(originalIndex)}
                                                    onCheckedChange={() => toggleRow(originalIndex)}
                                                />
                                            </td>
                                            <td className='border px-3 py-2 text-center font-medium'>{displayIdx + 1}</td>
                                            <td className='whitespace-nowrap border px-3 py-2'>{getRowAdmNo(row)}</td>
                                            <td className='whitespace-nowrap border px-3 py-2 font-medium'>{getRowStudentName(row)}</td>
                                            <td className='whitespace-nowrap border px-3 py-2'>{getRowReceiptDetails(row)}</td>
                                            {monthColumns.map((col) => (
                                                <td key={col} className='whitespace-nowrap border px-3 py-2 text-right tabular-nums'>
                                                    {formatCurrencyValue(getRowMonthAmount(row, col))}
                                                </td>
                                            ))}
                                            <td className='whitespace-nowrap border px-3 py-2 text-right font-semibold tabular-nums'>
                                                {formatCurrencyValue(getRowTotal(row))}
                                            </td>
                                        </tr>
                                    ))}

                                    <tr className='sticky bottom-0 bg-muted font-bold'>
                                        <td colSpan={5} className='border px-3 py-2.5 text-right'>
                                            Total
                                        </td>
                                        {monthColumns.map((col) => (
                                            <td key={col} className='whitespace-nowrap border px-3 py-2.5 text-right tabular-nums'>
                                                Sum: {formatCurrencyValue(monthTotals[col] ?? 0)}
                                            </td>
                                        ))}
                                        <td className='whitespace-nowrap border px-3 py-2.5 text-right tabular-nums'>
                                            Sum: {formatCurrencyValue(grandTotal)}
                                        </td>
                                    </tr>
                                </>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </CollapsibleSection>
    );
}
