'use client';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { MasterMainMenuINSDTO } from '@/types/super-admin/configuration-setting/master-main-menu-ins';
import { GripVertical, Loader2, Save, X } from 'lucide-react';
import { type DragEvent, useEffect, useState } from 'react';
import { COLOR_LIST, ICON_LIST } from './module-menu-grid';

export interface SetOrderMenuItem extends MasterMainMenuINSDTO {
    ivrmmmI_MenuOrder: number;
}

interface SetOrderModalProps {
    isOpen: boolean;
    data: MasterMainMenuINSDTO[];
    onClose: () => void;
    onSave: (items: SetOrderMenuItem[]) => Promise<boolean>;
}

interface SortableMenuRowProps {
    item: SetOrderMenuItem;
    index: number;
    draggedIndex: number | null;
    onChange: (id: number, field: keyof SetOrderMenuItem, value: string | number) => void;
    onDragStart: (event: DragEvent<HTMLTableRowElement>, index: number) => void;
    onDragOver: (event: DragEvent<HTMLTableRowElement>, index: number) => void;
    onDragEnd: () => void;
}

function SortableMenuRow({ item, index, draggedIndex, onChange, onDragStart, onDragOver, onDragEnd }: SortableMenuRowProps) {
    return (
        <tr
            draggable
            onDragStart={(event) => onDragStart(event, index)}
            onDragOver={(event) => onDragOver(event, index)}
            onDragEnd={onDragEnd}
            className={`cursor-move transition-all ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50'} ${
                draggedIndex === index ? 'opacity-50' : 'hover:bg-muted'
            }`}>
            <td className='border p-2 text-center'>{index + 1}</td>
            <td className='border p-2'>
                <div className='flex items-center gap-2'>
                    <button
                        type='button'
                        aria-label={`Reorder ${item.modulename}`}
                        className='cursor-grab rounded p-1 hover:bg-slate-100 active:cursor-grabbing'>
                        <GripVertical className='h-4 w-4 text-slate-500' />
                    </button>
                    <Input
                        value={item.modulename}
                        onChange={(event) => onChange(item.ivrmmmI_Id, 'modulename', event.target.value)}
                        aria-label='Menu name'
                        className='h-9 min-w-32'
                    />
                </div>
            </td>
            <td className='border p-2'>
                <div className='flex items-center gap-2'>
                    <button
                        type='button'
                        aria-label={`Reorder ${item.ivrmmmI_MenuName}`}
                        className='cursor-grab rounded p-1 hover:bg-slate-100 active:cursor-grabbing'>
                        <GripVertical className='h-4 w-4 text-slate-500' />
                    </button>
                    <Input
                        value={item.ivrmmmI_MenuName}
                        onChange={(event) => onChange(item.ivrmmmI_Id, 'ivrmmmI_MenuName', event.target.value)}
                        aria-label='Menu name'
                        className='h-9 min-w-32'
                    />
                </div>
            </td>
            <td className='border p-2'>
                <Select value={item.ivrmmmI_Icon || undefined} onValueChange={(value) => onChange(item.ivrmmmI_Id, 'ivrmmmI_Icon', value)}>
                    <SelectTrigger aria-label='Menu icon' className='min-w-32'>
                        <SelectValue placeholder='Select Icon' />
                    </SelectTrigger>
                    <SelectContent>
                        {ICON_LIST.map((icon) => (
                            <SelectItem key={icon.id} value={icon.value.trim()}>
                                {icon.id}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </td>
            <td className='border p-2'>
                <Select
                    value={item.ivrmmmI_Color || undefined}
                    onValueChange={(value) => onChange(item.ivrmmmI_Id, 'ivrmmmI_Color', value)}>
                    <SelectTrigger aria-label='Menu color' className='min-w-28'>
                        <SelectValue placeholder='Select Color' />
                    </SelectTrigger>
                    <SelectContent>
                        {COLOR_LIST.map((color) => (
                            <SelectItem key={color.id} value={color.value}>
                                {color.value}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </td>
            <td className='border p-2 text-center'>
                {item.ivrmmmI_Icon && (
                    <span
                        className='inline-flex h-8 w-8 items-center justify-center rounded-full text-white'
                        style={{ backgroundColor: getPreviewColor(item.ivrmmmI_Color) }}
                        aria-label={`${item.ivrmmmI_MenuName} icon preview`}>
                        <i className={`fa fa-${item.ivrmmmI_Icon}`} />
                    </span>
                )}
            </td>
            <td className='border p-2'>
                <Input
                    type='number'
                    min={0}
                    value={item.ivrmmmI_MenuOrder}
                    onChange={(event) => onChange(item.ivrmmmI_Id, 'ivrmmmI_MenuOrder', Number.parseInt(event.target.value, 10) || 0)}
                    aria-label='Menu order'
                    className='h-9 w-20 text-center'
                />
            </td>
        </tr>
    );
}

function getPreviewColor(color?: string) {
    const palette = ['#16a34a', '#2563eb', '#f97316', '#8b5cf6', '#14b8a6', '#db2777', '#0891b2', '#ca8a04'];
    const colorNumber = Number.parseInt(color?.replace('color', '') ?? '', 10);
    return Number.isNaN(colorNumber) ? '#64748b' : palette[(colorNumber - 1) % palette.length];
}

export default function SetOrderModal({ isOpen, data, onClose, onSave }: SetOrderModalProps) {
    const [items, setItems] = useState<SetOrderMenuItem[]>([]);
    const [isSaving, setIsSaving] = useState(false);
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

    useEffect(() => {
        if (isOpen) {
            setItems(
                [...data]
                    .sort((a, b) => (a.ivrmmmI_MenuOrder ?? 0) - (b.ivrmmmI_MenuOrder ?? 0))
                    .map((item, index) => ({ ...item, ivrmmmI_MenuOrder: item.ivrmmmI_MenuOrder ?? index }))
            );
        }
    }, [data, isOpen]);

    const handleDragStart = (event: DragEvent<HTMLTableRowElement>, index: number) => {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', String(index));
        setDraggedIndex(index);
    };

    const handleDragOver = (event: DragEvent<HTMLTableRowElement>, targetIndex: number) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        if (draggedIndex === null || draggedIndex === targetIndex) return;

        setItems((currentItems) => {
            if (draggedIndex >= currentItems.length || targetIndex >= currentItems.length) return currentItems;
            const reordered = [...currentItems];
            const [draggedItem] = reordered.splice(draggedIndex, 1);
            reordered.splice(targetIndex, 0, draggedItem);
            return reordered.map((item, index) => ({
                ...item,
                ivrmmmI_MenuOrder: index
            }));
        });
        setDraggedIndex(targetIndex);
    };

    const handleDragEnd = () => setDraggedIndex(null);

    const handleChange = (id: number, field: keyof SetOrderMenuItem, value: string | number) => {
        setItems((currentItems) => currentItems.map((item) => (item.ivrmmmI_Id === id ? { ...item, [field]: value } : item)));
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            const saved = await onSave(items);
            if (saved) onClose();
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && !isSaving && onClose()}>
            <DialogContent className='max-w-5xl'>
                <DialogHeader>
                    <DialogTitle className='text-center text-xl'>VAPS</DialogTitle>
                </DialogHeader>

                <div className='border-b bg-slate-50 py-2 text-center font-medium text-slate-600 text-sm'>
                    <span className='inline-flex items-center gap-1'>Drag rows up or down to set the order, or use the arrow buttons.</span>
                </div>

                <div className='max-h-[60vh] overflow-auto'>
                    <table className='w-full border-collapse text-sm'>
                        <thead className='sticky top-0 bg-primary text-primary-foreground'>
                            <tr>
                                <th className='border p-2'>SLNO</th>
                                <th className='border p-2'>Module Name</th>
                                <th className='border p-2'>Menu Name</th>
                                <th className='border p-2'>Icon</th>
                                <th className='border p-2'>Color</th>
                                <th className='border p-2'>Preview</th>
                                <th className='border p-2'>Order</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item, index) => (
                                <SortableMenuRow
                                    key={item.ivrmmmI_Id}
                                    item={item}
                                    index={index}
                                    draggedIndex={draggedIndex}
                                    onChange={handleChange}
                                    onDragStart={handleDragStart}
                                    onDragOver={handleDragOver}
                                    onDragEnd={handleDragEnd}
                                />
                            ))}
                            {items.length === 0 && (
                                <tr>
                                    <td colSpan={6} className='p-6 text-center text-muted-foreground'>
                                        No menu items to order.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <DialogFooter className='gap-2'>
                    <Button type='button' onClick={handleSave} disabled={isSaving || items.length === 0}>
                        {isSaving ? <Loader2 className='mr-2 h-4 w-4 animate-spin' /> : <Save className='mr-2 h-4 w-4' />}
                        {isSaving ? 'Saving...' : 'Save'}
                    </Button>
                    <Button type='button' variant='outline' onClick={onClose} disabled={isSaving}>
                        <X className='mr-2 h-4 w-4' />
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
