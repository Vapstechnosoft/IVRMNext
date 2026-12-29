'use client';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import type { MasterSubMenuINSDTO, SetOrderRequest } from '@/types/super-admin/configuration-setting/master-sub-menu-ins';
import { GripVertical, Loader2, Save, X } from 'lucide-react';
import { type DragEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';

interface SetOrderModalProps {
    isOpen: boolean;
    onClose: () => void;
    data: MasterSubMenuINSDTO[];
    onSave: (payload: SetOrderRequest) => Promise<void>;
}

export default function SetOrderModal({ isOpen, onClose, data, onSave }: SetOrderModalProps) {
    const [items, setItems] = useState<MasterSubMenuINSDTO[]>([]);
    const [isSaving, setIsSaving] = useState(false);
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

    useEffect(() => {
        if (isOpen) {
            setItems([...data].sort((a, b) => a.ivrmmmI_MenuOrder - b.ivrmmmI_MenuOrder));
        }
    }, [isOpen, data]);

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
                ivrmmmI_MenuOrder: index + 1
            }));
        });
        setDraggedIndex(targetIndex);
    };

    const handleDragEnd = () => setDraggedIndex(null);

    const handleOrderChange = (id: number, value: string) => {
        const order = value === '' ? 0 : Number(value);
        if (!Number.isInteger(order) || order < 0) return;

        setItems((currentItems) =>
            currentItems.map((item) => (item.ivrmmmI_Id === id ? { ...item, ivrmmmI_MenuOrder: order } : item))
        );
    };

    const handleSave = async () => {
        const orderValues = items.map((item) => item.ivrmmmI_MenuOrder);
        if (orderValues.some((order) => !Number.isInteger(order) || order < 0)) {
            toast.error('Order values must be whole numbers greater than or equal to zero.');
            return;
        }
        if (new Set(orderValues).size !== orderValues.length) {
            toast.error('Each sub menu must have a unique order value.');
            return;
        }

        setIsSaving(true);
        const payload: SetOrderRequest = {
            menuList: items.map((item) => ({
                ivrmmmI_Id: item.ivrmmmI_Id,
                ivrmmmI_MenuName: item.ivrmmmI_MenuName,
                ivrmmmI_MenuOrder: item.ivrmmmI_MenuOrder
            }))
        };
        try {
            await onSave(payload);
            onClose();
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && !isSaving && onClose()}>
            <DialogContent className='sm:max-w-4xl'>
                <DialogHeader>
                    <DialogTitle className='text-center text-xl'>VAPS</DialogTitle>
                </DialogHeader>
                <div className='border-b bg-slate-50 py-2 text-center font-medium text-slate-600 text-sm'>
                    Drag rows up or down to set the order.
                </div>
                <div className='max-h-[60vh] overflow-auto'>
                    <table className='w-full border-collapse text-sm'>
                        <thead className='sticky top-0 bg-fuchsia-600 text-white'>
                            <tr>
                                <th className='w-[10%] border p-2'>SLNO</th>
                                <th className='w-[45%] border p-2'>Sub Menu Name</th>
                                <th className='w-[25%] border p-2'>Module Name</th>
                                <th className='w-[20%] border p-2'>Order</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item, index) => (
                                <tr
                                    key={`${item.ivrmmmI_Id}-${index}`}
                                    draggable
                                    onDragStart={(event) => handleDragStart(event, index)}
                                    onDragOver={(event) => handleDragOver(event, index)}
                                    onDragEnd={handleDragEnd}
                                    className={`cursor-move transition-all ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50'} ${
                                        draggedIndex === index ? 'opacity-50' : 'hover:bg-muted'
                                    }`}>
                                    <td className='border p-2 text-center'>{index + 1}</td>
                                    <td className='border p-2'>
                                        <div className='flex items-center gap-2'>
                                            <GripVertical className='h-4 w-4 shrink-0 text-slate-500' />
                                            <span>{item.ivrmmmI_MenuName}</span>
                                        </div>
                                    </td>
                                    <td className='border p-2 text-center'>{item.modulename}</td>
                                    <td className='border p-2 text-center'>
                                        <Input
                                            type='number'
                                            min={0}
                                            value={item.ivrmmmI_MenuOrder}
                                            onChange={(event) => handleOrderChange(item.ivrmmmI_Id, event.currentTarget.value)}
                                            aria-label={`Order for ${item.ivrmmmI_MenuName}`}
                                            className='mx-auto h-9 w-20 text-center'
                                        />
                                    </td>
                                </tr>
                            ))}
                            {items.length === 0 && (
                                <tr>
                                    <td colSpan={4} className='p-6 text-center text-muted-foreground'>
                                        No sub menus to order.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <DialogFooter className='grid grid-cols-2 gap-3 sm:justify-stretch'>
                    <Button
                        type='button'
                        onClick={handleSave}
                        disabled={isSaving || items.length === 0}
                        className='rounded-full bg-orange-600 text-white hover:bg-orange-700'>
                        {isSaving ? <Loader2 className='mr-2 h-4 w-4 animate-spin' /> : <Save className='mr-2 h-4 w-4' />}
                        {isSaving ? 'Saving...' : 'Save Order'}
                    </Button>
                    <Button type='button' variant='outline' onClick={onClose} disabled={isSaving} className='rounded-full'>
                        <X className='mr-2 h-4 w-4' />
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
