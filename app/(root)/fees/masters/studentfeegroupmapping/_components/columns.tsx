// _components/columns.tsx
'use client';

import { DataTableColumnHeader } from '@/components/ui/data-table-column-header';
import { ActionButtons } from '@/components/ui/form/action-buttons';
import { useFormContext } from '@/components/ui/form/form-provider';
import { getTableRowSerialNumber } from '@/components/ui/ms-data-table/MS_data-table';
import type { IMasterStudentFeeGroupMappingList } from '@/types/fees/masters/masters';
import type { ColumnDef } from '@tanstack/react-table';
import { useCallback } from 'react';

/** Combine first, middle, and last name without duplicating middle or last if already included in first. */
export function formatStudentFullName(firstRaw?: string | null, middleRaw?: string | null, lastRaw?: string | null): string {
    const normalize = (val?: string | null) => (val ?? '').trim().replace(/\s+/g, ' ');
    const first = normalize(firstRaw);
    const middle = normalize(middleRaw);
    const last = normalize(lastRaw);

    if (!first) {
        return [middle, last].filter(Boolean).join(' ');
    }

    const firstLower = first.toLowerCase();
    const tail = [middle, last].filter(Boolean).join(' ');
    if (tail && firstLower.endsWith(` ${tail.toLowerCase()}`)) {
        return first;
    }

    const parts = [first];
    if (middle) {
        const midLower = middle.toLowerCase();
        const alreadyHasMiddle = firstLower.endsWith(` ${midLower}`) || firstLower.includes(` ${midLower} `);
        if (!alreadyHasMiddle) {
            parts.push(middle);
        }
    }
    if (last) {
        const lastLower = last.toLowerCase();
        if (!parts.join(' ').toLowerCase().endsWith(` ${lastLower}`)) {
            parts.push(last);
        }
    }

    return parts.join(' ');
}

export const masterStudentFeeGroupMapping: ColumnDef<IMasterStudentFeeGroupMappingList>[] = [
    {
        id: 'fmgM_Id',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Sl. No' className='pl-6' />,
        cell: ({ row, table }) => {
            return <div className='pl-6'>{getTableRowSerialNumber(row, table)}</div>;
        },
        enableSorting: false,
        enableHiding: false
    },

    // {
    //     accessorKey: 'amsT_FirstName',
    //     header: ({ column }) => <DataTableColumnHeader column={column} title='Student Name' />,
    //     cell: ({ row }) => <div>{row.getValue('amsT_FirstName')}</div>
    // },
    {
        accessorKey: 'amsT_FirstName',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Student Name' />,
        cell: ({ row }) => {
            return (
                <div>{formatStudentFullName(row.original.amsT_FirstName, row.original.amsT_MiddleName, row.original.amsT_LastName)}</div>
            );
        }
    },

    {
        accessorKey: 'asmcL_ClassName',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Class Name' />,
        cell: ({ row }) => <div>{row.getValue('asmcL_ClassName')}</div>
    },

    {
        accessorKey: 'asmC_SectionName',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Section Name' />,
        cell: ({ row }) => <div>{row.getValue('asmC_SectionName')}</div>
    },

    {
        accessorKey: 'amsT_Mobile',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Phone Number' />,
        cell: ({ row }) => <div>{row.getValue('amsT_Mobile')}</div>
    },

    {
        accessorKey: 'fmG_GroupName',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Group Name' />,
        cell: ({ row }) => <div>{row.getValue('fmG_GroupName')}</div>
    },

    {
        id: 'actions',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Actions' className='text-start' />,
        cell: ({ row }) => <ActionButtonsCell rowData={row.original} />,
        enableSorting: false
    }
];

function ActionButtonsCell({
    rowData
}: {
    rowData: IMasterStudentFeeGroupMappingList;
}) {
    const { openDeleteForm, openEditForm } = useFormContext<IMasterStudentFeeGroupMappingList>();

    const handleDelete = useCallback((data: IMasterStudentFeeGroupMappingList) => openDeleteForm?.(data), [openDeleteForm]);
    const handleEdit = useCallback((data: IMasterStudentFeeGroupMappingList) => openEditForm?.(data), [openEditForm]);

    return (
        <ActionButtons
            rowData={rowData}
            buttons={{ delete: true, edit: true }}
            onDelete={handleDelete}
            onEdit={handleEdit}
            toggleConditionKey='fycC_ActiveFlag'
        />
    );
}
