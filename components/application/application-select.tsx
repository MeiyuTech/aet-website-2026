import { GlassSelect, type GlassSelectOption } from '@/components/liquid-glass/glass-select';
import s from './application.module.css';

type Props = {
  id: string;
  name: string;
  value: string;
  options: GlassSelectOption[];
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  autoComplete?: string;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
  onChange: (value: string) => void;
};

export function ApplicationSelect({ id, name, value, options, placeholder, onChange, ...field }: Props) {
  return <GlassSelect
    triggerId={id}
    name={name}
    className={s.formSelect}
    value={value || null}
    placeholder={placeholder}
    options={placeholder ? [{ value: '', label: placeholder }, ...options] : options}
    onValueChange={next => onChange(next ?? '')}
    required={field.required}
    disabled={field.disabled}
    autoComplete={field.autoComplete}
    accessibleLabel={field['aria-label']}
    invalid={field['aria-invalid']}
    describedBy={field['aria-describedby']}
  />;
}
