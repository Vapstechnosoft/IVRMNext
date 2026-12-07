'use client';

import { Button } from '@/components/ui/button';
import { Printer } from 'lucide-react';

interface BuildReceiptDocumentOptions {
    html: string;
    title?: string;
    autoPrint?: boolean;
}

const RECEIPT_SHARED_STYLES = `
    @page {
        size: A4 landscape;
        margin: 6mm;
    }

    * {
        box-sizing: border-box;
    }

    html, body {
        background: #ffffff;
        color: #111827;
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        font-size: 12px;
        line-height: 1.4;
        padding: 12px;
        margin: 0;
        overflow-y: auto !important;
        height: auto !important;
        min-height: 100% !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
    }

    .preview-container {
        width: 100%;
        height: auto !important;
        overflow: visible !important;
    }

    /* Hide legacy Angular modal buttons/chrome that are redundant in React preview and print */
    .modal-footer,
    .modal-header .close,
    button.close,
    .btn,
    [data-dismiss="modal"],
    .no-print {
        display: none !important;
    }

    .modal {
        display: block !important;
        position: static !important;
        opacity: 1 !important;
        overflow: visible !important;
        background: transparent !important;
    }

    .modal-dialog,
    .modal-content,
    .modal-body {
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        border: none !important;
        box-shadow: none !important;
        background: transparent !important;
    }

    /* Bootstrap 3 grid consistency across screen & print viewports */
    .row {
        margin-left: -6px;
        margin-right: -6px;
        margin-bottom: 0;
    }

    .row::before,
    .row::after,
    .clearfix::before,
    .clearfix::after,
    .form-group::before,
    .form-group::after {
        content: " ";
        display: table;
    }

    .row::after,
    .clearfix::after,
    .form-group::after {
        clear: both;
    }

    [class*="col-"] {
        position: relative;
        min-height: 1px;
        padding-left: 6px;
        padding-right: 6px;
        float: left;
        box-sizing: border-box;
    }

    .col-sm-1, .col-xs-1 { width: 8.33333333%; }
    .col-sm-2, .col-xs-2 { width: 16.66666667%; }
    .col-sm-3, .col-xs-3 { width: 25%; }
    .col-sm-4, .col-xs-4 { width: 33.33333333%; }
    .col-sm-5, .col-xs-5 { width: 41.66666667%; }
    .col-sm-6, .col-xs-6 { width: 50%; }
    .col-sm-7, .col-xs-7 { width: 58.33333333%; }
    .col-sm-8, .col-xs-8 { width: 66.66666667%; }
    .col-sm-9, .col-xs-9 { width: 75%; }
    .col-sm-10, .col-xs-10 { width: 83.33333333%; }
    .col-sm-11, .col-xs-11 { width: 91.66666667%; }
    .col-sm-12, .col-xs-12 { width: 100%; }

    .col-sm-offset-4 { margin-left: 33.33333333%; }
    .col-sm-offset-6 { margin-left: 50%; }
    .col-sm-offset-8 { margin-left: 66.66666667%; }

    /* Form group alignment inside receipt copies */
    .form-group {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        margin-bottom: 5px;
    }

    .form-group > [class*="col-"] {
        float: none;
        padding-left: 4px;
        padding-right: 4px;
    }

    .control-label {
        font-size: 12px;
        font-weight: 500;
        margin-bottom: 0;
        text-align: left !important;
        word-break: break-word;
    }

    /* Receipt container & typography */
    .printmodal,
    .printmodal1 {
        padding: 8px;
        background: #ffffff;
    }

    h4, h5, h6 {
        margin-top: 8px;
        margin-bottom: 8px;
        font-weight: 600;
    }

    h5 {
        color: #0056b3;
    }

    hr {
        border: 0;
        border-top: 1px solid #d1d5db;
        margin: 8px 0;
    }

    .baldwin,
    .text-center {
        text-align: center !important;
    }

    .text-right {
        text-align: right !important;
    }

    .text-left {
        text-align: left !important;
    }

    .baldwin img,
    .printmodal img,
    .printmodal1 img,
    .preview-container img {
        max-height: 110px;
        width: auto;
        max-width: 100%;
        margin: 0 auto 10px auto;
        display: block;
        object-fit: contain;
    }

    /* Tables */
    table,
    .table-width {
        width: 100% !important;
        border-collapse: collapse;
        margin-bottom: 8px;
    }

    .table-bordered,
    .table {
        border: 1px solid #d1d5db;
    }

    .table thead th,
    .table thead td,
    #modaltblr thead th {
        background-color: #0056b3 !important;
        color: #ffffff !important;
        border: 1px solid #004a99 !important;
        font-size: 12px;
        padding: 6px !important;
        text-align: center;
        font-weight: 700;
        vertical-align: middle !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
    }

    .table tbody td,
    .table tbody th,
    .table-bordered th,
    .table-bordered td,
    #modaltblr th,
    #modaltblr td {
        font-size: 12px;
        padding: 5px 6px !important;
        border: 1px solid #d1d5db !important;
        vertical-align: middle !important;
    }

    .margin-bottom-5 {
        margin-bottom: 5px;
    }

    /* Auto-fit 3-copy templates side by side (33.33% each) */
    #printmodal > .col-sm-6:nth-last-child(3),
    #printmodal > .col-sm-6:nth-last-child(3) ~ .col-sm-6,
    .row > .col-sm-6:nth-last-child(3),
    .row > .col-sm-6:nth-last-child(3) ~ .col-sm-6 {
        width: 33.33333333% !important;
        max-width: 33.33333333% !important;
        float: left !important;
    }

    @media print {
        html, body {
            padding: 0 !important;
            margin: 0 !important;
            background: #ffffff !important;
        }

        .preview-container {
            padding: 0 !important;
        }

        .printmodal,
        .printmodal1 {
            page-break-inside: avoid;
            break-inside: avoid;
        }

        #printmodal > .col-sm-6:nth-last-child(3),
        #printmodal > .col-sm-6:nth-last-child(3) ~ .col-sm-6,
        .row > .col-sm-6:nth-last-child(3),
        .row > .col-sm-6:nth-last-child(3) ~ .col-sm-6 {
            width: 33.33333333% !important;
            max-width: 33.33333333% !important;
            float: left !important;
        }

        .table thead th,
        .table thead td,
        #modaltblr thead th {
            background-color: #0056b3 !important;
            color: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
        }
    }
`;

const AUTO_PRINT_SCRIPT = `
    <script>
        (function() {
            var triggered = false;
            function triggerPrint() {
                if (triggered) return;
                triggered = true;
                setTimeout(function() {
                    window.focus();
                    window.print();
                }, 300);
            }
            window.addEventListener('load', triggerPrint);
            window.onafterprint = function() {
                window.close();
            };
            if (document.readyState === 'complete') {
                triggerPrint();
            }
        })();
    </script>
`;

/**
 * Builds a complete, Bootstrap-3-compatible HTML document for both the template
 * preview iframe and the print window so screen preview and print output share
 * identical layout and alignment without injecting extra headers or footers.
 */
export function buildReceiptTemplateDocument({ html, title = 'Receipt Template', autoPrint = false }: BuildReceiptDocumentOptions): string {
    const isFullDocument = /<html[\s>]/i.test(html) && /<body[\s>]/i.test(html);
    const styleTag = `<style>${RECEIPT_SHARED_STYLES}</style>`;
    const scriptTag = autoPrint ? AUTO_PRINT_SCRIPT : '';

    if (isFullDocument) {
        let doc = html;
        if (/<\/head>/i.test(doc)) {
            doc = doc.replace(/<\/head>/i, `${styleTag}</head>`);
        } else if (/<body[\s>]/i.test(doc)) {
            doc = doc.replace(/<body([^>]*)>/i, `<head>${styleTag}</head><body$1>`);
        }
        if (scriptTag) {
            if (/<\/body>/i.test(doc)) {
                doc = doc.replace(/<\/body>/i, `${scriptTag}</body>`);
            } else {
                doc += scriptTag;
            }
        }
        return doc;
    }

    return `<!DOCTYPE html>
<html lang="en">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${title}</title>
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@3.4.1/dist/css/bootstrap.min.css" />
        ${styleTag}
    </head>
    <body>
        <div class="preview-container">
            ${html}
        </div>
        ${scriptTag}
    </body>
</html>`;
}

interface PrintReceiptButtonProps {
    htmlContent: string;
    title?: string;
}

export const PrintReceiptButton = ({ htmlContent, title = 'Receipt Template' }: PrintReceiptButtonProps) => {
    const handlePrint = () => {
        const printWindow = window.open('', '_blank', 'width=1200,height=850,toolbar=yes,scrollbars=yes');
        if (!printWindow) {
            alert('Please allow pop-ups to print the receipt');
            return;
        }

        const documentHtml = buildReceiptTemplateDocument({
            html: htmlContent,
            title,
            autoPrint: true
        });

        printWindow.document.open();
        printWindow.document.write(documentHtml);
        printWindow.document.close();
    };

    return (
        <Button
            type='button'
            onClick={handlePrint}
            className='min-w-[100px] bg-blue-600 text-white transition-all duration-200 hover:scale-105 hover:bg-blue-700'>
            <Printer className='mr-2 h-4 w-4' />
            Print
        </Button>
    );
};
