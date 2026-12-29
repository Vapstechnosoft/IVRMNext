'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { IClgScholarshipHeadItem } from '@/types/fees/college/masters/clgstudentwiseschoolershipadd';
import { CheckSquare, DollarSign, RotateCcw, Save, Square } from 'lucide-react';
import type React from 'react';

interface ConcessionHeadsTableProps {
    heads: IClgScholarshipHeadItem[];
    onHeadsChange: (heads: IClgScholarshipHeadItem[]) => void;
    onSave: () => void;
    onCancel: () => void;
    isSaving: boolean;
}

export const ConcessionHeadsTable: React.FC<ConcessionHeadsTableProps> = ({ heads, onHeadsChange, onSave, onCancel, isSaving }) => {
    const isAllSelected = heads.length > 0 && heads.every((h) => !!h.isSelected);

    const handleToggleAll = () => {
        const nextState = !isAllSelected;
        const updated = heads.map((h) => ({
            ...h,
            isSelected: nextState
        }));
        onHeadsChange(updated);
    };

    const handleToggleRow = (index: number) => {
        const updated = [...heads];
        updated[index] = {
            ...updated[index],
            isSelected: !updated[index].isSelected
        };
        onHeadsChange(updated);
    };

    const handleAmountChange = (index: number, val: string) => {
        // Only allow numbers
        const cleaned = val.replace(/[^0-9]/g, '');
        const updated = [...heads];
        updated[index] = {
            ...updated[index],
            fcmaS_Amount: cleaned
        };
        onHeadsChange(updated);
    };

    const selectedCount = heads.filter((h) => !!h.isSelected).length;
    const totalAmount = heads.filter((h) => !!h.isSelected).reduce((sum, h) => sum + (Number(h.fcmaS_Amount) || 0), 0);

    return (
        <Card className='fade-in-50 animate-in border shadow-md duration-300'>
            <CardHeader className='border-b bg-gray-50/50 px-5 py-3.5'>
                <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
                    <div>
                        <CardTitle className='font-bold text-base text-gray-800 tracking-tight'>
                            Loan From Institution & Scholarship Amount Entry
                        </CardTitle>
                        <p className='mt-0.5 text-muted-foreground text-xs'>
                            Select the applicable fee heads and enter scholarship concession amounts for the chosen student.
                        </p>
                    </div>
                    {selectedCount > 0 && (
                        <div className='flex items-center gap-2 text-xs'>
                            <span className='rounded-md bg-primary/10 px-2.5 py-1 font-semibold text-primary'>
                                Selected Heads: {selectedCount}
                            </span>
                            <span className='rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700'>
                                Total: ₹{totalAmount.toLocaleString('en-IN')}
                            </span>
                        </div>
                    )}
                </div>
            </CardHeader>

            <CardContent className='space-y-4 p-4'>
                <div className='overflow-x-auto rounded-md border border-gray-200'>
                    <Table>
                        <TableHeader className='bg-gray-100/75'>
                            <TableRow className='text-xs'>
                                <TableHead className='w-14 text-center font-bold'>SL No</TableHead>
                                <TableHead className='w-14 text-center'>
                                    <button
                                        type='button'
                                        onClick={handleToggleAll}
                                        title={isAllSelected ? 'Deselect All' : 'Select All'}
                                        className='inline-flex items-center justify-center text-primary transition-opacity hover:opacity-80'>
                                        {isAllSelected ? (
                                            <CheckSquare className='h-4 w-4' />
                                        ) : (
                                            <Square className='h-4 w-4 text-muted-foreground' />
                                        )}
                                    </button>
                                </TableHead>
                                <TableHead className='font-bold text-gray-700'>Group Name</TableHead>
                                <TableHead className='font-bold text-gray-700'>Fee Head</TableHead>
                                <TableHead className='font-bold text-gray-700'>Fee Installment</TableHead>
                                <TableHead className='w-48 font-bold text-gray-700'>Amount (₹)</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {heads.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className='h-24 text-center text-muted-foreground text-xs'>
                                        No mapped fee heads found for this student.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                heads.map((row, idx) => (
                                    <TableRow
                                        key={`${row.fmG_Id}-${row.fmH_Id}-${row.fcmaS_Id}-${idx}`}
                                        className={`text-xs transition-colors ${row.isSelected ? 'bg-primary/5' : ''}`}>
                                        <TableCell className='text-center font-medium text-gray-600'>{idx + 1}</TableCell>
                                        <TableCell className='text-center'>
                                            <input
                                                type='checkbox'
                                                checked={!!row.isSelected}
                                                onChange={() => handleToggleRow(idx)}
                                                className='h-4 w-4 cursor-pointer rounded-sm border-gray-300 text-primary accent-primary'
                                            />
                                        </TableCell>
                                        <TableCell className='font-medium text-gray-800'>{row.fmG_GroupName || 'N/A'}</TableCell>
                                        <TableCell className='text-gray-700'>{row.fmH_FeeName || 'N/A'}</TableCell>
                                        <TableCell className='text-gray-600'>{row.fmI_Name || row.fti_Name || 'Default'}</TableCell>
                                        <TableCell>
                                            <div className='relative flex items-center'>
                                                <DollarSign className='absolute left-2.5 h-3.5 w-3.5 text-muted-foreground' />
                                                <Input
                                                    type='text'
                                                    placeholder='Enter Amount'
                                                    value={row.fcmaS_Amount ?? ''}
                                                    onChange={(e) => handleAmountChange(idx, e.target.value)}
                                                    className='h-8 pl-7 font-semibold text-xs focus-visible:ring-1'
                                                />
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>

                {/* Bottom Actions */}
                <div className='flex items-center justify-center gap-3 pt-2'>
                    <Button type='button' onClick={onSave} disabled={isSaving || heads.length === 0} className='min-w-28 shadow-sm'>
                        <Save className='mr-1.5 h-4 w-4' />
                        {isSaving ? 'Saving...' : 'Save'}
                    </Button>
                    <Button type='button' variant='outline' onClick={onCancel} disabled={isSaving} className='min-w-28'>
                        <RotateCcw className='mr-1.5 h-4 w-4' />
                        Cancel
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
};
