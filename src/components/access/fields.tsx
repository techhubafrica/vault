"use client";

import { useState } from "react";

const inputClass =
  "w-full rounded-xl border border-line bg-midnight/60 px-3.5 py-3 text-sm text-ink shadow-[inset_0_1px_0_rgb(255_244_224/0.06)] outline-none transition placeholder:text-muted/50 focus:border-cyan/60 focus:shadow-[inset_0_1px_0_rgb(255_244_224/0.1),0_0_0_3px_rgb(228_196_138/0.12)]";

export function TextField({
  label,
  name,
  type = "text",
  value,
  onChange,
  autoComplete,
  error,
  hint,
  placeholder,
}: {
  label: string;
  name: string;
  type?: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  error?: string;
  hint?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm text-soft">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        spellCheck={false}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${name}-hint` : undefined}
        className={`mt-2 ${inputClass}`}
      />
      {error ? (
        <p id={`${name}-hint`} className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${name}-hint`} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function PasswordField({
  label,
  name,
  value,
  onChange,
  autoComplete,
  error,
  hint,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  error?: string;
  hint?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={name} className="block text-sm text-soft">
        {label}
      </label>
      <div className="relative mt-2">
        <input
          id={name}
          name={name}
          type={show ? "text" : "password"}
          value={value}
          autoComplete={autoComplete}
          spellCheck={false}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${name}-hint` : undefined}
          className={`${inputClass} pr-16`}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs text-muted hover:text-ink"
        >
          {show ? "Hide" : "Show"}
        </button>
      </div>
      {error ? (
        <p id={`${name}-hint`} className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${name}-hint`} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export const primaryButton =
  "rounded-xl bg-primary px-4 py-3 text-sm font-medium text-white shadow-[0_0_24px_-8px_#8d5a2c] transition hover:brightness-110";

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
