import type { ReactNode } from "react";

import { Input } from "@/components/ui/input";

/** A labelled input on an auth page. */
export function AuthField({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
    </div>
  );
}

interface InputFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
}

export function EmailField({ id, value, onChange }: InputFieldProps) {
  return (
    <AuthField label="Email" htmlFor={id}>
      <Input
        id={id}
        type="email"
        autoComplete="email"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </AuthField>
  );
}

export function PasswordField({
  id,
  value,
  onChange,
  autoComplete,
}: InputFieldProps & { autoComplete: "current-password" | "new-password" }) {
  return (
    <AuthField label="Password" htmlFor={id}>
      <Input
        id={id}
        type="password"
        autoComplete={autoComplete}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </AuthField>
  );
}
