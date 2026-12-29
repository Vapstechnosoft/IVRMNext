'use client';

import { Button } from '@/components/ui/button';
import { DataTableColumnHeader } from '@/components/ui/data-table-column-header';
import type { IClgScholarshipRecord } from '@/types/fees/college/masters/clgstudentwiseschoolershipadd';
import type { ColumnDef } from '@tanstack/react-table';
import { Trash2 } from 'lucide-react';

interface GetColumnsOptions {
    onDelete: (record: IClgScholarshipRecord) => void;
}

export const getClgScholarshipColumns = ({ onDelete }: GetColumnsOptions): ColumnDef<IClgScholarshipRecord>[] => [
    {
        accessorKey: 'sno',
        header: ({ column }) => <DataTableColumnHeader column={column} title='SLNO' className='pl-3' />,
        cell: ({ row, table }) => {
            const pageIndex = table.getState().pagination.pageIndex;
            const pageSize = table.getState().pagination.pageSize;
            return <div className='pl-3 font-medium text-muted-foreground'>{pageIndex * pageSize + row.index + 1}</div>;
        },
        enableSorting: false,
        enableHiding: false
    },
    {
        accessorKey: 'amcsT_FirstName',
        id: 'studentName',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Student Name' />,
        cell: ({ row }) => {
            const r = row.original;
            const fullName = [
                r.amcsT_FirstName || r.AMCST_FirstName,
                r.amcsT_MiddleName || r.AMCST_MiddleName,
                r.amcsT_LastName || r.AMCST_LastName
            ]
                .filter(Boolean)
                .join(' ');
            return <div className='font-semibold text-gray-900'>{fullName || 'N/A'}</div>;
        },
        enableSorting: true,
        enableHiding: true
    },
    {
        accessorKey: 'amcO_CourseName',
        id: 'courseName',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Course' />,
        cell: ({ row }) => <div>{row.original.amcO_CourseName || row.original.AMCO_CourseName || 'N/A'}</div>,
        enableSorting: true,
        enableHiding: true
    },
    {
        accessorKey: 'amB_BranchName',
        id: 'branchName',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Branch' />,
        cell: ({ row }) => <div>{row.original.amB_BranchName || row.original.AMB_BranchName || 'N/A'}</div>,
        enableSorting: true,
        enableHiding: true
    },
    {
        accessorKey: 'amsE_SEMName',
        id: 'semesterName',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Semester' />,
        cell: ({ row }) => <div>{row.original.amsE_SEMName || row.original.AMSE_SEMName || 'N/A'}</div>,
        enableSorting: true,
        enableHiding: true
    },
    {
        accessorKey: 'fmH_FeeName',
        id: 'feeHead',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Head Name' />,
        cell: ({ row }) => <div className='font-medium text-gray-800'>{row.original.fmH_FeeName || row.original.FMH_FeeName || 'N/A'}</div>,
        enableSorting: true,
        enableHiding: true
    },
    {
        accessorKey: 'fcsA_Amount',
        id: 'amount',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Amount' className='text-right' />,
        cell: ({ row }) => {
            const amount = Number(row.original.fcsA_Amount ?? row.original.FCSA_Amount ?? 0);
            return <div className='text-right font-semibold text-emerald-700'>₹{amount.toLocaleString('en-IN')}</div>;
        },
        enableSorting: true,
        enableHiding: true
    },
    {
        id: 'actions',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Action' className='text-center' />,
        cell: ({ row }) => (
            <div className='flex items-center justify-center'>
                <Button
                    type='button'
                    variant='ghost'
                    size='sm'
                    onClick={() => onDelete(row.original)}
                    className='h-8 w-8 p-0 text-destructive hover:bg-destructive/10'
                    title='Delete Record'>
                    <Trash2 className='h-4 w-4' />
                </Button>
            </div>
        ),
        enableSorting: false,
        enableHiding: false
    }
];
