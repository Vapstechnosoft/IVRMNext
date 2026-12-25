'use client';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const DEFAULT_VIRTUAL_TOUR_URL = 'https://www.immersivetourz.com/hutchingshighschool/index.html';
const VIRTUAL_TOUR_URL = process.env.NEXT_PUBLIC_VIRTUAL_TOUR_URL?.trim() || DEFAULT_VIRTUAL_TOUR_URL;

interface TourDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

/**
 * Displays the institution's 360° virtual campus tour using NEXT_PUBLIC_VIRTUAL_TOUR_URL when configured,
 * falling back to the default tour link for clients without a custom URL.
 */
export function TourDialog({ open, onOpenChange }: TourDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className='flex h-[600px] flex-col items-center sm:max-w-[900px]'>
                <DialogHeader className='relative w-full text-center'>
                    <DialogTitle>360 Virtual Tour</DialogTitle>
                    <Button
                        variant='ghost'
                        size='icon'
                        className='absolute top-0 right-10'
                        onClick={() => window.open(VIRTUAL_TOUR_URL, '_blank')}
                        title='Open in Full Screen'>
                        <svg width='20' height='20' viewBox='0 0 24 24' fill='none' xmlns='http://www.w3.org/2000/svg'>
                            <path d='M15 3H21V9' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' />
                            <path d='M9 21H3V15' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' />
                            <path d='M21 3L14 10' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' />
                            <path d='M3 21L10 14' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' />
                        </svg>
                    </Button>
                </DialogHeader>
                <div className='flex w-full flex-1 flex-col items-center justify-center p-4'>
                    <iframe
                        src={VIRTUAL_TOUR_URL}
                        title='360 Virtual Tour'
                        width='100%'
                        height='100%'
                        style={{ border: 0 }}
                        allowFullScreen
                    />
                </div>
            </DialogContent>
        </Dialog>
    );
}
