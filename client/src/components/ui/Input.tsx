import React from 'react';
import { clsx } from 'clsx';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}

export const Input = ({ label, error, icon, className, id, ...props }: InputProps) => (
  <div className="w-full">
    {label && <label htmlFor={id} className="label">{label}</label>}
    <div className="relative">
      {icon && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">{icon}</span>}
      <input
        id={id}
        className={clsx('input', icon && 'pl-9', error && 'border-red-500 focus:ring-red-500', className)}
        {...props}
      />
    </div>
    {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
  </div>
);

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
}

export const Select = ({ label, error, options, className, id, ...props }: SelectProps) => (
  <div className="w-full">
    {label && <label htmlFor={id} className="label">{label}</label>}
    <select id={id} className={clsx('input', error && 'border-red-500', className)} {...props}>
      <option value="">Select...</option>
      {options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
    </select>
    {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
  </div>
);

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = ({ label, error, className, id, ...props }: TextareaProps) => (
  <div className="w-full">
    {label && <label htmlFor={id} className="label">{label}</label>}
    <textarea id={id} className={clsx('input resize-none', error && 'border-red-500', className)} {...props} />
    {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
  </div>
);
