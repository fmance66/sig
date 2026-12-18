import { useController, useFormContext } from 'react-hook-form';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { InputNumber } from 'primereact/inputnumber';
import { Dropdown } from 'primereact/dropdown';
import { Calendar } from 'primereact/calendar';
import { Checkbox } from 'primereact/checkbox';
import './Campos.css';

// Campos de PrimeReact conectados a react-hook-form. Van dentro de un
// <FormProvider>: toman el formulario por contexto y muestran el error de zod
// debajo del input. `full` ocupa las dos columnas del form-grid; `span`, N de
// 12 columnas dentro de un form-row-12.

function clasesCampo({ full, checkbox, className }) {
  return ['form-field', full && 'form-field--full', checkbox && 'form-field--checkbox', className]
    .filter(Boolean)
    .join(' ');
}

export function Campo({ label, required, error, full, span, className, style, children }) {
  return (
    <div className={clasesCampo({ full, className })} style={span ? { gridColumn: `span ${span}`, ...style } : style}>
      {label && (
        <label>
          {label} {required && <span className="required">*</span>}
        </label>
      )}
      {children}
      {error && <small className="form-field-error">{error}</small>}
    </div>
  );
}

function useCampo(name) {
  const { control } = useFormContext();
  const {
    field: { ref, ...field },
    fieldState,
  } = useController({ name, control });
  // La ref va aparte: si queda dentro de `field`, el linter de React trata todo el objeto como ref.
  return { field, inputRef: ref, error: fieldState.error?.message };
}

export function CampoTexto({ name, label, required, full, span, className, ...props }) {
  const { field, inputRef, error } = useCampo(name);
  return (
    <Campo label={label} required={required} error={error} full={full} span={span} className={className}>
      <InputText
        {...props}
        name={field.name}
        value={field.value ?? ''}
        onChange={e => field.onChange(e.target.value)}
        onBlur={field.onBlur}
        ref={inputRef}
        invalid={!!error}
      />
    </Campo>
  );
}

export function CampoTextarea({ name, label, required, full, span, className, rows = 3, ...props }) {
  const { field, error } = useCampo(name);
  return (
    <Campo label={label} required={required} error={error} full={full} span={span} className={className}>
      <InputTextarea
        autoResize
        {...props}
        rows={rows}
        name={field.name}
        value={field.value ?? ''}
        onChange={e => field.onChange(e.target.value)}
        onBlur={field.onBlur}
        invalid={!!error}
      />
    </Campo>
  );
}

export function CampoNumero({ name, label, required, full, span, className, ...props }) {
  const { field, inputRef, error } = useCampo(name);
  return (
    <Campo label={label} required={required} error={error} full={full} span={span} className={className}>
      <InputNumber
        {...props}
        inputRef={inputRef}
        value={field.value ?? null}
        onValueChange={e => field.onChange(e.value)}
        onBlur={field.onBlur}
        invalid={!!error}
      />
    </Campo>
  );
}

export function CampoSelect({ name, label, required, full, span, className, ...props }) {
  const { field, error } = useCampo(name);
  return (
    <Campo label={label} required={required} error={error} full={full} span={span} className={className}>
      <Dropdown
        placeholder="Seleccionar..."
        {...props}
        value={field.value ?? null}
        onChange={e => field.onChange(e.value ?? null)}
        onBlur={field.onBlur}
        invalid={!!error}
      />
    </Campo>
  );
}

export function CampoFecha({ name, label, required, full, span, className, ...props }) {
  const { field, error } = useCampo(name);
  return (
    <Campo label={label} required={required} error={error} full={full} span={span} className={className}>
      <Calendar
        dateFormat="dd/mm/yy"
        showIcon
        showButtonBar
        {...props}
        value={field.value ?? null}
        onChange={e => field.onChange(e.value ?? null)}
        invalid={!!error}
      />
    </Campo>
  );
}

// El label va al lado de la casilla (convención form-field--checkbox).
export function CampoCheckbox({ name, label, full, span, className, ...props }) {
  const { field } = useCampo(name);
  return (
    <div
      className={clasesCampo({ full, checkbox: true, className })}
      style={span ? { gridColumn: `span ${span}` } : undefined}
    >
      <label className="checkbox-label">
        <Checkbox {...props} checked={!!field.value} onChange={e => field.onChange(e.checked)} />
        {label}
      </label>
    </div>
  );
}
