import React from 'react'

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }
export default function TagChip({ active, className = '', children, ...props }: Props) {
    return (
        <button
            className={`tag-chip ${active ? 'ring-2 ring-indigo-500/50' : ''} ${className}`}
            {...props}
        >
            {children}
        </button>
    )
}