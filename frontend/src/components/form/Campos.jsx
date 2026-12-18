import { useController, useFormContext } from 'react-hook-form';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { InputNumber } from 'primereact/inputnumber';
import { Dropdown } from 'primereact/dropdown';
import { Calendar } from 'primereact/calendar';
import { Checkbox } from 'primereact/checkbox';
import { ColorPicker } from 'primereact/colorpicker';
import './Campos.css';

// Campos de PrimeReact conectados a react-hook-form. Van dentro de un
// <FormProvider>: toman el formulario por contexto y muestran el error de zod
// debajo del input. Props del contenedor: `full` ocupa las dos columnas del
// form-grid; `span`, N de 12 columnas dentro de un form-row-12; `acciones`,
// botones en línea con el label (form-field-label-row); `alCambiar(valor)`, un
// efecto después de actualizar el campo. El resto va al input.

function clasesCampo({ full, checkbox, className }) {
  return ['form-field', full && 'form-field--full', checkbox && 'form-field--checkbox', className]
    .filter(Boolean)
    .join(' ');
}

function estiloCampo(span, style) {
  return span ? { gridColumn: `span ${span}`, ...style } : style;
}

export function Campo({ label, required, error, full, span, className, style, acciones, children }) {
  const etiqueta = label && (
    <label>
      {label} {required && <span className="required">*</span>}
    </label>
  );
  return (
    <div className={clasesCampo({ full, className })} style={estiloCampo(span, style)}>
      {acciones ? (
        <div className="form-field-label-row">
          {etiqueta}
          {acciones}
        </div>
      ) : (
        etiqueta
      )}
      {children}
      {error && <small className="form-field-error">{error}</small>}
    </div>
  );
}

// Separa las props del contenedor (Campo) de las del input y conecta el campo.
function useCampo({ name, label, required, full, span, className, style, acciones, alCambiar, ...inputProps }) {
  const { control } = useFormContext();
  const {
    field: { ref, ...field },
    fieldState,
  } = useController({ name, control });
  const error = fieldState.error?.message;
  const cambiar = valor => {
    field.onChange(valor);
    alCambiar?.(valor);
  };
  // La ref va aparte: si queda dentro de `field`, el linter de React trata todo el objeto como ref.
  return {
    field,
    cambiar,
    inputRef: ref,
    error,
    inputProps,
    campo: { label, required, error, full, span, className, style, acciones },
  };
}

export function CampoTexto(props) {
  const { field, cambiar, inputRef, error, inputProps, campo } = useCampo(props);
  return (
    <Campo {...campo}>
      <InputText
        {...inputProps}
        name={field.name}
        value={field.value ?? ''}
        onChange={e => cambiar(e.target.value)}
        onBlur={field.onBlur}
        ref={inputRef}
        invalid={!!error}
      />
    </Campo>
  );
}

export function CampoTextarea({ rows = 3, ...props }) {
  const { field, cambiar, error, inputProps, campo } = useCampo(props);
  return (
    <Campo {...campo}>
      <InputTextarea
        autoResize
        {...inputProps}
        rows={rows}
        name={field.name}
        value={field.value ?? ''}
        onChange={e => cambiar(e.target.value)}
        onBlur={field.onBlur}
        invalid={!!error}
      />
    </Campo>
  );
}

export function CampoNumero(props) {
  const { field, cambiar, inputRef, error, inputProps, campo } = useCampo(props);
  return (
    <Campo {...campo}>
      <InputNumber
        {...inputProps}
        inputRef={inputRef}
        value={field.value ?? null}
        onValueChange={e => cambiar(e.value)}
        onBlur={field.onBlur}
        invalid={!!error}
      />
    </Campo>
  );
}

export function CampoSelect(props) {
  const { field, cambiar, error, inputProps, campo } = useCampo(props);
  return (
    <Campo {...campo}>
      <Dropdown
        placeholder="Seleccionar..."
        {...inputProps}
        value={field.value ?? null}
        onChange={e => cambiar(e.value ?? null)}
        onBlur={field.onBlur}
        invalid={!!error}
      />
    </Campo>
  );
}

export function CampoFecha(props) {
  const { field, cambiar, error, inputProps, campo } = useCampo(props);
  return (
    <Campo {...campo}>
      <Calendar
        dateFormat="dd/mm/yy"
        showIcon
        showButtonBar
        {...inputProps}
        value={field.value ?? null}
        onChange={e => cambiar(e.value ?? null)}
        invalid={!!error}
      />
    </Campo>
  );
}

export function CampoColor(props) {
  const { field, cambiar, inputProps, campo } = useCampo(props);
  return (
    <Campo {...campo}>
      <ColorPicker {...inputProps} value={field.value ?? ''} onChange={e => cambiar(e.value)} />
    </Campo>
  );
}

// Convención del proyecto: casilla y label hermanos dentro de form-field--checkbox.
// `envuelto` pone la casilla dentro del label (como en CatalogoPage).
export function CampoCheckbox({ envuelto, ...props }) {
  const { field, cambiar, inputProps, campo } = useCampo(props);
  const id = inputProps.inputId ?? `campo-${field.name}`;
  const casilla = <Checkbox {...inputProps} inputId={id} checked={!!field.value} onChange={e => cambiar(e.checked)} />;
  return (
    <div
      className={clasesCampo({ full: campo.full, checkbox: true, className: campo.className })}
      style={estiloCampo(campo.span, campo.style)}
    >
      {envuelto ? (
        <label className="checkbox-label">
          {casilla}
          {campo.label}
        </label>
      ) : (
        <>
          {casilla}
          <label htmlFor={id}>{campo.label}</label>
        </>
      )}
    </div>
  );
}
