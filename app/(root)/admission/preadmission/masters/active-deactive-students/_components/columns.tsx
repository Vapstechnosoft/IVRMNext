'use client';

import { Checkbox } from '@/components/ui/checkbox';
import { DataTableColumnHeader } from '@/components/ui/data-table-column-header';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Student } from '@/types/admission/preadmission/masters';
import type { ColumnDef } from '@tanstack/react-table';
import { useEffect, useState } from 'react';

const ReasonSelect = ({
    row,
    updateStudentData,
    studentDataRef,
    selectedStudentIds
}: {
    row: any;
    updateStudentData: (id: number, field: 'reason' | 'remark', value: string) => void;
    studentDataRef: any;
    selectedStudentIds: Set<number>;
}) => {
    const studentId = Number(row.original.student_id);
    const isSelected = selectedStudentIds.has(studentId);
    const initialValue = studentDataRef.current?.get(studentId)?.reason || '';
    const [value, setValue] = useState(initialValue);

    useEffect(() => {
        setValue(initialValue);
    }, [initialValue, studentId]);

    return (
        <Select
            disabled={!isSelected}
            value={value}
            onValueChange={(val) => {
                setValue(val);
                updateStudentData(studentId, 'reason', val);
            }}>
            <SelectTrigger className='w-[140px]'>
                <SelectValue placeholder='Select Reason' />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value='Fee Due'>Fee Due</SelectItem>
                <SelectItem value='Long Absent'>Long Absent</SelectItem>
                <SelectItem value='Medical'>Medical</SelectItem>
            </SelectContent>
        </Select>
    );
};

const RemarkInput = ({
    row,
    updateStudentData,
    studentDataRef,
    selectedStudentIds
}: {
    row: any;
    updateStudentData: (id: number, field: 'reason' | 'remark', value: string) => void;
    studentDataRef: any;
    selectedStudentIds: Set<number>;
}) => {
    const studentId = Number(row.original.student_id);
    const isSelected = selectedStudentIds.has(studentId);
    const initialValue = studentDataRef.current?.get(studentId)?.remark || '';

    const [value, setValue] = useState(initialValue);

    useEffect(() => {
        setValue(initialValue);
    }, [initialValue, studentId]);

    return (
        <input
            type='text'
            className='flex h-9 w-[180px] rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:font-medium file:text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50'
            disabled={!isSelected}
            value={value}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            onChange={(e) => {
                const nextValue = e.target.value;
                setValue(nextValue);
                updateStudentData(studentId, 'remark', nextValue);
            }}
            placeholder='Enter Remarks'
        />
    );
};

export const getActiveDeactiveColumns = (
    studentDataRef: any,
    updateStudentData: (id: number, field: 'reason' | 'remark', value: string) => void,
    selectedStudentIds: Set<number>,
    onStudentSelectionChange: (id: number, selected: boolean) => void,
    onSelectAllStudents: (selected: boolean) => void,
    isSelectingAll: boolean
): ColumnDef<Student>[] => [
        {
            id: 'select',
            header: ({ table }) => {
                const rows = table.getRowModel().rows;
                const selectedCount = rows.filter((row) => selectedStudentIds.has(Number(row.original.student_id))).length;

                return (
                    <Checkbox
                        checked={rows.length > 0 && selectedCount === rows.length ? true : selectedCount > 0 ? 'indeterminate' : false}
                        onCheckedChange={(value) => onSelectAllStudents(!!value)}
                        disabled={isSelectingAll || rows.length === 0}
                        aria-label='Select all students'
                    />
                );
            },
            cell: ({ row }) => (
                <Checkbox
                    checked={selectedStudentIds.has(Number(row.original.student_id))}
                    onCheckedChange={(value) => onStudentSelectionChange(Number(row.original.student_id), !!value)}
                    disabled={isSelectingAll}
                    aria-label={`Select ${row.original.student_name}`}
                />
            ),
            enableSorting: false,
            enableHiding: false,
            size: 24
        },
        {
            accessorKey: 'student_id',
            header: ({ column }) => <DataTableColumnHeader column={column} title='Sl.No' className='font-bold text-black' />,
            cell: ({ row, table }) => {
                const pageIndex = table.getState().pagination.pageIndex;
                const pageSize = table.getState().pagination.pageSize;
                const continuousIndex = pageIndex * pageSize + row.index + 1;
                return <div>{continuousIndex}</div>;
            },
            enableSorting: true,
            enableHiding: false
        },
        {
            accessorKey: 'registration_no',
            header: ({ column }) => <DataTableColumnHeader column={column} title='Reg. No.' className='font-bold text-black' />,
            cell: ({ row }) => <div>{row.getValue('registration_no')}</div>,
            enableSorting: true,
            enableHiding: true
        },
        {
            accessorKey: 'admission_no',
            header: ({ column }) => <DataTableColumnHeader column={column} title='Adm. No.' className='font-bold text-black' />,
            cell: ({ row }) => <div>{row.getValue('admission_no')}</div>,
            enableSorting: true,
            enableHiding: true
        },
        {
            accessorKey: 'student_name',
            header: ({ column }) => <DataTableColumnHeader column={column} title='Student Name' className='font-bold text-black' />,
            cell: ({ row }) => <div>{row.getValue('student_name') ?? 'N.A'}</div>,
            enableSorting: true,
            enableHiding: true
        },
        {
            id: 'reason',
            header: ({ column }) => <DataTableColumnHeader column={column} title='Reason' className='font-bold text-black' />,
            cell: ({ row }) => (
                <ReasonSelect
                    row={row}
                    updateStudentData={updateStudentData}
                    studentDataRef={studentDataRef}
                    selectedStudentIds={selectedStudentIds}
                />
            )
        },
        {
            id: 'remarks',
            header: ({ column }) => <DataTableColumnHeader column={column} title='Remarks' className='font-bold text-black' />,
            cell: ({ row }) => (
                <RemarkInput
                    row={row}
                    updateStudentData={updateStudentData}
                    studentDataRef={studentDataRef}
                    selectedStudentIds={selectedStudentIds}
                />
            )
        }
    ];
