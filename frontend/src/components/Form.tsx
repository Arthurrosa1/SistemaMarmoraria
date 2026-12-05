import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { FaSearch } from "react-icons/fa";

// Campos com <label> associado (acessibilidade) e o mesmo visual em todo o sistema.

interface FieldProps {
  label: string;
  hint?: ReactNode;
}

export function Input({ label, hint, ...props }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className="form-field">
      <label htmlFor={id}>
        {label}
        {props.required && <span className="obrigatorio"> *</span>}
      </label>
      <input id={id} {...props} />
      {hint && <small className="form-hint">{hint}</small>}
    </div>
  );
}

export function Select({
  label,
  hint,
  children,
  ...props
}: FieldProps & SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode }) {
  const id = useId();
  return (
    <div className="form-field">
      <label htmlFor={id}>
        {label}
        {props.required && <span className="obrigatorio"> *</span>}
      </label>
      <select id={id} {...props}>
        {children}
      </select>
      {hint && <small className="form-hint">{hint}</small>}
    </div>
  );
}

export function Textarea({ label, hint, ...props }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} rows={3} {...props} />
      {hint && <small className="form-hint">{hint}</small>}
    </div>
  );
}

export function FormActions({
  onCancel,
  enviando,
  label,
}: {
  onCancel: () => void;
  enviando: boolean;
  label: string;
}) {
  return (
    <div className="modal-actions">
      <button type="button" className="btn-secondary" onClick={onCancel}>
        Cancelar
      </button>
      <button type="submit" className="btn-primary" disabled={enviando}>
        {enviando ? "Salvando..." : label}
      </button>
    </div>
  );
}

export function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <label className="search-box">
      <FaSearch aria-hidden />
      <input type="search" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} aria-label={placeholder} />
    </label>
  );
}
