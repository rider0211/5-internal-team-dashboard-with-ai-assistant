import React from 'react'

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & { className?: string }
export default function Button({ className = '', ...props }: Props) {
    return <button className={`btn ${className}`} {...props} />
}