'use client';

import { Checkbox } from '@/components/ui/checkbox';
import { FormError } from '@/components/ui/extension/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2 } from 'lucide-react';
import { useMemo } from 'react';

export interface CheckboxOptionItem {
    id: number;
    label: string;
}

interface SearchableCheckboxListProps {
    label: string;
    required?: boolean;
    items: CheckboxOptionItem[];
    selectedIds: number[];
    onToggleItem: (id: number, checked: boolean) => void;
    onToggleAll: (checked: boolean) => void;
    searchValue: string;
    onSearchChange: (val: string) => void;
    isLoading?: boolean;
    errorMessage?: string;
    emptyMessage?: string;
    idPrefix: string;
}

export function SearchableCheckboxList({
    label,
    required = true,
    items,
    selectedIds,
    onToggleItem,
    onToggleAll,
    searchValue,
    onSearchChange,
    isLoading = false,
    errorMessage,
    emptyMessage = 'No records available',
    idPrefix
}: SearchableCheckboxListProps) {
    const filteredItems = useMemo(() => {
        const q = searchValue.trim().toLowerCase();
        if (!q) return items;
        return items.filter((item) => item.label.toLowerCase().includes(q));
    }, [items, searchValue]);

    const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
    const allChecked = items.length > 0 && items.every((item) => selectedSet.has(item.id));
    const someChecked = !allChecked && items.some((item) => selectedSet.has(item.id));

    return (
        <div className='flex flex-col gap-1.5'>
            <Label className='font-medium'>
                {label} {required && <span className='text-red-500'>*</span>}
            </Label>

            <div className='rounded-md border bg-background p-2 shadow-xs'>
                <Input
                    type='text'
                    value={searchValue}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder='search here...'
                    className='mb-2 h-8 text-sm'
                />

                {isLoading ? (
                    <div className='flex h-36 items-center justify-center text-muted-foreground text-sm'>
                        <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                        Loading...
                    </div>
                ) : (
                    <ScrollArea className='h-40 pr-2'>
                        <div className='space-y-1.5'>
                            {items.length > 0 && (
                                <label
                                    htmlFor={`${idPrefix}-all`}
                                    className='flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 font-medium text-sm hover:bg-muted/50'>
                                    <Checkbox
                                        id={`${idPrefix}-all`}
                                        checked={allChecked ? true : someChecked ? 'indeterminate' : false}
                                        onCheckedChange={(checked) => onToggleAll(checked === true)}
                                    />
                                    <span>All</span>
                                </label>
                            )}

                            {filteredItems.length === 0 ? (
                                <p className='px-1.5 py-4 text-center text-muted-foreground text-xs'>{emptyMessage}</p>
                            ) : (
                                filteredItems.map((item) => {
                                    const itemId = `${idPrefix}-${item.id}`;
                                    const isChecked = selectedSet.has(item.id);
                                    return (
                                        <label
                                            key={item.id}
                                            htmlFor={itemId}
                                            className='flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-sm hover:bg-muted/50'>
                                            <Checkbox
                                                id={itemId}
                                                checked={isChecked}
                                                onCheckedChange={(checked) => onToggleItem(item.id, checked === true)}
                                            />
                                            <span className='leading-snug'>{item.label}</span>
                                        </label>
                                    );
                                })
                            )}
                        </div>
                    </ScrollArea>
                )}
            </div>

            {errorMessage && <FormError>{errorMessage}</FormError>}
        </div>
    );
}
