'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    deleteInstitutionRolePrivileges,
    getInstitutionRolePrivileges,
    getPageList,
    saveInstitutionRolePrivileges
} from '@/server/super-admin/configuration-setting/institution-module-page';
import type { InstitutionRolePrivilegeDTO, PageDTO } from '@/types/super-admin/configuration-setting/institution-module-page';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import DeleteGrid from './_components/delete-grid';
import PageListGrid from './_components/page-list-grid';
import PrivilegeGrid from './_components/privilege-grid';
import SavedGrid from './_components/saved-grid';
import SelectionForm from './_components/selection-form';

const formSchema = z.object({
    institution: z.string().min(1, 'Select institute'),
    module: z.string().min(1, 'Select module'),
    roleid: z.string().min(1, 'Select Role name')
});

type FormValues = z.infer<typeof formSchema>;

export default function InstitutionModulePage() {
    const methods = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            institution: '',
            module: '',
            roleid: ''
        }
    });

    const [gridData, setGridData] = useState<InstitutionRolePrivilegeDTO[]>([]);
    const [pageListData, setPageListData] = useState<PageDTO[]>([]);
    const [cartData, setCartData] = useState<PageDTO[]>([]);
    const [deleteCartData, setDeleteCartData] = useState<InstitutionRolePrivilegeDTO[]>([]);
    const [activeRequests, setActiveRequests] = useState(0);
    const selectedModule = methods.watch('module');

    const withLoading = useCallback(async <T,>(request: () => Promise<T>): Promise<T> => {
        setActiveRequests((count) => count + 1);
        try {
            return await request();
        } finally {
            setActiveRequests((count) => count - 1);
        }
    }, []);

    const refreshSavedGrid = useCallback(async (failureMessage = 'Failed to refresh saved pages') => {
        try {
            const response = await withLoading(() => getInstitutionRolePrivileges());
            if (response.success && response.data?.institutionRolePrivilegesList) {
                setGridData(response.data.institutionRolePrivilegesList);
            } else {
                toast.error(response.message || failureMessage);
            }
        } catch {
            toast.error(failureMessage);
        }
    }, [withLoading]);

    // ... (existing handleAddToCart, etc)

    const handleSavedGridSelection = (selectedItems: InstitutionRolePrivilegeDTO[]) => {
        setDeleteCartData(selectedItems);
    };

    const handleDelete = async (itemsToDelete: InstitutionRolePrivilegeDTO[]) => {
        console.log('Deleting items:', itemsToDelete);

        const payload = {
            PrivilegeData: itemsToDelete.map((item) => ({
                IVRMIRP_Id: item.ivrmirP_Id
            }))
        };
        console.log('Delete Payload:', JSON.stringify(payload, null, 2));

        const result = await withLoading(() => deleteInstitutionRolePrivileges(payload));
        if (result.success) {
            toast.success(result.message);
            window.setTimeout(() => window.location.reload(), 100);
        } else {
            toast.error(result.message);
        }
    };

    const handleCancelDelete = () => {
        setDeleteCartData([]);
        // Ideally should also clear selection in SavedGrid, but SavedGrid controls its own state currently.
        // For a perfect sync, SavedGrid selection state should be lifted up, but for now this hides the grid.
    };

    const handlePageSelectionChange = (item: PageDTO, checked: boolean) => {
        setCartData((currentCart) => {
            if (!checked) {
                return currentCart.filter((page) => page.ivrmP_Id !== item.ivrmP_Id);
            }

            if (currentCart.some((page) => page.ivrmP_Id === item.ivrmP_Id)) {
                return currentCart;
            }

            return [
                ...currentCart,
                {
                    ...item,
                    checked: true,
                    ivrmrP_AddFlag: false,
                    ivrmrP_DeleteFlag: false,
                    ivrmrP_UpdateFlag: false,
                    ivrmrP_ProcessFlag: false,
                    ivrmrP_ReportFlag: false,
                    ivrmrP_SearchFlag: false
                }
            ];
        });
    };

    const handleCartUpdate = (updatedCart: PageDTO[]) => {
        setCartData(updatedCart);
    };

    const handleSave = async (dataToSave: PageDTO[]) => {
        console.log('Saving Mapping:', dataToSave);
        const formValues = methods.getValues();

        if (!formValues.institution || !formValues.module || !formValues.roleid) {
            toast.error('Please select Institution, Module and Role');
            return;
        }

        const payload = {
            ivrmirP_Id: 0,
            ivrmrT_Id: Number(formValues.roleid),
            ivrmimP_Id: 0,
            mI_Id: Number(formValues.institution),
            ivrmM_Id: Number(formValues.module),
            roleId: Number(formValues.roleid),
            // Mapping cart data to savetmpdata with expected keys
            savetmpdata: dataToSave.map((item) => ({
                ivrmP_Id: item.ivrmP_Id,
                ivrmirP_AddFlag: item.ivrmrP_AddFlag || false,
                ivrmirP_UpdateFlag: item.ivrmrP_UpdateFlag || false,
                ivrmirP_DeleteFlag: item.ivrmrP_DeleteFlag || false,
                ivrmirP_ReportFlag: item.ivrmrP_ReportFlag || false,
                ivrmirP_SearchFlag: item.ivrmrP_SearchFlag || false,
                ivrmirP_ProcessFlag: item.ivrmrP_ProcessFlag || false,
                ivrmimP_Id: 0,
                ivrmrT_Id: Number(formValues.roleid)
            })),
            privilagedata: [], // As per requirements
            menuid: [] // As per requirements
        };

        const result = await withLoading(() => saveInstitutionRolePrivileges(payload));
        if (result.success) {
            toast.success(result.message);
            window.setTimeout(() => window.location.reload(), 100);
        } else {
            toast.error(result.message);
        }
    };

    const handleCancel = () => {
        setCartData([]);
    };

    useEffect(() => {
        refreshSavedGrid('Failed to load saved pages');
    }, [refreshSavedGrid]);

    useEffect(() => {
        const fetchPageList = async () => {
            if (selectedModule) {
                console.log('Module Selected:', selectedModule, 'Fetching Page List...');
                const response = await withLoading(() => getPageList(Number(selectedModule)));
                if (response.success && response.data?.pageList) {
                    setPageListData(response.data.pageList);
                } else {
                    setPageListData([]);
                }
            } else {
                setPageListData([]);
            }
        };
        fetchPageList();
    }, [selectedModule, withLoading]);

    const onSubmit = (data: FormValues) => {
        console.log('Form Submitted', data);
    };

    return (
        <div className='container mx-auto p-6'>
            <Card className='w-full'>
                <CardHeader>
                    <CardTitle className='text-center font-bold text-2xl'>Institution Module Page</CardTitle>
                </CardHeader>
                <CardContent>
                    <FormProvider {...methods}>
                        <form onSubmit={methods.handleSubmit(onSubmit)} className='space-y-6'>
                            <SelectionForm withLoading={withLoading} />
                            <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
                                <div>
                                    {/* Page List Grid appears when Module is selected */}
                                    {pageListData.length > 0 && (
                                        <PageListGrid data={pageListData} onPageSelectionChange={handlePageSelectionChange} />
                                    )}
                                    {/* Ideally showing empty grid or message if module selected but no pages? 
                                        User requirement: "ng-show='pagelist.length>0'" so we match that behavior. 
                                    */}
                                </div>
                                <div>
                                    {/* Selected Institute Role (Cart) Grid */}
                                    {cartData.length > 0 && (
                                        <PrivilegeGrid
                                            data={cartData}
                                            onUpdate={handleCartUpdate}
                                            onSave={handleSave}
                                            onCancel={handleCancel}
                                        />
                                    )}
                                </div>
                            </div>

                            {/* Delete Grid (appears when items are selected in SavedGrid) */}

                            <SavedGrid data={gridData} onSelectionChange={handleSavedGridSelection} />

                            {deleteCartData.length > 0 && (
                                <DeleteGrid data={deleteCartData} onDelete={handleDelete} onCancel={handleCancelDelete} />
                            )}
                        </form>
                    </FormProvider>
                </CardContent>
            </Card>
            {activeRequests > 0 && (
                <output
                    className='fixed inset-0 z-[100] flex items-center justify-center bg-background/50'
                    aria-live='polite'>
                    <span className='flex items-center gap-3 rounded-md border bg-background px-5 py-4 shadow-lg'>
                        <Loader2 className='h-6 w-6 animate-spin text-primary' />
                        <span className='font-medium'>Loading...</span>
                    </span>
                </output>
            )}
        </div>
    );
}
