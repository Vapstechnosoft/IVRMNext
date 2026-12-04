'use client';

import { InputText as BaseInputText, type InputTextProps } from '@/components/ui/extension/input-text';
import { InputTextarea as BaseInputTextarea } from '@/components/ui/extension/input-textarea';
import { type ComponentPropsWithoutRef, forwardRef } from 'react';

function getDefaultPlaceholder(label?: string, id?: string) {
    const fieldName = label?.trim() || id?.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ');
    return fieldName ? `Enter ${fieldName}` : undefined;
}

export const EmployeeInputText = forwardRef<HTMLInputElement, InputTextProps>(({ label, id, placeholder, ...props }, ref) => (
    <BaseInputText {...props} ref={ref} label={label} id={id} placeholder={placeholder ?? getDefaultPlaceholder(label, id)} />
));
EmployeeInputText.displayName = 'EmployeeInputText';

export const EmployeeInputTextarea = forwardRef<HTMLTextAreaElement, ComponentPropsWithoutRef<typeof BaseInputTextarea>>(
    ({ label, id, placeholder, ...props }, ref) => (
        <BaseInputTextarea {...props} ref={ref} label={label} id={id} placeholder={placeholder ?? getDefaultPlaceholder(label, id)} />
    )
);
EmployeeInputTextarea.displayName = 'EmployeeInputTextarea';
