'use client';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { FormError } from '@/components/ui/extension/field';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { IAttenSubjectMaxPeriodSubject } from '@/types/college/transactions';
import { ArrowUpDown, Loader2, Save, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';

interface SubjectMaxPeriodTableProps {
    subjects: IAttenSubjectMaxPeriodSubject[];
    submitted: boolean;
    isSaving: boolean;
    onToggleAll: (checked: boolean) => void;
    onToggleRow: (ismSId: number, checked: boolean) => void;
    onMaxPeriodChange: (ismSId: number, value: string) => void;
    onSave: () => void;
    onCancel: () => void;
}

type SubjectSortKey = 'ismS_SubjectName' | 'ACASMP_MaxPeriod';

export function SubjectMaxPeriodTable({
    subjects,
    submitted,
    isSaving,
    onToggleAll,
    onToggleRow,
    onMaxPeriodChange,
    onSave,
    onCancel
}: SubjectMaxPeriodTableProps) {
    const [searchValue, setSearchValue] = useState('');
    const [sortKey, setSortKey] = useState<SubjectSortKey | ''>('');
    const [reverse, setReverse] = useState(false);

    const filteredSubjects = useMemo(() => {
        const q = searchValue.trim().toLowerCase();
        if (!q) return subjects;
        return subjects.filter(
            (subj) =>
                subj.ismS_SubjectName.toLowerCase().includes(q) ||
                String(subj.ACASMP_MaxPeriod ?? '')
                    .toLowerCase()
                    .includes(q)
        );
    }, [subjects, searchValue]);

    const sortedSubjects = useMemo(() => {
        if (!sortKey) return filteredSubjects;
        return [...filteredSubjects].sort((a, b) => {
            const valA = String(a[sortKey] ?? '');
            const valB = String(b[sortKey] ?? '');
            const cmp = valA.localeCompare(valB, undefined, { numeric: true, sensitivity: 'base' });
            return reverse ? -cmp : cmp;
        });
    }, [filteredSubjects, sortKey, reverse]);

    if (subjects.length === 0) return null;

    const allChecked = subjects.length > 0 && subjects.every((subj) => subj.selected);
    const someChecked = !allChecked && subjects.some((subj) => subj.selected);

    const handleSort = (key: SubjectSortKey) => {
        if (sortKey === key) {
            setReverse((prev) => !prev);
        } else {
            setSortKey(key);
            setReverse(false);
        }
    };

    const renderSortHeader = (label: string, key: SubjectSortKey, centered = false) => (
        <button
            type='button'
            onClick={() => handleSort(key)}
            className={cn('inline-flex items-center gap-1 hover:text-primary', centered && 'justify-center')}>
            <span>{label}</span>
            <ArrowUpDown className='h-3.5 w-3.5' />
        </button>
    );

    return (
        <div className='space-y-4 rounded-lg border bg-muted/20 p-4'>
            <div className='flex justify-end'>
                <div className='relative w-full sm:w-64'>
                    <Search className='-translate-y-1/2 pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 text-muted-foreground' />
                    <Input
                        type='text'
                        value={searchValue}
                        onChange={(e) => setSearchValue(e.target.value)}
                        placeholder='search here...'
                        className='h-9 bg-background pl-8'
                    />
                </div>
            </div>

            <div className='overflow-x-auto rounded-md border bg-background'>
                <table className='w-full border-collapse text-sm'>
                    <thead className='bg-muted/60 font-semibold'>
                        <tr>
                            <th className='w-20 border-b px-3 py-2.5 text-center'>SL.NO.</th>
                            <th className='w-16 border-b px-3 py-2.5 text-center'>
                                <div className='flex items-center justify-center'>
                                    <Checkbox
                                        aria-label='Select all subjects'
                                        checked={allChecked ? true : someChecked ? 'indeterminate' : false}
                                        onCheckedChange={(checked) => onToggleAll(checked === true)}
                                    />
                                </div>
                            </th>
                            <th className='border-b px-3 py-2.5 text-left'>
                                {renderSortHeader('Subject Name', 'ismS_SubjectName')}
                            </th>
                            <th className='w-64 border-b px-3 py-2.5 text-center'>
                                {renderSortHeader('Attendance Max.Period', 'ACASMP_MaxPeriod', true)}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {sortedSubjects.length === 0 ? (
                            <tr>
                                <td colSpan={4} className='px-4 py-6 text-center text-muted-foreground'>
                                    No matching subjects found.
                                </td>
                            </tr>
                        ) : (
                            sortedSubjects.map((user, index) => {
                                const hasError = submitted && user.selected && !String(user.ACASMP_MaxPeriod ?? '').trim();
                                return (
                                    <tr key={user.ismS_Id} className='border-b transition-colors last:border-b-0 hover:bg-muted/30'>
                                        <td className='px-3 py-2 text-center'>{index + 1}</td>
                                        <td className='px-3 py-2 text-center'>
                                            <div className='flex items-center justify-center'>
                                                <Checkbox
                                                    aria-label={`Select ${user.ismS_SubjectName}`}
                                                    checked={user.selected}
                                                    onCheckedChange={(checked) => onToggleRow(user.ismS_Id, checked === true)}
                                                />
                                            </div>
                                        </td>
                                        <td className='px-3 py-2 text-left'>{user.ismS_SubjectName}</td>
                                        <td className='px-3 py-2 text-center'>
                                            <div className='mx-auto max-w-[200px] space-y-1'>
                                                <Input
                                                    type='text'
                                                    inputMode='numeric'
                                                    maxLength={4}
                                                    value={user.ACASMP_MaxPeriod}
                                                    onChange={(e) => {
                                                        const digitsOnly = e.target.value.replace(/[^0-9]/g, '').slice(0, 4);
                                                        onMaxPeriodChange(user.ismS_Id, digitsOnly);
                                                    }}
                                                    placeholder='Enter Max.Period'
                                                    className={cn('h-8 text-center', hasError && 'border-red-500')}
                                                />
                                                {hasError && <FormError>Enter Max.Period</FormError>}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            <div className='flex justify-center gap-3 border-t pt-4'>
                <Button type='button' onClick={onSave} disabled={isSaving} className='min-w-[110px]'>
                    {isSaving ? <Loader2 className='mr-2 h-4 w-4 animate-spin' /> : <Save className='mr-2 h-4 w-4' />}
                    Save
                </Button>
                <Button type='button' variant='destructive' onClick={onCancel} disabled={isSaving} className='min-w-[110px]'>
                    <X className='mr-2 h-4 w-4' />
                    Cancel
                </Button>
            </div>
        </div>
    );
}
