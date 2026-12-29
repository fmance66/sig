import { useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { Button } from 'primereact/button';
import { Skeleton } from 'primereact/skeleton';
import { useAuth } from '../../context/AuthContext';
import { useEmpresa } from '../../context/EmpresaContext';
import { useEmpresas } from '../../api/empresas';
import { ordenarPorUso } from '../../utils/empresasUsadas';
import { PieInicio, Portada, Tarjeta } from './Portada';
import { DESCRIPCIONES } from './descripciones';

const SIN_EMPRESAS = [];

// Inicio sin empresa elegida: elegir una, o ir a lo que es común a todas.
export function InicioGeneral() {
  const navigate = useNavigate();
  const { setEmpresa } = useEmpresa();
  const { modulosAdmin, abrirModulo } = useOutletContext();
  const { data: empresas = SIN_EMPRESAS, isLoading } = useEmpresas();
  const { usuario } = useAuth();
  const [verTodas, setVerTodas] = useState(false);
  const ordenadas = ordenarPorUso(usuario?.id, empresas);
  const visibles = verTodas ? ordenadas : ordenadas.filter(e => e.mostrar_inicio);
  const hayOcultas = empresas.some(e => !e.mostrar_inicio);

  return (
    <div className="inicio">
      <div className="inicio-cuerpo">
        <h2 className="inicio-seccion">Empresas</h2>
        <div className="tarjetas">
          {isLoading && [0, 1, 2].map(i => <Skeleton key={i} height="5.5rem" />)}
          {visibles.map(e => (
            <Tarjeta key={e.id} icono="fa-solid fa-building" titulo={e.razon_social} onClick={() => setEmpresa(e)}>
              {e.cuit && `CUIT ${e.cuit}`}
            </Tarjeta>
          ))}
        </div>
        {hayOcultas && (
          <Button
            label={verTodas ? 'Ver menos' : `Ver todas (${empresas.length})`}
            className="p-button-text p-button-sm inicio-ver-todas"
            onClick={() => setVerTodas(!verTodas)}
          />
        )}

        <h2 className="inicio-seccion inicio-seccion--siguiente">Sistema</h2>
        <div className="tarjetas">
          <Tarjeta
            icono="fa-solid fa-chart-column"
            titulo="Estadísticas generales"
            onClick={() => navigate('/estadisticas')}
          >
            Empleados, sueldos, cuentas y comprobantes de todas las empresas.
          </Tarjeta>
          {modulosAdmin.map(m => (
            <Tarjeta key={m.id} icono={m.icon} titulo={m.label} onClick={() => abrirModulo(m.id)}>
              {DESCRIPCIONES[m.id]}
            </Tarjeta>
          ))}
        </div>
      </div>
      <PieInicio />
    </div>
  );
}

// Inicio con empresa elegida: un acceso por módulo.
export function InicioEmpresa({ empresa }) {
  const navigate = useNavigate();
  const { modulos, modulosAdmin, abrirModulo } = useOutletContext();

  return (
    <div className="inicio">
      <Portada titulo={empresa.razon_social}>Elegí el módulo con el que querés trabajar.</Portada>
      <div className="inicio-cuerpo">
        <div className="tarjetas">
          {modulos.map(m => (
            <Tarjeta key={m.id} icono={m.icon} titulo={m.label} onClick={() => abrirModulo(m.id)}>
              {DESCRIPCIONES[m.id]}
            </Tarjeta>
          ))}
          <Tarjeta icono="fa-solid fa-chart-column" titulo="Estadísticas" onClick={() => navigate('/estadisticas')}>
            Resumen de la empresa con los números de cada módulo.
          </Tarjeta>
          {modulosAdmin.map(m => (
            <Tarjeta key={m.id} icono={m.icon} titulo={m.label} onClick={() => abrirModulo(m.id)}>
              {DESCRIPCIONES[m.id]}
            </Tarjeta>
          ))}
        </div>
      </div>
      <PieInicio />
    </div>
  );
}
