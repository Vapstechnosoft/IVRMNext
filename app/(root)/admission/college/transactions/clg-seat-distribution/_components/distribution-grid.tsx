'use client';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { IClgSeatCategoryItem } from '@/types/college/transactions';
import { ArrowUpDown, Save, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';

interface DistributionGridProps {
    getSeatCategory: IClgSeatCategoryItem[];
    submitted: boolean;
    isSaving: boolean;
    onOptionToggled: (index: number, checked: boolean) => void;
    onSeatChange: (index: number, field: 'acscD_SeatPer' | 'acscD_Remarks', value: string) => void;
    onCheckSeats: (user: IClgSeatCategoryItem) => void;
    onSave: () => void;
    onClear: () => void;
}

export function DistributionGrid({
    getSeatCategory,
    submitted,
    isSaving,
    onOptionToggled,
    onSeatChange,
    onCheckSeats,
    onSave,
    onClear
}: DistributionGridProps) {
    const [search, setSearch] = useState('');
    const [sortKey, setSortKey] = useState<string>('');
    const [reverse, setReverse] = useState<boolean>(false);

    const handleSort = (key: string) => {
        setReverse((prev) => (sortKey === key ? !prev : prev));
        setSortKey(key);
    };

    const displayedRows = useMemo(() => {
        let rows = getSeatCategory.map((item, originalIndex) => ({ ...item, _originalIndex: originalIndex }));

        if (search.trim()) {
            const term = search.toLowerCase();
            rows = rows.filter(
                (item) =>
                    (item.acQ_QuotaName || '').toLowerCase().includes(term) ||
                    (item.acqC_CategoryName || '').toLowerCase().includes(term) ||
                    String(item.acscD_SeatPer ?? '')
                        .toLowerCase()
                        .includes(term) ||
                    String(item.acscD_SeatNos ?? '')
                        .toLowerCase()
                        .includes(term) ||
                    (item.acscD_Remarks || '').toLowerCase().includes(term)
            );
        }

        if (sortKey) {
            rows.sort((a: any, b: any) => {
                const valA = a[sortKey] ?? '';
                const valB = b[sortKey] ?? '';
                if (typeof valA === 'number' && typeof valB === 'number') {
                    return reverse ? valB - valA : valA - valB;
                }
                const strA = String(valA).toLowerCase();
                const strB = String(valB).toLowerCase();
                if (strA < strB) return reverse ? 1 : -1;
                if (strA > strB) return reverse ? -1 : 1;
                return 0;
            });
        }

        return rows;
    }, [getSeatCategory, search, sortKey, reverse]);

    if (getSeatCategory.length === 0) {
        return null;
    }

    return (
        <div className='space-y-4'>
            <hr className='border-border' />

            <div className='space-y-4 rounded-lg border bg-muted/20 p-4'>
                {/* Search bar */}
                <div className='flex justify-end'>
                    <div className='relative w-full sm:w-72'>
                        <Input
                            type='text'
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder='search here...'
                            className='bg-background pr-9'
                        />
                        <Search className='-translate-y-1/2 absolute top-1/2 right-3 h-4 w-4 text-muted-foreground' />
                    </div>
                </div>

                {/* Table */}
                <div className='overflow-x-auto rounded-md border bg-background'>
                    <Table>
                        <TableHeader>
                            <TableRow className='bg-muted/50'>
                                <TableHead className='w-16 text-center'>SL.No.</TableHead>
                                <TableHead className='w-12 text-center' />
                                <TableHead>
                                    <button
                                        type='button'
                                        onClick={() => handleSort('acQ_QuotaName')}
                                        className='inline-flex items-center gap-1 font-semibold hover:text-primary'>
                                        Quota
                                        <ArrowUpDown className='h-3.5 w-3.5' />
                                    </button>
                                </TableHead>
                                <TableHead>
                                    <button
                                        type='button'
                                        onClick={() => handleSort('acqC_CategoryName')}
                                        className='inline-flex items-center gap-1 font-semibold hover:text-primary'>
                                        Quota Category
                                        <ArrowUpDown className='h-3.5 w-3.5' />
                                    </button>
                                </TableHead>
                                <TableHead className='w-[200px] text-center'>
                                    <button
                                        type='button'
                                        onClick={() => handleSort('acscD_SeatPer')}
                                        className='inline-flex items-center gap-1 font-semibold hover:text-primary'>
                                        Percent
                                        <ArrowUpDown className='h-3.5 w-3.5' />
                                    </button>
                                </TableHead>
                                <TableHead className='w-[200px] text-center'>
                                    <button
                                        type='button'
                                        onClick={() => handleSort('acscD_SeatNos')}
                                        className='inline-flex items-center gap-1 font-semibold hover:text-primary'>
                                        Number
                                        <ArrowUpDown className='h-3.5 w-3.5' />
                                    </button>
                                </TableHead>
                                <TableHead>
                                    <button
                                        type='button'
                                        onClick={() => handleSort('acscD_Remarks')}
                                        className='inline-flex items-center gap-1 font-semibold hover:text-primary'>
                                        Remarks
                                        <ArrowUpDown className='h-3.5 w-3.5' />
                                    </button>
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {displayedRows.map((user, idx) => {
                                const origIdx = user._originalIndex;
                                const isChecked = Boolean(user.xyz);
                                const seatPerVal = user.acscD_SeatPer ?? '';
                                const seatNosVal = user.acscD_SeatNos ?? '';
                                const remarksVal = user.acscD_Remarks ?? '';

                                const percentError =
                                    submitted && isChecked && (seatPerVal === '' || seatPerVal === null || seatPerVal === undefined);
                                const numberError =
                                    submitted && isChecked && (seatNosVal === '' || seatNosVal === null || seatNosVal === undefined);
                                const remarksError = submitted && isChecked && !remarksVal.trim();

                                return (
                                    <TableRow key={user.acscD_Id ?? `${user.acQ_Id}-${user.acqC_Id}-${origIdx}`}>
                                        <TableCell className='text-center'>{idx + 1}</TableCell>
                                        <TableCell className='text-center'>
                                            <Checkbox
                                                checked={isChecked}
                                                onCheckedChange={(checked) => onOptionToggled(origIdx, checked === true)}
                                                aria-label={`Select ${user.acQ_QuotaName}`}
                                            />
                                        </TableCell>
                                        <TableCell className='text-left'>{user.acQ_QuotaName}</TableCell>
                                        <TableCell className='text-left'>{user.acqC_CategoryName}</TableCell>
                                        <TableCell className='w-[200px] text-center'>
                                            <Input
                                                type='text'
                                                name={`Percent_${user.acscD_Id ?? origIdx}`}
                                                disabled={!isChecked}
                                                value={String(seatPerVal)}
                                                maxLength={5}
                                                placeholder='Enter Seat Percentage'
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    if (val === '' || /^[0-9]*\.?[0-9]{0,6}$/.test(val)) {
                                                        onSeatChange(origIdx, 'acscD_SeatPer', val);
                                                    }
                                                }}
                                                onBlur={() => onCheckSeats(user)}
                                            />
                                            {percentError && (
                                                <div className='mt-1 text-left text-destructive text-xs'>Please Enter Seat Percentage</div>
                                            )}
                                        </TableCell>
                                        <TableCell className='w-[200px] text-center'>
                                            <Input
                                                type='text'
                                                name={`Number_${user.acscD_Id ?? origIdx}`}
                                                disabled={true}
                                                value={String(seatNosVal)}
                                                maxLength={5}
                                                placeholder='Enter number of Seats'
                                            />
                                            {numberError && (
                                                <div className='mt-1 text-left text-destructive text-xs'>Please Enter Number of Seats</div>
                                            )}
                                        </TableCell>
                                        <TableCell className='text-center'>
                                            <Input
                                                type='text'
                                                name={`Remarks_${user.acscD_Id ?? origIdx}`}
                                                disabled={!isChecked}
                                                value={remarksVal}
                                                maxLength={100}
                                                placeholder='Enter Remarks'
                                                onChange={(e) => onSeatChange(origIdx, 'acscD_Remarks', e.target.value)}
                                            />
                                            {remarksError && (
                                                <div className='mt-1 text-left text-destructive text-xs'>Please Enter Remarks</div>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </div>
            </div>

            <hr className='border-border' />

            <div className='flex items-center justify-center gap-3'>
                <Button type='button' className='w-auto' onClick={onSave} disabled={isSaving}>
                    <Save className='mr-2 h-4 w-4' />
                    {isSaving ? 'Saving...' : 'Save'}
                </Button>
                <Button type='button' variant='destructive' className='w-auto' onClick={onClear} disabled={isSaving}>
                    <X className='mr-2 h-4 w-4' />
                    Cancel
                </Button>
            </div>
        </div>
    );
}
