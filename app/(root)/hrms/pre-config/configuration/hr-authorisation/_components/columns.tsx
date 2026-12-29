'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTableColumnHeader } from '@/components/ui/data-table-column-header';
import type { ColumnDef } from '@tanstack/react-table';
import { Edit, Trash2 } from 'lucide-react';

export interface HRAuthorisation {
    hrpA_Id: number;
    hrmgT_Id: number;
    hrmD_Id: number;
    hrmdeS_Id: number;
    hrmG_Id: number;
    hrlP_EmailTo: string | null;
    hrlP_EmailCC: string | null;
    hrpA_TypeFlag: string;
    hrmgT_NAME: string;
    hrmD_NAME: string;
    hrmdeS_NAME: string;
    hrpaoN_Id: number;
    ivrmuL_Id: number;
    hrpaoN_SanctionLevelNo: number;
    hrpaoN_FinalFlg: boolean;
    ivrmstauL_UserName: string;
}

export function getHRAuthorisationColumns(
    onEdit: (row: HRAuthorisation) => void,
    onDelete: (hrpA_Id: number, hrpaoN_Id: number) => void
): ColumnDef<HRAuthorisation>[] {
    return [
        {
            id: 'slNo',
            header: () => <div className='text-center font-medium'>SL.NO.</div>,
            cell: ({ row, table }) => {
                const pageIndex = table.getState().pagination.pageIndex;
                const pageSize = table.getState().pagination.pageSize;
                return <div className='text-center'>{pageIndex * pageSize + row.index + 1}</div>;
            },
            enableSorting: false,
            size: 60
        },
        {
            accessorKey: 'hrpA_TypeFlag',
            header: ({ column }) => <DataTableColumnHeader column={column} title='Type' />,
            enableSorting: false,
        },
        {
            accessorKey: 'hrmgT_NAME',
            header: ({ column }) => <DataTableColumnHeader column={column} title='Group' />,
            enableSorting: false,
        },
        {
            accessorKey: 'hrmD_NAME',
            header: ({ column }) => <DataTableColumnHeader column={column} title='Department' />,
            enableSorting: false
        },

        {
            accessorKey: 'hrmdeS_NAME',
            header: ({ column }) => <DataTableColumnHeader column={column} title='Designation' />,
            enableSorting: false
        },
        {
            accessorKey: 'hrmG_Id',
            header: ({ column }) => <DataTableColumnHeader column={column} title='Grade' />,
            enableSorting: false
        },
        {
            accessorKey: 'hrpaoN_SanctionLevelNo',
            header: ({ column }) => <DataTableColumnHeader column={column} title='Order' />,
            enableSorting: false
        },
        {
            accessorKey: 'ivrmstauL_UserName',
            header: ({ column }) => <DataTableColumnHeader column={column} title='UserName' />,
            enableSorting: false
        },
        {
            accessorKey: 'hrpaoN_FinalFlg',
            header: ({ column }) => <DataTableColumnHeader column={column} title='Final Flag' />,
            cell: ({ row }) => (
                <Badge variant={row.original.hrpaoN_FinalFlg ? 'success' : 'secondary'}>{row.original.hrpaoN_FinalFlg ? '✓' : '✗'}</Badge>
            ),
            enableSorting: false
        },
        {
            accessorKey: 'hrlP_EmailTo',
            header: ({ column }) => <DataTableColumnHeader column={column} title='Email' />,
            cell: ({ row }) => <div>{row.original.hrlP_EmailTo || ''}</div>,
            enableSorting: false
        },
        {
            id: 'actions',
            header: 'Action',
            cell: ({ row }) => (
                <div className='flex items-center gap-1'>
                    <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        className='h-8 w-8 p-0'
                        aria-label='Edit authorization'
                        onClick={() => onEdit(row.original)}>
                        <Edit className='h-4 w-4' />
                    </Button>
                    <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        className='h-8 w-8 p-0'
                        aria-label='Delete authorization'
                        onClick={() => onDelete(row.original.hrpA_Id, row.original.hrpaoN_Id)}>
                        <Trash2 className='h-4 w-4' />
                    </Button>
                </div>
            ),
            enableSorting: false
        }
    ];
}
