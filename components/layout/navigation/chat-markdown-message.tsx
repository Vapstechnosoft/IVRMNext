'use client';

import 'katex/dist/katex.min.css';
import { useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';

interface ChatMarkdownMessageProps {
    content: string;
}

/**
 * Normalizes LaTeX delimiters from LLM output so remark-math and rehype-katex render equations neatly.
 */
function normalizeChatMarkdown(raw: string): string {
    if (!raw) return '';
    return raw
        .replace(/\\\[([\s\S]*?)\\\]/g, (_, math) => `\n\n$$\n${math.trim()}\n$$\n\n`)
        .replace(/\\\(([\s\S]*?)\\\)/g, (_, math) => `$${math.trim()}$`)
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

/**
 * Renders assistant chat responses cleanly with formatted headings, lists, emphasis, code, and math instead of raw Markdown symbols.
 */
export function ChatMarkdownMessage({ content }: ChatMarkdownMessageProps) {
    const formatted = useMemo(() => normalizeChatMarkdown(content), [content]);

    return (
        <div className='space-y-2 overflow-x-auto text-foreground text-sm leading-relaxed'>
            <ReactMarkdown
                remarkPlugins={[remarkMath]}
                rehypePlugins={[rehypeKatex]}
                components={{
                    h1: ({ children }) => <h1 className='mt-3 mb-1.5 font-bold text-base text-foreground first:mt-0'>{children}</h1>,
                    h2: ({ children }) => <h2 className='mt-3 mb-1 font-bold text-[15px] text-foreground first:mt-0'>{children}</h2>,
                    h3: ({ children }) => <h3 className='mt-2.5 mb-1 font-semibold text-foreground text-sm first:mt-0'>{children}</h3>,
                    h4: ({ children }) => <h4 className='mt-2 mb-1 font-semibold text-foreground text-sm first:mt-0'>{children}</h4>,
                    p: ({ children }) => <p className='mb-2 leading-relaxed last:mb-0'>{children}</p>,
                    strong: ({ children }) => <strong className='font-semibold text-foreground'>{children}</strong>,
                    em: ({ children }) => <em className='italic'>{children}</em>,
                    ul: ({ children }) => <ul className='my-1.5 list-disc space-y-1 pl-5'>{children}</ul>,
                    ol: ({ children }) => <ol className='my-1.5 list-decimal space-y-1 pl-5'>{children}</ol>,
                    li: ({ children }) => <li className='leading-relaxed'>{children}</li>,
                    blockquote: ({ children }) => (
                        <blockquote className='my-2 border-purple-400/70 border-l-2 pl-3 text-foreground/85 italic'>{children}</blockquote>
                    ),
                    hr: () => <hr className='my-2.5 border-border/70' />,
                    pre: ({ children }) => (
                        <pre className='my-2 overflow-x-auto rounded-md border border-border/60 bg-background/90 p-2.5 font-mono text-xs'>
                            {children}
                        </pre>
                    ),
                    code: ({ className, children }) => {
                        const isBlock = Boolean(className?.includes('language-'));
                        if (isBlock) {
                            return <code className='font-mono text-xs'>{children}</code>;
                        }
                        return (
                            <code className='rounded border border-border/50 bg-background/80 px-1 py-0.5 font-mono text-xs'>
                                {children}
                            </code>
                        );
                    },
                    a: ({ href, children }) => (
                        <a
                            href={href}
                            target='_blank'
                            rel='noopener noreferrer'
                            className='font-medium text-purple-600 underline underline-offset-2 hover:text-purple-700 dark:text-purple-400'>
                            {children}
                        </a>
                    )
                }}>
                {formatted}
            </ReactMarkdown>
        </div>
    );
}
