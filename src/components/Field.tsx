import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

function Labeled({ label, children }: { label?: ReactNode; children: ReactNode }) {
  if (!label) return children;
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      {children}
    </label>
  );
}

/** label이 없으면 aria-label을 꼭 넘긴다. */
export function Input({
  label,
  ...props
}: { label?: ReactNode } & Omit<InputHTMLAttributes<HTMLInputElement>, "className">) {
  return (
    <Labeled label={label}>
      <input {...props} className="field" />
    </Labeled>
  );
}

export function Textarea({
  label,
  rows = 3,
  ...props
}: { label?: ReactNode } & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className">) {
  return (
    <Labeled label={label}>
      <textarea rows={rows} {...props} className="field block" />
    </Labeled>
  );
}
