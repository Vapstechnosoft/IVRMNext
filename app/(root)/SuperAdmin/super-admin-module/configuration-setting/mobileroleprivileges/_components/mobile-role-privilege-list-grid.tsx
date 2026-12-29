'use client';

import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table/data-table';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import type { IMobilePrivilegeRecord } from '@/types/super-admin/configuration-setting/mobileroleprivileges';
import type { ColumnDef } from '@tanstack/react-table';
import { Trash2 } from 'lucide-react';
import { useMemo } from 'react';

interface MobileRolePrivilegeListGridProps {
    data: IMobilePrivilegeRecord[];
    totalCount: number;
    page: number;
    pageSize: number;
    onDelete: (item: IMobilePrivilegeRecord) => void;
    isLoading?: boolean;
}

export function MobileRolePrivilegeListGrid({ data, totalCount, page, pageSize, onDelete, isLoading }: MobileRolePrivilegeListGridProps) {
    const columns: ColumnDef<IMobilePrivilegeRecord>[] = useMemo(
        () => [
            {
                id: 'sno',
                header: 'SL.NO',
                cell: ({ row }) => (page - 1) * pageSize + row.index + 1
            },
            {
                accessorKey: 'institutename',
                header: 'Institution'
            },
            {
                accessorKey: 'ivrmrT_Role',
                header: 'Role Name'
            },
            {
                accessorKey: 'ivrmmaP_AppPageName',
                header: 'Page Name'
            },
            {
                id: 'actions',
                header: 'Action',
                cell: ({ row }) => (
                    <div className='flex justify-center'>
                        <Button
                            variant='ghost'
                            size='sm'
                            className='text-red-500 transition-colors hover:bg-red-50 hover:text-red-700'
                            onClick={() => onDelete(row.original)}>
                            <Trash2 className='h-4 w-4' />
                        </Button>
                    </div>
                )
            }
        ],
        [onDelete, page, pageSize]
    );

    return (
        <CollapsibleSection
            title='Mobile APP Rolewise Module Page List'
            description='Review and manage the pages mapped to each institution role.'
            defaultOpen={true}
            variant='default'
            size='lg'
            className='shadow-lg transition-shadow duration-300 hover:shadow-xl'>
            <DataTable
                columns={columns}
                data={data}
                totalItems={totalCount}
                isLoading={isLoading}
                isSearchRequired={true}
                isPaginationRequired={true}
            />
        </CollapsibleSection>
    );
}
