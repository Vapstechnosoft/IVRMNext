// Refactored by automation script on 2025-10-28T15:40:35.854Z
// TODO: Complete refactoring by:
// 1. Import columns from _components/columns.tsx
// 2. Import form from _components/hrauthorisation-form.tsx
// 3. Extract column definitions and form to the respective files
// 4. Update handlers to use the new structure
'use client';
import { Heading } from '@/components/layout/heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { GenericDataTable } from '@/components/ui/data-table/generic-data-table';
import { InputText } from '@/components/ui/extension/input-text';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
    useGradeDropdown,
    useHRAuthorization,
    useHRAuthorizationById,
    useDeleteHRAuthorization,
    useProcessPrivilages,
    useSaveHRAuthorization,
    useStaffDetails
} from '@/hooks/hrms/useEmployeeRegister';
import {
    useReportDepartments,
    useReportDesignations,
    useReportGroupTypes
} from '@/hooks/hrms/useReports';
import { Loader2, Plus, Save, Trash2, X } from 'lucide-react';
import { type MouseEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { type HRAuthorisation, getHRAuthorisationColumns } from './columns';
interface CartItem {
    id: number;
    groupId: number;
    departmentId: number;
    designationId: number;
    gradeId: number;
    emailTo: string;
    emailCC: string;
    activities: { id: number; name: string }[];
    approvedEmployeeId: number;
    approvedPerson: string;
    approvedLevel: number;
    finalFlag: boolean;
}
type CartItemInput = Omit<CartItem, 'id'>;
type HRAuthorisationForm = {
    group: string;
    department: string;
    designationType: string;
    gradeType: string;
    activities: string[];
    email: string;
    emailCC: string;
    orderBy: string;
    approvedBy: string;
    finalAuthority: boolean;
};
type SearchParams = { [key: string]: string | string[] | undefined };
export default function HRAuthorisationClient({ searchParams: resolvedSearchParams }: { searchParams: SearchParams }) {
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isFinalApprovalDialogOpen, setIsFinalApprovalDialogOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<{ hrpA_Id: number; hrpaoN_Id: number } | null>(null);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editingProcessId, setEditingProcessId] = useState(0);
    const [boundEditId, setBoundEditId] = useState<number | null>(null);
    const [readyEditId, setReadyEditId] = useState<number | null>(null);
    const [failedEditId, setFailedEditId] = useState<number | null>(null);
    const [authorisations, setAuthorisations] = useState<HRAuthorisation[]>([]);
    const [cartItems, setCartItems] = useState<CartItem[]>([]);
    const formRef = useRef<HTMLDivElement>(null);
    const nextCartItemId = useRef(0);
    const { mutate: saveAuthorization, isPending: isSavingAuthorization } = useSaveHRAuthorization();
    const {
        mutate: deleteAuthorization,
        isPending: isDeletingAuthorization
    } = useDeleteHRAuthorization();
    const {
        data: editResponse,
        isLoading: isLoadingEdit,
        error: editError
    } = useHRAuthorizationById(editingId);
    const isBindingEdit =
        editingId !== null &&
        failedEditId !== editingId &&
        (isLoadingEdit || boundEditId !== editingId || readyEditId !== editingId);
    const handleEditBindingsResult = useCallback(
        (result: 'ready' | 'error') => {
            if (editingId === null) {
                return;
            }
            if (result === 'ready') {
                setReadyEditId(editingId);
                setFailedEditId(null);
                return;
            }
            setFailedEditId(editingId);
            toast.error('Some HR authorization details could not be loaded');
        },
        [editingId]
    );
    const getSearchParam = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
    const searchParams = {
        page: Number(getSearchParam(resolvedSearchParams.page)) || undefined,
        page_size: Number(getSearchParam(resolvedSearchParams.page_size)) || undefined,
        search_query: getSearchParam(resolvedSearchParams.search_query),
        search_column: getSearchParam(resolvedSearchParams.search_column),
        search_columns: getSearchParam(resolvedSearchParams.search_columns),
        sort_column: getSearchParam(resolvedSearchParams.sort_column),
        sort_direction: getSearchParam(resolvedSearchParams.sort_direction),
        MI_Id: Number(getSearchParam(resolvedSearchParams.MI_Id)) || undefined
    };
    const { data: response, isLoading, error } = useHRAuthorization(searchParams);

    useEffect(() => {
        setAuthorisations(Array.isArray(response?.data) ? response.data : []);
    }, [response]);

    const {
        reset,
        setValue,
        watch,
        formState: { isSubmitting }
    } = useForm<HRAuthorisationForm>({
        mode: 'onChange',
        defaultValues: {
            group: '',
            department: '',
            designationType: '',
            gradeType: '',
            activities: [],
            email: '',
            emailCC: '',
            orderBy: '',
            approvedBy: '',
            finalAuthority: false
        }
    });
    const watchedActivities = watch('activities');

    useEffect(() => {
        if (editingId === null || isLoadingEdit) {
            return;
        }
        if (editError) {
            setFailedEditId(editingId);
            toast.error(editError.message || 'Failed to load HR authorization details');
            return;
        }
        if (!editResponse?.success) {
            setFailedEditId(editingId);
            toast.error(editResponse?.message || 'Failed to load HR authorization details');
            return;
        }

        const details = Array.isArray(editResponse.data) ? editResponse.data[0] : undefined;
        if (!details) {
            setFailedEditId(editingId);
            toast.error('No HR authorization details found');
            return;
        }

        const groupId = details.HRMGT_Id ?? details.hrmgT_Id;
        const departmentId = details.HRMD_Id ?? details.hrmD_Id;
        const designationId = details.HRMDES_Id ?? details.hrmdeS_Id;
        const gradeId = details.HRMG_Id ?? details.hrmG_Id;
        const activity = details.HRPA_TypeFlag ?? details.hrpA_TypeFlag;
        const emailTo = details.HRLP_EmailTo ?? details.hrlP_EmailTo;
        const emailCC = details.HRLP_EmailCC ?? details.hrlP_EmailCC;
        const approvalLevel = details.HRPAON_SanctionLevelNo ?? details.hrpaoN_SanctionLevelNo;
        const approvedById = details.IVRMUL_Id ?? details.ivrmuL_Id ?? details.IVRMSTAUL_Id ?? details.ivrmstauL_Id;
        const finalAuthority = details.HRPAON_FinalFlg ?? details.hrpaoN_FinalFlg;
        const processId = details.HRPA_Id ?? details.hrpA_Id;

        if (
            processId == null ||
            processId <= 0 ||
            groupId == null ||
            groupId <= 0 ||
            departmentId == null ||
            departmentId <= 0 ||
            designationId == null ||
            designationId <= 0 ||
            gradeId == null ||
            gradeId <= 0 ||
            !activity ||
            approvalLevel == null ||
            approvalLevel <= 0 ||
            approvedById == null ||
            approvedById <= 0 ||
            typeof finalAuthority !== 'boolean'
        ) {
            setFailedEditId(editingId);
            toast.error('HR authorization details are incomplete');
            return;
        }

        setEditingProcessId(processId);
        reset({
            group: String(groupId),
            department: String(departmentId),
            designationType: String(designationId),
            gradeType: String(gradeId),
            activities: activity ? [activity] : [],
            email: emailTo || '',
            emailCC: emailCC || '',
            orderBy: String(approvalLevel),
            approvedBy: String(approvedById),
            finalAuthority
        });
        setBoundEditId(editingId);
        setFailedEditId(null);
    }, [editingId, editError, editResponse, isLoadingEdit, reset]);

    const handleAddToCart = (item: CartItemInput) => {
        if (
            !item.groupId ||
            !item.departmentId ||
            !item.designationId ||
            !item.gradeId ||
            item.activities.length === 0 ||
            !item.approvedEmployeeId ||
            !item.approvedLevel
        ) {
            toast.error('Please fill in all required fields');
            return;
        }

        const existingItem = cartItems[0];
        if (
            existingItem &&
            (existingItem.groupId !== item.groupId ||
                existingItem.departmentId !== item.departmentId ||
                existingItem.designationId !== item.designationId ||
                existingItem.gradeId !== item.gradeId ||
                existingItem.emailTo !== item.emailTo ||
                existingItem.emailCC !== item.emailCC)
        ) {
            toast.error('Cart entries must use the same group, department, designation, grade, and email settings');
            return;
        }

        const nextItems = [...cartItems];
        let addedCount = 0;
        let duplicateLevelFound = false;
        let duplicateEmployeeFound = false;

        item.activities.forEach((activity) => {
            const sameActivity = (cartItem: CartItem) =>
                cartItem.activities.some((existingActivity) => existingActivity.id === activity.id);

            if (nextItems.some((cartItem) => cartItem.approvedLevel === item.approvedLevel && sameActivity(cartItem))) {
                duplicateLevelFound = true;
                return;
            }

            if (
                nextItems.some(
                    (cartItem) => cartItem.approvedEmployeeId === item.approvedEmployeeId && sameActivity(cartItem)
                )
            ) {
                duplicateEmployeeFound = true;
                return;
            }

            nextItems.push({
                ...item,
                activities: [activity],
                id: nextCartItemId.current++
            });
            addedCount++;
        });

        if (nextItems.length !== cartItems.length) {
            setCartItems(nextItems);
            reset({
                group: String(item.groupId),
                department: String(item.departmentId),
                designationType: String(item.designationId),
                gradeType: String(item.gradeId),
                activities: [],
                email: item.emailTo,
                emailCC: item.emailCC,
                orderBy: '',
                approvedBy: '',
                finalAuthority: false
            });
        }

        if (duplicateLevelFound) {
            toast.error('Sanction Level Order Already Added');
        }
        if (duplicateEmployeeFound) {
            toast.error('Approval Person Already Added');
        }
        if (addedCount > 0) {
            toast.success('Added to cart');
        }
    };
    const handleRemoveFromCart = (id: number) => {
        setCartItems((prev) => prev.filter((item) => item.id !== id));
        toast.success('Removed from cart');
    };
    const submitCart = () => {
        const firstItem = cartItems[0];
        const payload = {
            HRPA_Id: editingId === null ? 0 : editingProcessId,
            HRPAON_Id: editingId ?? 0,
            HRMD_Id: firstItem.departmentId,
            HRMDES_Id: firstItem.designationId,
            HRMG_Id: firstItem.gradeId,
            HRMGT_Id: firstItem.groupId,
            HRLP_EmailTo: firstItem.emailTo,
            HRLP_EmailCC: firstItem.emailCC,
            approvaluser_array: cartItems.flatMap((item) =>
                item.activities.map((activity) => ({
                    ApprovalEmpName: item.approvedPerson,
                    hR_PR_NAME: activity.name,
                    hR_PR_ID: activity.id,
                    Approval_HRME_Id: item.approvedEmployeeId,
                    ApprovalLevelNo: item.approvedLevel,
                    ApprovalFinalFlag: item.finalFlag
                }))
            )
        };

        saveAuthorization(payload, {
            onSuccess: () => {
                setCartItems([]);
                handleFormClose();
            }
        });
    };
    const handleSaveCart = () => {
        if (cartItems.length === 0) {
            toast.error('Cart is empty');
            return;
        }
        const hasFinalApproval = cartItems.some((item) => item.finalFlag);
        if (!hasFinalApproval && editingId === null) {
            setIsFinalApprovalDialogOpen(true);
            return;
        }
        submitCart();
    };
    const handleCancelCart = () => {
        setCartItems([]);
        toast.info('Cart cleared');
    };
    const handleActivityChange = (activity: string, checked: boolean) => {
        const currentActivities = watchedActivities || [];
        if (checked) {
            setValue('activities', [...currentActivities, activity]);
        } else {
            setValue(
                'activities',
                currentActivities.filter((a) => a !== activity)
            );
        }
    };
    const handleEdit = (auth: HRAuthorisation) => {
        setEditingId(auth.hrpaoN_Id);
        setEditingProcessId(0);
        setBoundEditId(null);
        setReadyEditId(null);
        setFailedEditId(null);
        setCartItems([]);
        reset({
            group: '',
            department: '',
            designationType: '',
            gradeType: '',
            activities: [],
            email: '',
            emailCC: '',
            orderBy: '',
            approvedBy: '',
            finalAuthority: false
        });
        setIsFormOpen(true);
    };
    const handleDelete = (hrpA_Id: number, hrpaoN_Id: number) => {
        setDeleteTarget({ hrpA_Id, hrpaoN_Id });
        setIsDeleteDialogOpen(true);
    };
    const handleConfirmDelete = (event: MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
        if (!deleteTarget || isDeletingAuthorization) {
            return;
        }

        deleteAuthorization(deleteTarget, {
            onSuccess: () => {
                setAuthorisations((prev) => prev.filter((auth) => auth.hrpaoN_Id !== deleteTarget.hrpaoN_Id));
                setDeleteTarget(null);
                setIsDeleteDialogOpen(false);
            }
        });
    };
    const handleAddClick = () => {
        setIsFormOpen(true);
        setEditingId(null);
        setEditingProcessId(0);
        setBoundEditId(null);
        setReadyEditId(null);
        setFailedEditId(null);
        reset({
            activities: [],
            finalAuthority: false
        });
        // Scroll to form after state update
        setTimeout(() => {
            formRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'end'
            });
        }, 100);
    };
    const handleFormClose = () => {
        setIsFormOpen(false);
        setEditingId(null);
        setEditingProcessId(0);
        setBoundEditId(null);
        setReadyEditId(null);
        setFailedEditId(null);
        reset({
            activities: [],
            finalAuthority: false
        });
    };
    return (
        <div className='min-h-screen'>
            <div className='container space-y-4 p-1'>
                {/* Header */}
                <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
                    <div className='space-y-1'>
                        <Heading
                            title='HR Authorisation Management'
                            description='Configure HR authorisation rules and approval workflows'
                        />
                    </div>
                    <div className='flex flex-col gap-2 sm:flex-row sm:items-center'>
                        <Button
                            type='button'
                            onClick={handleAddClick}
                            size='lg'
                            className='w-fit shadow-md transition-all duration-200 hover:scale-105 hover:shadow-lg'>
                            <Plus className='h-4 w-4' />
                            Add HR Authorisation
                        </Button>
                    </div>
                </div>
                {/* Data Table Section - Always visible */}
                <CollapsibleSection
                    title='HR Authorisation Data'
                    description='View, search, and manage all HR authorisation rules in the system'
                    defaultOpen={true}
                    variant='default'
                    size='lg'
                    className='shadow-lg transition-shadow duration-300 hover:shadow-xl'
                    headerClassName=''>
                    <HRAuthorisationTable
                        authorisations={authorisations}
                        totalItems={response?.total ?? authorisations.length}
                        isLoading={isLoading}
                        error={error}
                        success={response?.success !== false}
                        errorMessage={response?.message}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                    />
                </CollapsibleSection>
                {/* Add Form Section - Conditionally Rendered */}
                {isFormOpen && (
                    <div ref={formRef} className='slide-in-from-top-4 animate-in duration-300'>
                        <CollapsibleSection
                            title={editingId ? 'Update HR Authorisation' : 'Add New HR Authorisation'}
                            description='Configure HR authorisation rules for different groups and activities'
                            defaultOpen={true}
                            variant='outline'
                            size='md'
                            className='shadow-lg'
                            headerClassName=''>
                            <div className='relative'>
                                <Button
                                    onClick={handleFormClose}
                                    variant='ghost'
                                    size='sm'
                                    className='-top-[4rem] absolute right-12 w-fit border p-2 shadow-md hover:bg-destructive/10'>
                                    <X className='h-4 w-4 text-destructive' /> Close
                                </Button>
                                {isBindingEdit && (
                                    <output
                                        className='flex items-center justify-center gap-2 py-12 text-muted-foreground'
                                        aria-live='polite'>
                                        <Loader2 className='h-5 w-5 animate-spin' aria-hidden='true' />
                                        Loading authorization details...
                                    </output>
                                )}
                                <div className={isBindingEdit ? 'hidden' : undefined}>
                                    <HRAuthorisationForm
                                        onSubmit={handleAddToCart}
                                        onCancel={handleFormClose}
                                        formData={watch()}
                                        setValue={setValue}
                                        watchedActivities={watchedActivities}
                                        handleActivityChange={handleActivityChange}
                                        isEditing={editingId !== null}
                                        isEditDataBound={boundEditId === editingId && editingId !== null}
                                        onEditBindingsResult={handleEditBindingsResult}
                                        errors={{}}
                                        isSubmitting={isSubmitting}
                                    />
                                </div>
                            </div>
                        </CollapsibleSection>
                    </div>
                )}
                <AlertDialog open={isFinalApprovalDialogOpen} onOpenChange={setIsFinalApprovalDialogOpen}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Final Approval User Not Mapped</AlertDialogTitle>
                            <AlertDialogDescription>
                                Final Approval User Not Mapped For This Details. Do you want continue?
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={submitCart}>Continue</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
                <AlertDialog
                    open={isDeleteDialogOpen}
                    onOpenChange={(open) => {
                        if (!isDeletingAuthorization) {
                            setIsDeleteDialogOpen(open);
                            if (!open) {
                                setDeleteTarget(null);
                            }
                        }
                    }}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Delete HR Authorisation?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This action cannot be undone. Are you sure you want to delete this HR authorisation?
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel disabled={isDeletingAuthorization}>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={handleConfirmDelete} disabled={isDeletingAuthorization}>
                                {isDeletingAuthorization ? (
                                    <>
                                        <Loader2 className='mr-2 h-4 w-4 animate-spin' aria-hidden='true' />
                                        Deleting...
                                    </>
                                ) : (
                                    'Delete'
                                )}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
                {/* Cart Details Section - Only show when there are items */}
                {cartItems.length > 0 && (
                    <CollapsibleSection
                        title='CART DETAILS'
                        description='Review items before saving'
                        defaultOpen={true}
                        variant='outline'
                        size='lg'
                        className='shadow-lg'>
                        <div className='space-y-4'>
                            <div className='overflow-x-auto'>
                                <table className='w-full border-collapse'>
                                    <thead>
                                        <tr className='border-b'>
                                            <th className='p-2 text-left'>Sl.No</th>
                                            <th className='p-2 text-left'>Activities</th>
                                            <th className='p-2 text-left'>Approved Person</th>
                                            <th className='p-2 text-left'>Approved Level</th>
                                            <th className='p-2 text-left'>Final Flag</th>
                                            <th className='p-2 text-left'>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {cartItems.map((item, index) => (
                                            <tr key={item.id} className='border-b'>
                                                <td className='p-2'>{index + 1}</td>
                                                <td className='p-2'>{item.activities.map((activity) => activity.name).join(', ')}</td>
                                                <td className='p-2'>{item.approvedPerson}</td>
                                                <td className='p-2'>{item.approvedLevel}</td>
                                                <td className='p-2'>
                                                    <Badge variant={item.finalFlag ? 'success' : 'secondary'}>
                                                        {item.finalFlag ? '✓' : '✗'}
                                                    </Badge>
                                                </td>
                                                <td className='p-2'>
                                                    <Button
                                                        variant='ghost'
                                                        size='sm'
                                                        onClick={() => handleRemoveFromCart(item.id)}
                                                        className='text-red-600 hover:text-red-700'>
                                                        <Trash2 className='h-4 w-4' />
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <div className='flex gap-3 border-t pt-4'>
                                <Button
                                    type='button'
                                    onClick={handleSaveCart}
                                    disabled={isSavingAuthorization}
                                    className='bg-blue-600 hover:bg-blue-700'>
                                    <Save className='mr-2 h-4 w-4' />
                                    {isSavingAuthorization ? 'SAVING...' : 'SAVE'}
                                </Button>
                                <Button type='button' variant='destructive' onClick={handleCancelCart}>
                                    <X className='mr-2 h-4 w-4' />
                                    CANCEL
                                </Button>
                            </div>
                        </div>
                    </CollapsibleSection>
                )}
            </div>
        </div>
    );
}
interface HRAuthorisationFormProps {
    onSubmit: (item: CartItemInput) => void;
    onCancel: () => void;
    formData: HRAuthorisationForm;
    setValue: any;
    watchedActivities: string[];
    handleActivityChange: (activity: string, checked: boolean) => void;
    isEditing: boolean;
    isEditDataBound: boolean;
    onEditBindingsResult: (result: 'ready' | 'error') => void;
    errors: any;
    isSubmitting: boolean;
}
interface DropdownOption {
    id: string;
    label: string;
}

function getDropdownOptions(
    response: unknown,
    idKeys: string[],
    labelKeys: string[],
    nestedKey?: string
): DropdownOption[] {
    const responseRecord = asRecord(response);
    let data: unknown = Array.isArray(response) ? response : responseRecord?.data;
    const dataRecord = asRecord(data);

    if (nestedKey && dataRecord) {
        data = dataRecord[nestedKey];
    }

    if (!Array.isArray(data)) {
        return [];
    }

    return data.flatMap((item): DropdownOption[] => {
        const record = asRecord(item);
        if (!record) {
            return [];
        }

        const id = idKeys
            .map((key) => record[key])
            .find((value) => (typeof value === 'string' || typeof value === 'number') && String(value).trim() !== '');
        if (id === undefined || id === null || !Number.isFinite(Number(id)) || Number(id) <= 0) {
            return [];
        }

        const label = labelKeys
            .map((key) => record[key])
            .find((value) => typeof value === 'string' && value.trim() !== '');

        return [{ id: String(id), label: typeof label === 'string' ? label : String(id) }];
    });
}

function asRecord(value: unknown): Record<string, unknown> | null {
    return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null;
}

function getSelectedId(value: string): number | undefined {
    const id = Number(value);
    return Number.isFinite(id) && id > 0 ? id : undefined;
}

function hasFailedResponse(response: unknown): boolean {
    return asRecord(response)?.success === false;
}

interface HRAuthorisationTableProps {
    authorisations: HRAuthorisation[];
    totalItems: number;
    isLoading: boolean;
    error: Error | null;
    success: boolean;
    errorMessage?: string;
    onEdit: (auth: HRAuthorisation) => void;
    onDelete: (hrpA_Id: number, hrpaoN_Id: number) => void;
}
function HRAuthorisationForm({
    onSubmit,
    onCancel,
    formData,
    setValue,
    watchedActivities,
    handleActivityChange,
    isEditing,
    isEditDataBound,
    onEditBindingsResult,
    errors,
    isSubmitting
}: HRAuthorisationFormProps) {
    const {data: hr_processPrivilagesResponse, isLoading: isLoadingProcessPrivilages, isError: isProcessPrivilagesError} = useProcessPrivilages();
    const { data: groupTypesResponse, isLoading: isLoadingGroupTypes, isError: isGroupTypesError } = useReportGroupTypes();
    const { data: gradesResponse, isLoading: isLoadingGrades, isError: isGradesError } = useGradeDropdown();

    const groupTypeOptions = getDropdownOptions(groupTypesResponse, ['key', 'hrmgT_Id', 'id'], [
        'value',
        'hrmgT_EmployeeGroupType',
        'name'
    ]);
    const gradeOptions = getDropdownOptions(gradesResponse, ['key', 'hrmG_Id', 'HRMG_Id', 'id'], [
        'value',
        'hrmG_GradeName',
        'HRMG_GradeName',
        'gradeName',
        'name'
    ]);

    const selectedGroupId = getSelectedId(formData.group);
    const selectedDepartmentId = getSelectedId(formData.department);
    const selectedDesignationId = getSelectedId(formData.designationType);
    const groupTypeIds = useMemo(() => (selectedGroupId ? [selectedGroupId] : []), [selectedGroupId]);
    const departmentIds = useMemo(() => (selectedDepartmentId ? [selectedDepartmentId] : []), [selectedDepartmentId]);

    const {
        data: departmentsResponse,
        isLoading: isLoadingDepartments,
        isError: isDepartmentsError
    } = useReportDepartments(groupTypeIds.join(','));
    const {
        data: designationsResponse,
        isLoading: isLoadingDesignations,
        isError: isDesignationsError
    } = useReportDesignations(groupTypeIds.join(','), departmentIds.join(','));
    const { data: staffResponse, isLoading: isLoadingStaff, isError: isStaffError } = useStaffDetails();
    const departmentOptions = getDropdownOptions(
        departmentsResponse,
        ['key', 'hrmD_Id', 'HRMD_Id', 'departmentId', 'id'],
        ['value', 'hrmD_DepartmentName', 'HRMD_DepartmentName', 'departmentName', 'name']
    );
    const designationOptions = getDropdownOptions(
        designationsResponse,
        ['key', 'hrmdeS_Id', 'HRMDES_Id', 'designationId', 'id'],
        ['value', 'hrmdeS_DesignationName', 'HRMDES_DesignationName', 'designationName', 'name']
    );
    const employeeOptions = getDropdownOptions(
        staffResponse,
        ['id'],
        ['userName']
    );

    const activityOptions = getDropdownOptions(
        hr_processPrivilagesResponse,
        ['hR_PR_ID', 'HR_PR_ID'],
        ['hR_PR_NAME', 'HR_PR_NAME']
    );
    const hasEditFormValues = Boolean(
        formData.group &&
            formData.department &&
            formData.designationType &&
            formData.gradeType &&
            formData.orderBy &&
            formData.approvedBy &&
            formData.activities.length > 0
    );
    const isLoadingEditOptions =
        isLoadingProcessPrivilages ||
        isLoadingGroupTypes ||
        isLoadingGrades ||
        isLoadingDepartments ||
        isLoadingDesignations ||
        isLoadingStaff;
    const hasEditOptionsError =
        isProcessPrivilagesError ||
        isGroupTypesError ||
        isGradesError ||
        isDepartmentsError ||
        isDesignationsError ||
        isStaffError ||
        hasFailedResponse(hr_processPrivilagesResponse) ||
        hasFailedResponse(groupTypesResponse) ||
        hasFailedResponse(gradesResponse) ||
        hasFailedResponse(departmentsResponse) ||
        hasFailedResponse(designationsResponse) ||
        hasFailedResponse(staffResponse);
    const hasAllEditOptions =
        groupTypeOptions.some((option) => option.id === formData.group) &&
        departmentOptions.some((option) => option.id === formData.department) &&
        designationOptions.some((option) => option.id === formData.designationType) &&
        gradeOptions.some((option) => option.id === formData.gradeType) &&
        employeeOptions.some((option) => option.id === formData.approvedBy) &&
        formData.activities.every((activity) => activityOptions.some((option) => option.label === activity));

    useEffect(() => {
        if (!isEditing || !isEditDataBound || !hasEditFormValues) {
            return;
        }
        if (hasEditOptionsError) {
            onEditBindingsResult('error');
            return;
        }
        if (isLoadingEditOptions) {
            return;
        }

        onEditBindingsResult(hasAllEditOptions ? 'ready' : 'error');
    }, [
        formData.activities.join('|'),
        formData.approvedBy,
        formData.department,
        formData.designationType,
        formData.gradeType,
        formData.group,
        formData.orderBy,
        hasAllEditOptions,
        hasEditFormValues,
        hasEditOptionsError,
        isEditDataBound,
        isEditing,
        isLoadingEditOptions,
        onEditBindingsResult
    ]);

    return (
        <div className='max-w-full space-y-6'>
            <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
                {/* Left Column */}
                <div className='space-y-4'>
                    <div className='space-y-2'>
                        <span className='font-medium text-sm'>
                            Select Group :<span className='text-red-500'>*</span>
                        </span>
                        <Select
                            value={formData.group || ''}
                            onValueChange={(value) => {
                                setValue('group', value);
                                setValue('department', '');
                                setValue('designationType', '');
                                setValue('approvedBy', '');
                            }}>
                            <SelectTrigger>
                                <SelectValue placeholder='--Select--' />
                            </SelectTrigger>
                            <SelectContent>
                                {isLoadingGroupTypes ? (
                                    <SelectItem value='__loading_groups__' disabled>
                                        Loading group types...
                                    </SelectItem>
                                ) : isGroupTypesError || hasFailedResponse(groupTypesResponse) ? (
                                    <SelectItem value='__failed_groups__' disabled>
                                        Failed to load group types
                                    </SelectItem>
                                ) : groupTypeOptions.length === 0 ? (
                                    <SelectItem value='__no_groups__' disabled>
                                        No group types available
                                    </SelectItem>
                                ) : (
                                    groupTypeOptions.map((option) => (
                                        <SelectItem key={option.id} value={option.id}>
                                            {option.label}
                                        </SelectItem>
                                    ))
                                )}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className='space-y-2'>
                        <span className='font-medium text-sm'>
                            Department :<span className='text-red-500'>*</span>
                        </span>
                        <Select
                            value={formData.department || ''}
                            disabled={!selectedGroupId || isLoadingDepartments}
                            onValueChange={(value) => {
                                setValue('department', value);
                                setValue('designationType', '');
                                setValue('approvedBy', '');
                            }}>
                            <SelectTrigger>
                                <SelectValue placeholder='--Select--' />
                            </SelectTrigger>
                            <SelectContent>
                                {isLoadingDepartments ? (
                                    <SelectItem value='__loading_departments__' disabled>
                                        Loading departments...
                                    </SelectItem>
                                ) : !selectedGroupId ? (
                                    <SelectItem value='__select_group__' disabled>
                                        Please select a group first
                                    </SelectItem>
                                ) : isDepartmentsError || hasFailedResponse(departmentsResponse) ? (
                                    <SelectItem value='__failed_departments__' disabled>
                                        Failed to load departments
                                    </SelectItem>
                                ) : departmentOptions.length === 0 ? (
                                    <SelectItem value='__no_departments__' disabled>
                                        No departments available
                                    </SelectItem>
                                ) : (
                                    departmentOptions.map((option) => (
                                        <SelectItem key={option.id} value={option.id}>
                                            {option.label}
                                        </SelectItem>
                                    ))
                                )}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className='space-y-2'>
                        <span className='font-medium text-sm'>
                            Designation Type :<span className='text-red-500'>*</span>
                        </span>
                        <Select
                            value={formData.designationType || ''}
                            disabled={!selectedDepartmentId || isLoadingDesignations}
                            onValueChange={(value) => {
                                setValue('designationType', value);
                                setValue('approvedBy', '');
                            }}>
                            <SelectTrigger>
                                <SelectValue placeholder='--Select--' />
                            </SelectTrigger>
                            <SelectContent>
                                {isLoadingDesignations ? (
                                    <SelectItem value='__loading_designations__' disabled>
                                        Loading designations...
                                    </SelectItem>
                                ) : !selectedDepartmentId ? (
                                    <SelectItem value='__select_department__' disabled>
                                        Please select a department first
                                    </SelectItem>
                                ) : isDesignationsError || hasFailedResponse(designationsResponse) ? (
                                    <SelectItem value='__failed_designations__' disabled>
                                        Failed to load designations
                                    </SelectItem>
                                ) : designationOptions.length === 0 ? (
                                    <SelectItem value='__no_designations__' disabled>
                                        No designations available
                                    </SelectItem>
                                ) : (
                                    designationOptions.map((option) => (
                                        <SelectItem key={option.id} value={option.id}>
                                            {option.label}
                                        </SelectItem>
                                    ))
                                )}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className='space-y-2'>
                        <span className='font-medium text-sm'>
                            Grade Type :<span className='text-red-500'>*</span>
                        </span>
                        <Select value={formData.gradeType || ''} onValueChange={(value) => setValue('gradeType', value)}>
                            <SelectTrigger>
                                <SelectValue placeholder='--Select--' />
                            </SelectTrigger>
                            <SelectContent>
                                {isLoadingGrades ? (
                                    <SelectItem value='__loading_grades__' disabled>
                                        Loading grades...
                                    </SelectItem>
                                ) : isGradesError || hasFailedResponse(gradesResponse) ? (
                                    <SelectItem value='__failed_grades__' disabled>
                                        Failed to load grades
                                    </SelectItem>
                                ) : gradeOptions.length === 0 ? (
                                    <SelectItem value='__no_grades__' disabled>
                                        No grades available
                                    </SelectItem>
                                ) : (
                                    gradeOptions.map((option) => (
                                        <SelectItem key={option.id} value={option.id}>
                                            {option.label}
                                        </SelectItem>
                                    ))
                                )}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className='space-y-2'>
                        <span className='font-medium text-sm'>
                            Activities :<span className='text-red-500'>*</span>
                        </span>
                        <div className='max-h-32 space-y-1 overflow-y-auto rounded-md border p-2'>
                            {isLoadingProcessPrivilages ? (
                                <span className='text-muted-foreground text-sm'>Loading privileges...</span>
                            ) : isProcessPrivilagesError || hasFailedResponse(hr_processPrivilagesResponse) ? (
                                <span className='text-destructive text-sm'>Failed to load privileges</span>
                            ) : activityOptions.length === 0 ? (
                                <span className='text-muted-foreground text-sm'>No privileges available</span>
                            ) : (
                                activityOptions.map((activity) => (
                                    <div key={activity.id} className='flex items-center space-x-2'>
                                        <Checkbox
                                            id={`privilege-${activity.id}`}
                                            checked={watchedActivities?.includes(activity.label) || false}
                                            disabled={isEditing}
                                            onCheckedChange={(checked) => handleActivityChange(activity.label, checked as boolean)}
                                        />
                                        <label htmlFor={`privilege-${activity.id}`} className='text-sm'>
                                            {activity.label}
                                        </label>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
                {/* Right Column */}
                <div className='space-y-4'>
                    <InputText
                        label='Email'
                        id='email'
                        placeholder='Enter Email'
                        value={formData.email ?? ''}
                        onChange={(e) => setValue('email', e.target.value)}
                        error={errors.email?.message}
                    />
                    <InputText
                        label='Email CC'
                        id='emailCC'
                        placeholder='Enter Email CC'
                        value={formData.emailCC ?? ''}
                        onChange={(e) => setValue('emailCC', e.target.value)}
                        error={errors.emailCC?.message}
                    />
                    <div className='space-y-2'>
                        <span className='font-medium text-sm'>
                            Orderby :<span className='text-red-500'>*</span>
                        </span>
                        <Select value={formData.orderBy || ''} onValueChange={(value) => setValue('orderBy', value)}>
                            <SelectTrigger>
                                <SelectValue placeholder='--Select--' />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value='1'>1</SelectItem>
                                <SelectItem value='2'>2</SelectItem>
                                <SelectItem value='3'>3</SelectItem>
                                <SelectItem value='4'>4</SelectItem>
                                <SelectItem value='5'>5</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className='space-y-2'>
                        <span className='font-medium text-sm'>
                            Approved by :<span className='text-red-500'>*</span>
                        </span>
                        <Select
                            value={formData.approvedBy || ''}
                            disabled={isLoadingStaff}
                            onValueChange={(value) => setValue('approvedBy', value)}>
                            <SelectTrigger>
                                <SelectValue placeholder='--Select--' />
                            </SelectTrigger>
                            <SelectContent>
                                {isLoadingStaff ? (
                                    <SelectItem value='__loading_employees__' disabled>
                                        Loading employees...
                                    </SelectItem>
                                ) : isStaffError || hasFailedResponse(staffResponse) ? (
                                    <SelectItem value='__failed_employees__' disabled>
                                        Failed to load employees
                                    </SelectItem>
                                ) : employeeOptions.length === 0 ? (
                                    <SelectItem value='__no_employees__' disabled>
                                        No employees available
                                    </SelectItem>
                                ) : (
                                    employeeOptions.map((option) => (
                                        <SelectItem key={option.id} value={option.id}>
                                            {option.label}
                                        </SelectItem>
                                    ))
                                )}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className='flex items-center space-x-2 pt-2'>
                        <Checkbox
                            id='finalAuthority'
                            checked={formData.finalAuthority}
                            onCheckedChange={(checked) => setValue('finalAuthority', checked)}
                        />
                        <label htmlFor='finalAuthority' className='font-medium text-sm'>
                            Final Authority
                        </label>
                    </div>
                </div>
            </div>
            {/* Action Buttons */}
            <div className='flex gap-3 border-t pt-4 justify-center'>
                <Button
                    type='button'
                    onClick={() =>
                        onSubmit({
                            groupId: selectedGroupId ?? 0,
                            departmentId: selectedDepartmentId ?? 0,
                            designationId: selectedDesignationId ?? 0,
                            gradeId: getSelectedId(formData.gradeType) ?? 0,
                            emailTo: formData.email || '',
                            emailCC: formData.emailCC || '',
                            activities: activityOptions
                                .filter((activity) => formData.activities.includes(activity.label))
                                .map((activity) => ({ id: Number(activity.id), name: activity.label })),
                            approvedEmployeeId: Number(formData.approvedBy),
                            approvedPerson: employeeOptions.find((option) => option.id === formData.approvedBy)?.label || '',
                            approvedLevel: Number(formData.orderBy),
                            finalFlag: !!formData.finalAuthority
                        })
                    }
                    disabled={isSubmitting}
                    className='bg-blue-600 hover:bg-blue-700 w-fit'>
                    <Plus className='mr-2 h-4 w-4' />
                    ADD TO CART
                </Button>
                <Button
                    type='button'
                    variant='outline'
                    onClick={onCancel}
                    disabled={isSubmitting}
                    className='w-fit transition-all duration-200 hover:scale-105'>
                    Cancel
                </Button>
            </div>
        </div>
    );
}
function HRAuthorisationTable({
    authorisations,
    totalItems,
    isLoading,
    error,
    success,
    errorMessage,
    onEdit,
    onDelete
}: HRAuthorisationTableProps) {
    const authColumns = getHRAuthorisationColumns(onEdit, onDelete);

    return (
        <div >
            <GenericDataTable
                isLoading={isLoading}
                error={error}
                success={success}
                errorMessage={errorMessage}
                columns={authColumns}
                data={authorisations}
                totalItems={totalItems}
                showViewOptions={false}
                columnPinning={{ right: ['actions'] }}
                getRowId={(row) => String(row.hrpaoN_Id)}
            />
        </div>
    );
}
