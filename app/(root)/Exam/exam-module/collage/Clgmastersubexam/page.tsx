'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormError, Label } from '@/components/ui/extension/field';
import { InputText } from '@/components/ui/extension/input-text';
import { ActionButtons } from '@/components/ui/form/action-buttons';
import {
    ArrowUpDown,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Layers,
    Loader2,
    RefreshCw,
    RotateCcw,
    Save,
    Search,
    SlidersHorizontal
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import Swal from 'sweetalert2';
import {
    deactivateClgMasterSubExam,
    getClgMasterSubExamDetails,
    saveClgMasterSubExam,
    saveClgMasterSubExamOrder
} from './actions';
import { SetOrderModal } from './_components/set-order-modal';
import type {
    ClgMasterSubExamFormData,
    IClgMasterSubExam,
    IClgSubExamOrder
} from './types';

const defaultFormValues: ClgMasterSubExamFormData = {
    emsE_Id: 0,
    emsE_SubExamName: '',
    emsE_SubExamCode: ''
};

export default function ClgMasterSubExamPage() {
    const [subExams, setSubExams] = useState<IClgMasterSubExam[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    // Search and Pagination
    const [searchQuery, setSearchQuery] = useState('');
    const [sortColumn, setSortColumn] = useState<string>('emsE_SubExamOrder');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    // Order Modal
    const [orderModalOpen, setOrderModalOpen] = useState(false);
    const [isOrderSaving, setIsOrderSaving] = useState(false);

    const {
        register,
        handleSubmit,
        reset,
        watch,
        setValue,
        formState: { errors }
    } = useForm<ClgMasterSubExamFormData>({
        defaultValues: defaultFormValues
    });

    const emsEId = watch('emsE_Id');

    // Load Data
    const loadData = useCallback(async () => {
        try {
            setIsLoading(true);
            const response = await getClgMasterSubExamDetails();

            if (response.success && response.data) {
                const rawData: any = response.data;
                const list: IClgMasterSubExam[] = Array.isArray(rawData)
                    ? rawData
                    : Array.isArray(rawData?.getlist)
                      ? rawData.getlist
                      : Array.isArray(rawData?.subexamlist)
                        ? rawData.subexamlist
                        : Array.isArray(rawData?.mastersubexam)
                          ? rawData.mastersubexam
                          : [];

                const normalized = list.map((item: any) => ({
                    ...item,
                    emsE_Id: Number(item.emsE_Id ?? item.EMSE_Id ?? 0),
                    emsE_SubExamName: item.emsE_SubExamName ?? item.EMSE_SubExamName ?? '',
                    emsE_SubExamCode: item.emsE_SubExamCode ?? item.EMSE_SubExamCode ?? '',
                    emsE_SubExamOrder: item.emsE_SubExamOrder ?? item.EMSE_SubExamOrder ?? item.emsE_Order ?? item.EMSE_Order,
                    emsE_ActiveFlag: item.emsE_ActiveFlag ?? item.EMSE_ActiveFlag ?? true
                }));

                setSubExams(normalized);
            } else {
                setSubExams([]);
                toast.error(response.message || 'Failed to load master sub-exams');
            }
        } catch (error: any) {
            toast.error(error?.message || 'Error fetching master sub-exam data');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    // Handle Form Submit (Save / Update)
    const onSubmit = async (formData: ClgMasterSubExamFormData) => {
        try {
            setIsSaving(true);
            const payload = {
                emsE_Id: formData.emsE_Id ? Number(formData.emsE_Id) : 0,
                emsE_SubExamName: formData.emsE_SubExamName.trim(),
                emsE_SubExamCode: formData.emsE_SubExamCode.trim()
            };

            const response = await saveClgMasterSubExam(payload);
            const resData = response?.data;

            if (resData?.returnduplicatestatus === 'Duplicate') {
                Swal.fire({
                    icon: 'warning',
                    title: 'Duplicate Record',
                    text: response?.message || 'Record already exist'
                });
            } else if (resData?.returnval === true || (response.success && resData?.returnval !== false)) {
                handleCancel();
                await loadData();
                Swal.fire({
                    icon: 'success',
                    title: 'Success',
                    text:
                        response?.message ||
                        (payload.emsE_Id > 0 ? 'Record updated successfully' : 'Record saved successfully')
                });
            } else {
                const msg =
                    payload.emsE_Id > 0
                        ? 'Failed to update, please contact administrator'
                        : 'Failed to save, please contact administrator';
                Swal.fire({
                    icon: 'error',
                    title: 'Failed',
                    text: response?.message || msg
                });
            }
        } catch (err: any) {
            toast.error(err?.message || 'Error saving master sub-exam record');
        } finally {
            setIsSaving(false);
        }
    };

    // Cancel / Reset Form
    const handleCancel = () => {
        reset(defaultFormValues);
    };

    // Edit Record
    const handleEdit = (item: IClgMasterSubExam) => {
        setValue('emsE_Id', item.emsE_Id);
        setValue('emsE_SubExamName', item.emsE_SubExamName || '');
        setValue('emsE_SubExamCode', item.emsE_SubExamCode || '');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Toggle Active / Deactivate
    const handleToggleActive = async (item: IClgMasterSubExam) => {
        const isActive = item.emsE_ActiveFlag === true || item.emsE_ActiveFlag === 1;
        const actionText = isActive ? 'Deactivate' : 'Activate';
        const pastActionText = isActive ? 'Deactivated' : 'Activated';

        const result = await Swal.fire({
            title: 'Are you sure?',
            text: `Do you want to ${actionText} record?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: isActive ? '#d33' : '#10b981',
            cancelButtonColor: '#6b7280',
            confirmButtonText: `Yes, ${actionText} it!`
        });

        if (!result.isConfirmed) {
            Swal.fire({
                icon: 'info',
                title: 'Cancelled',
                text: `Record ${actionText} Cancelled`
            });
            return;
        }

        try {
            const response = await deactivateClgMasterSubExam(item.emsE_Id);
            const resData = response?.data;

            if (resData?.already_cnt === true) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Dependency Warning',
                    text: response?.message || 'You Can Not Deactivate This Record, It Has Dependency'
                });
            } else if (resData?.returnval === true || (response.success && resData?.returnval !== false)) {
                handleCancel();
                await loadData();
                Swal.fire({
                    icon: 'success',
                    title: 'Success',
                    text: `${pastActionText} successfully`
                });
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Failed',
                    text: response?.message || `Record ${actionText} Failed`
                });
            }
        } catch (err: any) {
            toast.error(err?.message || 'Error updating sub-exam status');
        }
    };

    // Set Order Save
    const handleOrderSave = async (updatedList: IClgSubExamOrder[]) => {
        try {
            setIsOrderSaving(true);
            const response = await saveClgMasterSubExamOrder(updatedList);
            const resData = response?.data;

            if (resData?.retrunMsg) {
                Swal.fire({
                    icon: 'info',
                    title: 'Set Order',
                    text: resData.retrunMsg
                });
            } else if (response.success) {
                toast.success(response.message || 'Order updated successfully');
            } else {
                toast.error(response.message || 'Failed to update sub-exam order');
            }

            setOrderModalOpen(false);
            handleCancel();
            await loadData();
        } catch (err: any) {
            toast.error(err?.message || 'Error updating sub-exam order');
        } finally {
            setIsOrderSaving(false);
        }
    };

    // Filter & Sort for Data Grid
    const filteredSubExams = useMemo(() => {
        let list = [...subExams];

        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase().trim();
            list = list.filter((item) => {
                const name = (item.emsE_SubExamName || '').toLowerCase();
                const code = (item.emsE_SubExamCode || '').toLowerCase();
                const order = String(item.emsE_SubExamOrder ?? '').toLowerCase();
                return name.includes(q) || code.includes(q) || order.includes(q);
            });
        }

        list.sort((a: any, b: any) => {
            const valA = a[sortColumn] ?? '';
            const valB = b[sortColumn] ?? '';

            if (typeof valA === 'number' && typeof valB === 'number') {
                return sortDirection === 'asc' ? valA - valB : valB - valA;
            }

            const comp = String(valA).localeCompare(String(valB));
            return sortDirection === 'asc' ? comp : -comp;
        });

        return list;
    }, [subExams, searchQuery, sortColumn, sortDirection]);

    // Pagination
    const totalPages = Math.ceil(filteredSubExams.length / pageSize) || 1;
    const paginatedSubExams = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filteredSubExams.slice(start, start + pageSize);
    }, [filteredSubExams, currentPage, pageSize]);

    const handleSort = (column: string) => {
        if (sortColumn === column) {
            setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortColumn(column);
            setSortDirection('asc');
        }
    };

    // Order Data preparation
    const orderDataList: IClgSubExamOrder[] = useMemo(() => {
        return subExams.map((item, idx) => ({
            id: item.emsE_Id,
            emsE_Id: item.emsE_Id,
            emsE_SubExamName: item.emsE_SubExamName,
            emsE_SubExamCode: item.emsE_SubExamCode,
            emsE_SubExamOrder: item.emsE_SubExamOrder ?? idx + 1,
            emsE_ActiveFlag: item.emsE_ActiveFlag
        }));
    }, [subExams]);

    return (
        <div className='min-h-screen space-y-6 p-4 sm:p-6 lg:p-8'>
            {/* Page Header */}
            <div className='flex flex-col gap-2 border-b pb-2 sm:flex-row sm:items-center sm:justify-between'>
                <div>
                    <h1 className='font-bold text-2xl text-foreground tracking-tight'>
                        Master Sub-Exam
                    </h1>
                    <p className='text-muted-foreground text-sm'>
                        Define college sub-exams, configure sub-exam codes, and manage display order
                    </p>
                </div>

                <div className='flex items-center gap-2'>
                    <button
                        type='button'
                        onClick={() => loadData()}
                        disabled={isLoading}
                        className='inline-flex items-center gap-1.5 rounded-md border border-input bg-background px-3 py-1.5 font-medium text-xs shadow-sm transition-colors hover:bg-muted disabled:opacity-50'>
                        <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin text-primary' : ''}`} />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>

            {/* Master Sub-Exam Entry Form */}
            <Card className='border shadow-sm'>
                <CardHeader className='border-b bg-muted/20 pb-4'>
                    <CardTitle className='flex items-center gap-2 font-semibold text-base'>
                        <Layers className='h-4 w-4 text-primary' />
                        <span>{emsEId > 0 ? 'Edit Master Sub-Exam' : 'Master Sub-Exam'}</span>
                    </CardTitle>
                </CardHeader>
                <CardContent className='pt-6'>
                    <form onSubmit={handleSubmit(onSubmit)} className='space-y-6'>
                        <div className='mx-auto max-w-2xl space-y-5'>
                            {/* Sub-Exam Name */}
                            <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4'>
                                <Label htmlFor='emsE_SubExamName' className='font-medium text-sm sm:w-1/3 sm:text-right'>
                                    Sub-Exam Name <span className='text-destructive'>*</span>
                                </Label>
                                <div className='sm:w-2/3'>
                                    <InputText
                                        id='emsE_SubExamName'
                                        placeholder='Enter Sub-Exam Name'
                                        maxLength={100}
                                        {...register('emsE_SubExamName', {
                                            required: 'Enter Sub-Exam Name'
                                        })}
                                    />
                                    {errors.emsE_SubExamName && (
                                        <FormError>{errors.emsE_SubExamName.message}</FormError>
                                    )}
                                </div>
                            </div>

                            {/* Sub-Exam Code */}
                            <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4'>
                                <Label htmlFor='emsE_SubExamCode' className='font-medium text-sm sm:w-1/3 sm:text-right'>
                                    Sub-Exam Code <span className='text-destructive'>*</span>
                                </Label>
                                <div className='sm:w-2/3'>
                                    <InputText
                                        id='emsE_SubExamCode'
                                        placeholder='Enter Sub-Exam Code'
                                        maxLength={100}
                                        {...register('emsE_SubExamCode', {
                                            required: 'Enter Sub-Exam Code'
                                        })}
                                    />
                                    {errors.emsE_SubExamCode && (
                                        <FormError>{errors.emsE_SubExamCode.message}</FormError>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Form Action Buttons */}
                        <div className='flex flex-wrap items-center justify-center gap-3 border-t pt-4'>
                            <Button
                                type='submit'
                                disabled={isSaving}
                                className='w-auto min-w-[100px] gap-2'>
                                {isSaving ? (
                                    <>
                                        <Loader2 className='h-4 w-4 animate-spin' />
                                        <span>Saving...</span>
                                    </>
                                ) : (
                                    <>
                                        <Save className='h-4 w-4' />
                                        <span>{emsEId > 0 ? 'Update' : 'Save'}</span>
                                    </>
                                )}
                            </Button>

                            <Button
                                type='button'
                                variant='outline'
                                onClick={handleCancel}
                                disabled={isSaving}
                                className='w-auto min-w-[100px] gap-2'>
                                <RotateCcw className='h-4 w-4' />
                                <span>Cancel</span>
                            </Button>

                            <Button
                                type='button'
                                variant='secondary'
                                onClick={() => setOrderModalOpen(true)}
                                disabled={subExams.length === 0 || isSaving}
                                className='w-auto gap-2'>
                                <SlidersHorizontal className='h-4 w-4' />
                                <span>Set Order</span>
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>

            {/* Master Sub-Exam List Grid */}
            <Card className='border shadow-sm'>
                <CardHeader className='border-b bg-muted/20 pb-4'>
                    <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
                        <CardTitle className='font-semibold text-base'>
                            Master Sub-Exam List
                        </CardTitle>

                        {/* Search & Page Size Controls */}
                        <div className='flex flex-wrap items-center gap-3'>
                            <div className='relative w-full sm:w-64'>
                                <Search className='absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground' />
                                <input
                                    type='text'
                                    autoComplete='off'
                                    placeholder='Search sub-exams...'
                                    value={searchQuery}
                                    onChange={(e) => {
                                        setSearchQuery(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className='w-full rounded-md border bg-background py-1.5 pr-4 pl-9 text-xs shadow-xs focus:outline-none focus:ring-1 focus:ring-primary'
                                />
                            </div>

                            <div className='flex items-center gap-1.5'>
                                <span className='whitespace-nowrap text-muted-foreground text-xs'>Page Size:</span>
                                <select
                                    value={pageSize}
                                    onChange={(e) => {
                                        setPageSize(Number(e.target.value));
                                        setCurrentPage(1);
                                    }}
                                    className='rounded-md border bg-background px-2 py-1.5 text-xs shadow-xs focus:outline-none focus:ring-1 focus:ring-primary'>
                                    <option value={5}>5</option>
                                    <option value={10}>10</option>
                                    <option value={15}>15</option>
                                    <option value={25}>25</option>
                                    <option value={50}>50</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </CardHeader>

                <CardContent className='p-0'>
                    <div className='overflow-x-auto'>
                        <table className='w-full border-collapse text-left text-xs'>
                            <thead>
                                <tr className='select-none border-b bg-muted/40 font-semibold text-muted-foreground'>
                                    <th className='w-14 px-4 py-3 text-center'>SL NO</th>
                                    <th
                                        className='cursor-pointer px-4 py-3 transition-colors hover:text-foreground'
                                        onClick={() => handleSort('emsE_SubExamName')}>
                                        <div className='flex items-center gap-1.5'>
                                            <span>Sub-Exam Name</span>
                                            <ArrowUpDown className='h-3 w-3' />
                                        </div>
                                    </th>
                                    <th
                                        className='cursor-pointer px-4 py-3 transition-colors hover:text-foreground'
                                        onClick={() => handleSort('emsE_SubExamCode')}>
                                        <div className='flex items-center gap-1.5'>
                                            <span>Sub-Exam Code</span>
                                            <ArrowUpDown className='h-3 w-3' />
                                        </div>
                                    </th>
                                    <th
                                        className='w-32 cursor-pointer px-4 py-3 text-center transition-colors hover:text-foreground'
                                        onClick={() => handleSort('emsE_SubExamOrder')}>
                                        <div className='flex items-center justify-center gap-1.5'>
                                            <span>Sub-Exam Order</span>
                                            <ArrowUpDown className='h-3 w-3' />
                                        </div>
                                    </th>
                                    <th className='w-44 px-4 py-3 text-center'>Actions</th>
                                </tr>
                            </thead>
                            <tbody className='divide-y'>
                                {isLoading ? (
                                    <tr>
                                        <td colSpan={5} className='py-12 text-center text-muted-foreground'>
                                            <div className='flex flex-col items-center justify-center gap-2'>
                                                <Loader2 className='h-6 w-6 animate-spin text-primary' />
                                                <span>Loading sub-exams...</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : paginatedSubExams.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className='py-10 text-center text-muted-foreground'>
                                            No Master Sub-Exam records found
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedSubExams.map((item, idx) => {
                                        const slNo = (currentPage - 1) * pageSize + idx + 1;

                                        return (
                                            <tr key={item.emsE_Id || idx} className='transition-colors hover:bg-muted/30'>
                                                <td className='px-4 py-3 text-center font-medium'>{slNo}</td>
                                                <td className='px-4 py-3 font-medium text-foreground'>
                                                    {item.emsE_SubExamName || '--'}
                                                </td>
                                                <td className='px-4 py-3 text-muted-foreground'>
                                                    <Badge variant='outline' className='font-mono text-[11px]'>
                                                        {item.emsE_SubExamCode || '--'}
                                                    </Badge>
                                                </td>
                                                <td className='px-4 py-3 text-center font-semibold'>
                                                    {item.emsE_SubExamOrder ?? '--'}
                                                </td>
                                                <td className='px-4 py-3 text-center'>
                                                    <ActionButtons
                                                        rowData={item}
                                                        buttons={{ edit: true, toggle: true, delete: false }}
                                                        onEdit={handleEdit}
                                                        onToggle={handleToggleActive}
                                                        toggleConditionKey='emsE_ActiveFlag'
                                                        className='justify-center'
                                                    />
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination Footer */}
                    {!isLoading && filteredSubExams.length > 0 && (
                        <div className='flex flex-col items-center justify-between gap-3 border-t bg-muted/10 px-4 py-3 text-muted-foreground text-xs sm:flex-row'>
                            <div>
                                Showing {(currentPage - 1) * pageSize + 1} to{' '}
                                {Math.min(currentPage * pageSize, filteredSubExams.length)} of{' '}
                                {filteredSubExams.length} entries
                            </div>

                            <div className='flex items-center gap-1'>
                                <button
                                    type='button'
                                    onClick={() => setCurrentPage(1)}
                                    disabled={currentPage === 1}
                                    className='rounded-md p-1.5 hover:bg-muted disabled:pointer-events-none disabled:opacity-30'>
                                    <ChevronsLeft className='h-4 w-4' />
                                </button>
                                <button
                                    type='button'
                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                    className='rounded-md p-1.5 hover:bg-muted disabled:pointer-events-none disabled:opacity-30'>
                                    <ChevronLeft className='h-4 w-4' />
                                </button>

                                <span className='px-2 font-medium text-foreground'>
                                    Page {currentPage} of {totalPages}
                                </span>

                                <button
                                    type='button'
                                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                    disabled={currentPage === totalPages}
                                    className='rounded-md p-1.5 hover:bg-muted disabled:pointer-events-none disabled:opacity-30'>
                                    <ChevronRight className='h-4 w-4' />
                                </button>
                                <button
                                    type='button'
                                    onClick={() => setCurrentPage(totalPages)}
                                    disabled={currentPage === totalPages}
                                    className='rounded-md p-1.5 hover:bg-muted disabled:pointer-events-none disabled:opacity-30'>
                                    <ChevronsRight className='h-4 w-4' />
                                </button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Set Order Modal */}
            <SetOrderModal
                isOpen={orderModalOpen}
                onClose={() => setOrderModalOpen(false)}
                data={orderDataList}
                onSave={handleOrderSave}
                isLoading={isLoading}
                isSaving={isOrderSaving}
            />
        </div>
    );
}
