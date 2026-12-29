// _components/columns.tsx
'use client';

import { Checkbox } from '@/components/ui/checkbox';
import { DataTableColumnHeader } from '@/components/ui/data-table-column-header';
import { ActionButtons } from '@/components/ui/form/action-buttons';
import { useSecondaryFormContext } from '@/components/ui/form/secondary-form-provider';
import { getTableRowSerialNumber } from '@/components/ui/ms-data-table/MS_data-table';
import type { IMasterStudentClassMappingList } from '@/types/fees/masters/masters';
import type { ColumnDef } from '@tanstack/react-table';
import { useCallback } from 'react';
import { formatStudentFullName } from './columns';

export const masterFeeStudentClassMapping: ColumnDef<IMasterStudentClassMappingList>[] = [
    {
        id: 'selectAndSlNo',
        header: ({ table }) => {
            const meta = table.options.meta as
                | {
                      isAllDataSelected?: boolean;
                      isSelectingAll?: boolean;
                      toggleAllData?: (checked: boolean) => void;
                  }
                | undefined;
            const isChecked = meta?.toggleAllData ? Boolean(meta.isAllDataSelected) : table.getIsAllPageRowsSelected();

            return (
                <div className='flex items-center gap-3 pl-6'>
                    <Checkbox
                        checked={isChecked}
                        disabled={meta?.isSelectingAll}
                        onCheckedChange={(value) => {
                            if (meta?.toggleAllData) {
                                meta.toggleAllData(!!value);
                            } else {
                                table.toggleAllPageRowsSelected(!!value);
                            }
                        }}
                    />
                    <span>Sl. No</span>
                </div>
            );
        },
        cell: ({ row, table }) => {
            const slNo = getTableRowSerialNumber(row, table);

            return (
                <div className='flex items-center gap-3 pl-6'>
                    <Checkbox checked={row.getIsSelected()} onCheckedChange={(value) => row.toggleSelected(!!value)} />
                    <span>{slNo}</span>
                </div>
            );
        },

        enableSorting: false,
        enableHiding: false
    },

    {
        accessorKey: 'registrationNo',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Registration No' />,
        cell: ({ row }) => <div>{row.getValue('registrationNo')}</div>,
        enableSorting: false,
        enableHiding: false
    },

    {
        accessorKey: 'admissionNo',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Admission No' />,
        cell: ({ row }) => <div>{row.getValue('admissionNo')}</div>,
        enableSorting: false,
        enableHiding: false
    },

    {
        accessorKey: 'firstName',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Name' />,
        cell: ({ row }) => {
            return <div>{formatStudentFullName(row.original.firstName, row.original.middleName, row.original.lastName)}</div>;
        },
        enableSorting: false,
        enableHiding: false
    },

    {
        accessorKey: 'className',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Class Name' />,
        cell: ({ row }) => <div>{row.getValue('className')}</div>,
        enableSorting: false,
        enableHiding: false
    },

    {
        accessorKey: 'sectionName',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Section Name' />,
        cell: ({ row }) => <div>{row.getValue('sectionName')}</div>,
        enableSorting: false,
        enableHiding: false
    },

    {
        accessorKey: 'rollNo',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Roll No' />,
        cell: ({ row }) => <div>{row.getValue('rollNo')}</div>,
        enableSorting: false,
        enableHiding: false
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
    rowData: IMasterStudentClassMappingList;
}) {
    const { openEditForm } = useSecondaryFormContext<IMasterStudentClassMappingList>();

    const handleView = useCallback((data: IMasterStudentClassMappingList) => openEditForm?.(data), [openEditForm]);

    return <ActionButtons rowData={rowData} buttons={{ delete: false, edit: true }} onEdit={handleView} />;
}
