'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    deleteMasterSubMenuINS,
    getMasterSubMenuINSList,
    getSubMenuOnChange,
    saveMasterSubMenuINS,
    setMasterSubMenuINSOrder
} from '@/server/super-admin/configuration-setting/master-sub-menu-ins';
import type { MasterSubMenuINSDTO, SubMenuOnChangeDTO } from '@/types/super-admin/configuration-setting/master-sub-menu-ins';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import SavedGrid from './_components/saved-grid';
import SelectionForm from './_components/selection-form';
import SubMenuList from './_components/sub-menu-list';

const formSchema = z.object({
    institution: z.string().min(1, 'Institution is required'),
    module: z.string().min(1, 'Module is required'),
    mainMenu: z.string().min(1, 'Main Menu is required')
});

type FormValues = z.infer<typeof formSchema>;

export default function MasterSubMenuINSPage() {
    const [gridData, setGridData] = useState<MasterSubMenuINSDTO[]>([]);
    const [subMenuData, setSubMenuData] = useState<SubMenuOnChangeDTO[]>([]);
    const [activeRequests, setActiveRequests] = useState(0);
    const [gridRefreshKey, setGridRefreshKey] = useState(0);
    const [gridSearchResetKey, setGridSearchResetKey] = useState(0);

    const methods = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            institution: '',
            module: '',
            mainMenu: ''
        }
    });

    const withLoading = useCallback(async <T,>(request: () => Promise<T>): Promise<T> => {
        setActiveRequests((count) => count + 1);
        try {
            return await request();
        } finally {
            setActiveRequests((count) => count - 1);
        }
    }, []);

    const institutionId = methods.watch('institution');
    const mainMenuId = methods.watch('mainMenu');

    // Fetch Saved Grid (Bottom)
    useEffect(() => {
        const fetchGrid = async () => {
            try {
                const mi_id = institutionId ? Number.parseInt(institutionId) : 0;
                const response = await withLoading(() => getMasterSubMenuINSList(mi_id));
                if (response.success && response.data?.gridDetails) {
                    setGridData(response.data.gridDetails);
                } else {
                    setGridData([]);
                }
            } catch (e) {
                console.error('Error fetching grid data', e);
            }
        };
        fetchGrid();
    }, [institutionId, gridRefreshKey, withLoading]);

    // Fetch Sub Menu List (Middle) when Main Menu is selected
    useEffect(() => {
        const fetchSubMenus = async () => {
            if (institutionId && mainMenuId) {
                try {
                    const response = await withLoading(() =>
                        getSubMenuOnChange(Number.parseInt(mainMenuId), Number.parseInt(institutionId))
                    );
                    if (response.success && response.data?.subMenuList) {
                        setSubMenuData(response.data?.subMenuList);
                    } else {
                        setSubMenuData([]);
                    }
                } catch (error) {
                    console.error('Error fetching sub menu list', error);
                    setSubMenuData([]);
                }
            } else {
                setSubMenuData([]);
            }
        };
        fetchSubMenus();
    }, [mainMenuId, institutionId, withLoading]);

    const handleSaveSubMenus = async (selectedItems: SubMenuOnChangeDTO[]) => {
        if (selectedItems.length === 0) {
            toast.warning('Please select at least one sub menu');
            return;
        }

        if (!institutionId || !mainMenuId) {
            toast.error('Institution and Main Menu are required');
            return;
        }

        const payload: import('@/types/super-admin/configuration-setting/master-sub-menu-ins').SaveSubMenuINSRequest = {
            ivrmmmI_Id: 0,
            ivrmM_Id: 0, // Not available directly from dropdown unless we track it from MainMenuDTO or Module dropdown
            mI_Id: Number.parseInt(institutionId),
            ivrmmmI_MenuName: 'string', // Placeholder as per request body
            ivrmmmI_MenuOrder: 0, // Placeholder
            selectedMasterMenuDetails: selectedItems.map((item) => ({
                ivrmmM_Id: item.ivrmmM_Id,
                ivrmmmI_MenuName: item.ivrmmmI_MenuName
            }))
        };

        // We might need ivrmM_Id (Module ID).
        // We can get it from methods.watch('module')
        const moduleId = methods.watch('module');
        if (moduleId) {
            payload.ivrmM_Id = Number.parseInt(moduleId);
        }

        try {
            await withLoading(async () => {
                const response = await saveMasterSubMenuINS(payload);
                if (!response.success) {
                    toast.error(response.message);
                    return;
                }

                toast.success(response.message);
                setSubMenuData([]);
                methods.reset();
                setGridSearchResetKey((key) => key + 1);
                setGridRefreshKey((key) => key + 1);
            });
        } catch (error) {
            console.error('Save error:', error);
            toast.error('Failed to save data');
        }
    };

    const handleClearSubMenus = () => {
        setSubMenuData([]);
        methods.setValue('mainMenu', '');
    };

    const onSubmit = (data: FormValues) => {
        console.log('Form Request:', data);
        toast.info('Form Submitted (Placeholder)');
    };

    const handleDelete = async (item: MasterSubMenuINSDTO) => {
        try {
            await withLoading(async () => {
                const response = await deleteMasterSubMenuINS(item.ivrmmmI_Id);
                if (!response.success) {
                    toast.error(response.message);
                    return;
                }

                toast.success(response.message);
                setSubMenuData([]);
                methods.reset();
                setGridSearchResetKey((key) => key + 1);
                setGridRefreshKey((key) => key + 1);
            });
        } catch (error) {
            console.error('Delete error:', error);
            toast.error('Failed to delete sub menu');
        }
    };

    const handleSaveOrder = async (payload: import('@/types/super-admin/configuration-setting/master-sub-menu-ins').SetOrderRequest) => {
        try {
            await withLoading(async () => {
                const response = await setMasterSubMenuINSOrder(payload);
                if (response.success) {
                    toast.success(response.message);
                    const mi_id = institutionId ? Number.parseInt(institutionId) : 0;
                    const gridResponse = await getMasterSubMenuINSList(mi_id);
                    if (gridResponse.success && gridResponse.data?.gridDetails) {
                        setGridData(gridResponse.data.gridDetails);
                    } else {
                        toast.error(gridResponse.message || 'Failed to refresh grid data');
                    }
                } else {
                    toast.error(response.message);
                }
            });
        } catch (error) {
            console.error('Save Order error:', error);
            toast.error('Failed to save order');
        }
    };

    return (
        <div className='container mx-auto p-6'>
            <Card className='mb-6 w-full'>
                <CardHeader>
                    <CardTitle className='text-center font-bold text-2xl'>Master Sub Menu INS</CardTitle>
                </CardHeader>
                <CardContent>
                    <FormProvider {...methods}>
                        <form onSubmit={methods.handleSubmit(onSubmit)} className='space-y-6'>
                            <SelectionForm />
                        </form>
                    </FormProvider>
                </CardContent>
            </Card>

            {subMenuData.length > 0 && <SubMenuList data={subMenuData} onSave={handleSaveSubMenus} onClear={handleClearSubMenus} />}

            <SavedGrid
                data={gridData}
                onDelete={handleDelete}
                onSaveOrder={handleSaveOrder}
                searchResetKey={gridSearchResetKey}
            />

            {activeRequests > 0 && (
                <output className='fixed inset-0 z-[100] flex items-center justify-center bg-background/50' aria-live='polite'>
                    <span className='flex items-center gap-3 rounded-md border bg-background px-5 py-4 shadow-lg'>
                        <Loader2 className='h-6 w-6 animate-spin text-primary' />
                        <span className='font-medium'>Loading...</span>
                    </span>
                </output>
            )}
        </div>
    );
}
