'use client';

import { Checkbox } from '@/components/ui/checkbox';
import { GenericDataTable } from '@/components/ui/data-table/generic-data-table';
import { InputText } from '@/components/ui/extension/input-text';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import type { IMobileRolePrivilege } from '@/types/super-admin/configuration-setting/mobileroleprivileges';
import type { ColumnDef } from '@tanstack/react-table';
import { useState } from 'react';

interface MasterPagesGridProps {
    data: IMobileRolePrivilege[];
    onSelect: (item: IMobileRolePrivilege, isChecked: boolean) => void;
}

export function MasterPagesGrid({ data, onSelect }: MasterPagesGridProps) {
    if (!data || data.length === 0) return null;

    const [searchTerm, setSearchTerm] = useState('');
    const [pagination, setPagination] = useState({
        pageIndex: 1,
        pageSize: 10
    });

    const filteredData = data.filter((item) => item.ivrmmaP_AppPageName.toLowerCase().includes(searchTerm.toLowerCase()));

    const columns: ColumnDef<IMobileRolePrivilege>[] = [
        {
            id: 'serialNumber',
            header: 'SL.NO',
            cell: ({ row }) => {
                return <div>{(pagination.pageIndex - 1) * pagination.pageSize + row.index + 1}</div>;
            }
        },
        {
            accessorKey: 'ivrmmaP_AppPageName',
            header: 'Page Name'
        },
        {
            id: 'actions',
            header: 'Select',
            cell: ({ row }) => {
                const item = row.original;
                return (
                    <div className='flex justify-center'>
                        <Checkbox checked={item.checked || false} onCheckedChange={(c) => onSelect(item, c as boolean)} />
                    </div>
                );
            }
        }
    ];

    return (
        <CollapsibleSection
            title='Available Master Pages'
            description='Choose additional pages to include in this role.'
            defaultOpen={true}
            variant='default'
            size='lg'
            className='shadow-lg transition-shadow duration-300 hover:shadow-xl'
            rightElement={
                <div className='w-full md:w-72'>
                    <InputText
                        placeholder='Search pages...'
                        value={searchTerm}
                        onChange={(e) => {
                            setSearchTerm(e.target.value);
                            setPagination((prev) => ({ ...prev, pageIndex: 1 }));
                        }}
                        className='border-slate-200 bg-white'
                    />
                </div>
            }>
                <GenericDataTable
                    columns={columns}
                    data={filteredData}
                    isLoading={false}
                    isPaginationRequired={true}
                    totalItems={filteredData.length}
                />
        </CollapsibleSection>
    );
}
