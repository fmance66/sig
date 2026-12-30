import { Dropdown } from 'primereact/dropdown';
import { useEmpresa } from '../../../context/EmpresaContext';
import { useEmpleados } from '../../../api/empleados';

const SIN_EMPLEADOS = [];

// Valores distintos de un campo. Se suma el elegido aunque no esté (p. ej. al cambiar de
// empresa): si no, el combo se vería vacío con el filtro todavía puesto.
function opciones(empleados, campo, actual) {
  const valores = new Set(empleados.map(e => e[campo]).filter(v => v?.trim()));
  if (actual) valores.add(actual);
  return [...valores].sort((a, b) => a.localeCompare(b, 'es', { numeric: true })).map(v => ({ label: v, value: v }));
}

// Filtros Convenio, Categoría y Grupo de las pantallas de Sueldos. En la ficha del empleado
// son texto libre, así que las opciones salen de los empleados de la empresa (activos e
// inactivos) y no de las tablas de configuración. Dispara onChange como un input nativo.
export default function FiltrosEmpleado({ filtro, onChange }) {
  const { empresa } = useEmpresa();
  const { data: empleados = SIN_EMPLEADOS } = useEmpleados(empresa?.id, undefined, { errorMessage: null });
  const { convenio, categoria, grupo } = filtro;
  const delConvenio = convenio ? empleados.filter(e => e.convenio === convenio) : empleados;

  const cambiar = (name, value) => onChange({ target: { name, value: value ?? '' } });

  function cambiarConvenio(valor) {
    cambiar('convenio', valor);
    // La categoría depende del convenio: una de otro convenio no encontraría a nadie.
    if (valor && categoria && !empleados.some(e => e.convenio === valor && e.categoria === categoria)) {
      cambiar('categoria', '');
    }
  }

  const combo = (name, label, valor, options, alCambiar = v => cambiar(name, v)) => (
    <div className="form-field">
      <label>{label}</label>
      <Dropdown
        name={name}
        value={valor || null}
        options={options}
        onChange={e => alCambiar(e.value)}
        filter={options.length > 8}
        showClear
        emptyMessage="Ningún empleado lo tiene cargado"
        style={{ width: '100%' }}
      />
    </div>
  );

  return (
    <>
      {combo('convenio', 'Convenio', convenio, opciones(empleados, 'convenio', convenio), cambiarConvenio)}
      {combo('categoria', 'Categoría', categoria, opciones(delConvenio, 'categoria', categoria))}
      {combo('grupo', 'Grupo', grupo, opciones(empleados, 'grupo', grupo))}
    </>
  );
}
