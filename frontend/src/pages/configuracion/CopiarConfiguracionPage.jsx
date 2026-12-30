import { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Dropdown } from 'primereact/dropdown';
import { Checkbox } from 'primereact/checkbox';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import * as api from '../../api/empresas';
import { useEmpresas } from '../../api/empresas';
import BotonVolver from '../../components/BotonVolver';
import './EmpresasPage.css';
import { useNotificar } from '../../context/NotificacionesContext';

const CATEGORIAS = [
  {
    clave: 'conceptos',
    label: 'Conceptos',
    detalle: 'Fórmulas, aportes y asignaciones automáticas',
    icono: 'fa-solid fa-calculator',
  },
  {
    clave: 'formulariosRecibo',
    label: 'Diseño de Recibo',
    detalle: 'Formato del recibo de sueldo',
    icono: 'fa-solid fa-receipt',
  },
  {
    clave: 'formulariosLibro',
    label: 'Diseño de Libro',
    detalle: 'Formato del libro de sueldos',
    icono: 'fa-solid fa-book',
  },
  {
    clave: 'contabilidad',
    label: 'Plan de Cuentas',
    detalle: 'Cuentas, centros de costo y asientos modelo',
    icono: 'fa-solid fa-sitemap',
  },
];
const INCLUIR_TODO = { conceptos: true, formulariosRecibo: true, formulariosLibro: true, contabilidad: true };

// Copia conceptos (fórmulas, aportes) y diseño de recibo/libro de una empresa a otra —
// para que una empresa nueva no arranque con todo vacío (ver memoria
// project_multiempresa_filtro_faltante: esas tablas son por-empresa, el resto de
// catálogos ya es global y no hace falta copiarlo). El usuario elige qué categorías
// copiar — por defecto las tres.
const SIN_EMPRESAS = [];

export default function CopiarConfiguracionPage() {
  const { data: empresas = SIN_EMPRESAS } = useEmpresas({ errorMessage: null });
  const queryClient = useQueryClient();
  const [origenId, setOrigenId] = useState(null);
  const [destinoId, setDestinoId] = useState(null);
  const [incluir, setIncluir] = useState(INCLUIR_TODO);
  const [tieneConfig, setTieneConfig] = useState(null);
  const [checking, setChecking] = useState(false);
  const [copiando, setCopiando] = useState(false);
  const [modoDialogVisible, setModoDialogVisible] = useState(false);
  const toast = useNotificar();

  useEffect(() => {
    if (!destinoId) {
      setTieneConfig(null);
      return;
    }
    setChecking(true);
    api
      .tieneConfiguracion(destinoId)
      .then(res => setTieneConfig(res.data.resultado.tieneConfiguracion))
      .catch(() => setTieneConfig(null))
      .finally(() => setChecking(false));
  }, [destinoId]);

  const origenOptions = empresas.filter(e => e.id !== destinoId).map(e => ({ label: e.razon_social, value: e.id }));
  const destinoOptions = empresas.filter(e => e.id !== origenId).map(e => ({ label: e.razon_social, value: e.id }));

  const categoriasSeleccionadas = CATEGORIAS.filter(c => incluir[c.clave]);
  const categoriasEnConflicto = tieneConfig ? categoriasSeleccionadas.filter(c => tieneConfig[c.clave]) : [];

  function toggleCategoria(clave) {
    setIncluir(prev => ({ ...prev, [clave]: !prev[clave] }));
  }

  function handleCopiarClick() {
    if (!origenId || !destinoId) {
      toast.current.show({
        severity: 'warn',
        summary: 'Atención',
        detail: 'Elegí la empresa de origen y la de destino',
      });
      return;
    }
    if (!categoriasSeleccionadas.length) {
      toast.current.show({ severity: 'warn', summary: 'Atención', detail: 'Elegí al menos una categoría para copiar' });
      return;
    }
    if (categoriasEnConflicto.length) {
      setModoDialogVisible(true);
    } else {
      ejecutarCopia('reemplazar');
    }
  }

  async function ejecutarCopia(modo) {
    setModoDialogVisible(false);
    setCopiando(true);
    try {
      await api.copiarConfiguracion(destinoId, origenId, modo, incluir);
      toast.current.show({ severity: 'success', summary: 'OK', detail: 'Configuración copiada' });
      for (const recurso of ['conceptos', 'cuentas', 'centrosCosto', 'modelosAsiento']) {
        queryClient.invalidateQueries({ queryKey: [recurso, destinoId] });
      }
      api
        .tieneConfiguracion(destinoId)
        .then(res => setTieneConfig(res.data.resultado.tieneConfiguracion))
        .catch(() => {});
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'No se pudo copiar la configuración';
      toast.current.show({ severity: 'error', summary: 'Error', detail: msg });
    } finally {
      setCopiando(false);
    }
  }

  return (
    <div className="page-empresas">
      <div className="page-header-row">
        <BotonVolver />
        <h2 className="page-title">
          <i className="fa-solid fa-copy" /> Copiar Configuración
        </h2>
      </div>

      <p className="copiar-config-intro">
        Copia la configuración de una empresa hacia otra. No copia empleados, recibos, ejercicios, asientos ni ningún
        otro dato transaccional.
      </p>

      <div className="form-grid">
        <div className="form-field">
          <label>Empresa origen</label>
          <Dropdown
            value={origenId}
            options={origenOptions}
            onChange={e => setOrigenId(e.value)}
            placeholder="Seleccionar empresa de origen"
            filter
            showClear
            style={{ width: '320px' }}
          />
        </div>
        <div className="form-field">
          <label>Empresa destino</label>
          <Dropdown
            value={destinoId}
            options={destinoOptions}
            onChange={e => setDestinoId(e.value)}
            placeholder="Seleccionar empresa de destino"
            filter
            showClear
            style={{ width: '320px' }}
          />
        </div>
      </div>

      <div className="copiar-config-titulo" id="copiar-config-titulo">
        Qué copiar
      </div>
      <div className="copiar-config-categorias" role="group" aria-labelledby="copiar-config-titulo">
        {CATEGORIAS.map(c => (
          <label
            key={c.clave}
            htmlFor={c.clave}
            className={`copiar-config-tarjeta${incluir[c.clave] ? ' copiar-config-tarjeta--activa' : ''}`}
          >
            <i className={`${c.icono} copiar-config-tarjeta-icono`} aria-hidden="true" />
            <span className="copiar-config-tarjeta-texto">
              <span className="copiar-config-tarjeta-nombre">{c.label}</span>
              <span className="copiar-config-tarjeta-detalle">{c.detalle}</span>
              {tieneConfig?.[c.clave] && <span className="copiar-config-badge">ya tiene datos</span>}
            </span>
            <Checkbox inputId={c.clave} checked={incluir[c.clave]} onChange={() => toggleCategoria(c.clave)} />
          </label>
        ))}
      </div>

      {checking && <p className="copiar-config-status">Verificando configuración actual de la empresa destino…</p>}

      <div className="copiar-config-actions">
        <Button
          label="Copiar configuración"
          icon="fa-solid fa-copy"
          onClick={handleCopiarClick}
          loading={copiando}
          disabled={checking}
        />
      </div>

      <Dialog
        visible={modoDialogVisible}
        onHide={() => setModoDialogVisible(false)}
        header="Ya hay configuración cargada"
        style={{ width: '480px' }}
        modal
        draggable={false}
        resizable={false}
      >
        <p>
          La empresa destino ya tiene {categoriasEnConflicto.map(c => c.label).join(', ')} cargado
          {categoriasEnConflicto.length > 1 ? 's' : ''}. ¿Cómo querés proceder con esas categorías?
        </p>
        <ul className="copiar-config-modo-lista">
          <li>
            <strong>Reemplazar:</strong> borra la configuración actual del destino y la reemplaza por la del origen.
          </li>
          <li>
            <strong>Combinar:</strong> agrega solo lo que falte, sin tocar lo que ya está cargado.
          </li>
        </ul>
        <div className="dialog-footer-btns mt-2">
          <Button
            label="Cancelar"
            icon="fa-solid fa-xmark"
            className="p-button-text"
            onClick={() => setModoDialogVisible(false)}
            disabled={copiando}
          />
          <Button
            label="Combinar"
            icon="fa-solid fa-object-ungroup"
            className="p-button-outlined"
            onClick={() => ejecutarCopia('combinar')}
            loading={copiando}
          />
          <Button
            label="Reemplazar"
            icon="fa-solid fa-triangle-exclamation"
            className="p-button-danger"
            onClick={() => ejecutarCopia('reemplazar')}
            loading={copiando}
          />
        </div>
      </Dialog>
    </div>
  );
}
