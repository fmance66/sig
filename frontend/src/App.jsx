import { lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppLayout from './layout/AppLayout';
import Home from './pages/Home';
import LoginPage from './pages/auth/LoginPage';
import RequireAuth from './routes/RequireAuth';
import { EmpresaProvider } from './context/EmpresaContext';
import { AuthProvider } from './context/AuthContext';
import { NotificacionesProvider } from './context/NotificacionesContext';
import { QueryProvider } from './context/QueryProvider';

const EstadisticasPage = lazy(() => import('./pages/EstadisticasPage'));
const AyudaPage = lazy(() => import('./pages/ayuda/AyudaPage'));
const EmpleadosPage = lazy(() => import('./pages/sueldos/EmpleadosPage'));
const ConceptosPage = lazy(() => import('./pages/sueldos/conceptos/ConceptosPage'));
const FormulasPage = lazy(() => import('./pages/sueldos/conceptos/FormulasPage'));
const GruposDeConceptosPage = lazy(() => import('./pages/sueldos/conceptos/GruposDeConceptosPage'));
const ConceptoGeneralPage = lazy(() => import('./pages/sueldos/conceptos/ConceptoGeneralPage'));
const ClasesConceptoPage = lazy(() => import('./pages/sueldos/conceptos/ClasesConceptoPage'));
const TablasPage = lazy(() => import('./pages/sueldos/conceptos/TablasPage'));
const TiposTablaPage = lazy(() => import('./pages/sueldos/conceptos/TiposTablaPage'));
const NovedadesPage = lazy(() => import('./pages/sueldos/novedades/NovedadesPage'));
const NovedadesPorTablaPage = lazy(() => import('./pages/sueldos/novedades/NovedadesPorTablaPage'));
const NovedadesSecuencialesPage = lazy(() => import('./pages/sueldos/novedades/NovedadesSecuencialesPage'));
const NovedadesAutomaticasPage = lazy(() => import('./pages/sueldos/novedades/NovedadesAutomaticasPage'));
const TipoNovedadPage = lazy(() => import('./pages/sueldos/novedades/TipoNovedadPage'));
const EliminarNovedadesPage = lazy(() => import('./pages/sueldos/novedades/EliminarNovedadesPage'));
const HistorialesPage = lazy(() => import('./pages/sueldos/historial/HistorialesPage'));
const HistorialesEmpleadoPage = lazy(() => import('./pages/sueldos/historial/HistorialesEmpleadoPage'));
const HistorialesAutomaticosPage = lazy(() => import('./pages/sueldos/historial/HistorialesAutomaticosPage'));
const CampoHistorialPage = lazy(() => import('./pages/sueldos/historial/CampoHistorialPage'));
const EliminarHistorialesPage = lazy(() => import('./pages/sueldos/historial/EliminarHistorialesPage'));
const EliminarHistorialesEmpleadoPage = lazy(() => import('./pages/sueldos/historial/EliminarHistorialesEmpleadoPage'));
const MotivoAusentismoPage = lazy(() => import('./pages/sueldos/asistencia/MotivoAusentismoPage'));
const AusentismoPage = lazy(() => import('./pages/sueldos/asistencia/AusentismoPage'));
const PresentismoPage = lazy(() => import('./pages/sueldos/asistencia/PresentismoPage'));
const JornadaLaboralPage = lazy(() => import('./pages/sueldos/asistencia/JornadaLaboralPage'));
const FeriadosPage = lazy(() => import('./pages/sueldos/asistencia/FeriadosPage'));
const LiquidacionesPage = lazy(() => import('./pages/sueldos/liquidaciones/LiquidacionesPage'));
const RecibosPage = lazy(() => import('./pages/sueldos/liquidaciones/RecibosPage'));
const ReciboEmpleadoPage = lazy(() => import('./pages/sueldos/liquidaciones/ReciboEmpleadoPage'));
const RecibosAutomaticosPage = lazy(() => import('./pages/sueldos/liquidaciones/RecibosAutomaticosPage'));
const RecibosRecalculadosPage = lazy(() => import('./pages/sueldos/liquidaciones/RecibosRecalculadosPage'));
const ContribucionesPage = lazy(() => import('./pages/sueldos/liquidaciones/ContribucionesPage'));
const EliminacionMasivaPage = lazy(() => import('./pages/sueldos/liquidaciones/EliminacionMasivaPage'));
const ConceptosPorGrupoPage = lazy(() => import('./pages/sueldos/informes/ConceptosPorGrupoPage'));
const ConceptosAcumuladosPage = lazy(() => import('./pages/sueldos/informes/ConceptosAcumuladosPage'));
const ConceptosPorEmpleadoPage = lazy(() => import('./pages/sueldos/informes/ConceptosPorEmpleadoPage'));
const ConceptosPorReciboPage = lazy(() => import('./pages/sueldos/informes/ConceptosPorReciboPage'));
const RemuneracionPorConceptosPage = lazy(() => import('./pages/sueldos/informes/RemuneracionPorConceptosPage'));
const RemuneracionPorEmpleadosPage = lazy(() => import('./pages/sueldos/informes/RemuneracionPorEmpleadosPage'));
const RemuneracionPorGruposPage = lazy(() => import('./pages/sueldos/informes/RemuneracionPorGruposPage'));
const RecibosAgrupadosPeriodoPage = lazy(() => import('./pages/sueldos/informes/RecibosAgrupadosPeriodoPage'));
const RecibosAgrupadosEmpleadoPage = lazy(() => import('./pages/sueldos/informes/RecibosAgrupadosEmpleadoPage'));
const RecibosSueldoPage = lazy(() => import('./pages/sueldos/informes/RecibosSueldoPage'));
const LibroSueldoPage = lazy(() => import('./pages/sueldos/informes/LibroSueldoPage'));
const DisenoRecibosSueldoPage = lazy(() => import('./pages/sueldos/informes/DisenoRecibosSueldoPage'));
const DisenoLibroSueldosPage = lazy(() => import('./pages/sueldos/informes/DisenoLibroSueldosPage'));
const InformesPersonalizadosPage = lazy(() => import('./pages/sueldos/informes/InformesPersonalizadosPage'));
const DisenoInformesPersonalizadosPage = lazy(
  () => import('./pages/sueldos/informes/DisenoInformesPersonalizadosPage'),
);
const LsdConceptosPage = lazy(() => import('./pages/sueldos/exportacion/LsdConceptosPage'));
const LsdLiquidacionPage = lazy(() => import('./pages/sueldos/exportacion/LsdLiquidacionPage'));
const LsdTopesPage = lazy(() => import('./pages/sueldos/exportacion/LsdTopesPage'));
const PlanDeCuentasPage = lazy(() => import('./pages/contabilidad/PlanDeCuentasPage'));
const ListadoCuentasPage = lazy(() => import('./pages/contabilidad/ListadoCuentasPage'));
const CentrosDeCostoPage = lazy(() => import('./pages/contabilidad/CentrosDeCostoPage'));
const LeyendasPage = lazy(() => import('./pages/contabilidad/LeyendasPage'));
const EjerciciosPage = lazy(() => import('./pages/contabilidad/EjerciciosPage'));
const AsientoAperturaPage = lazy(() => import('./pages/contabilidad/AsientoAperturaPage'));
const AsientoCierrePage = lazy(() => import('./pages/contabilidad/AsientoCierrePage'));
const CoeficientesPage = lazy(() => import('./pages/contabilidad/CoeficientesPage'));
const AjusteInflacionPage = lazy(() => import('./pages/contabilidad/AjusteInflacionPage'));
const ListadoAsientosPage = lazy(() => import('./pages/contabilidad/ListadoAsientosPage'));
const UnionAsientosPage = lazy(() => import('./pages/contabilidad/UnionAsientosPage'));
const RenumeracionAsientosPage = lazy(() => import('./pages/contabilidad/RenumeracionAsientosPage'));
const ListadoAsientosModeloPage = lazy(() => import('./pages/contabilidad/ListadoAsientosModeloPage'));
const AsientosDesbalanceadosPage = lazy(() => import('./pages/contabilidad/AsientosDesbalanceadosPage'));
const InformeMayorCuentasPage = lazy(() => import('./pages/contabilidad/InformeMayorCuentasPage'));
const InformeBalanceGeneralPage = lazy(() => import('./pages/contabilidad/InformeBalanceGeneralPage'));
const InformeBalanceSumasSaldosPage = lazy(() => import('./pages/contabilidad/InformeBalanceSumasSaldosPage'));
const InformeLibroDiarioAcumuladoPage = lazy(() => import('./pages/contabilidad/InformeLibroDiarioAcumuladoPage'));
const InformeLibroCentrosCostoPage = lazy(() => import('./pages/contabilidad/InformeLibroCentrosCostoPage'));
const InformeBalanceCentrosCostoPage = lazy(() => import('./pages/contabilidad/InformeBalanceCentrosCostoPage'));
const ImpuestosPage = lazy(() => import('./pages/iva/ImpuestosPage'));
const CondicionVentaPage = lazy(() => import('./pages/iva/CondicionVentaPage'));
const ModalidadesPage = lazy(() => import('./pages/iva/ModalidadesPage'));
const PuntosVentaPage = lazy(() => import('./pages/iva/PuntosVentaPage'));
const TipoComprobantePage = lazy(() => import('./pages/iva/TipoComprobantePage'));
const ModeloComprobantePage = lazy(() => import('./pages/iva/ModeloComprobantePage'));
const ListadoPersonasPage = lazy(() => import('./pages/iva/ListadoPersonasPage'));
const ListadoItemsPage = lazy(() => import('./pages/iva/ListadoItemsPage'));
const PeriodosPage = lazy(() => import('./pages/iva/PeriodosPage'));
const ListadoComprobantesIvaPage = lazy(() => import('./pages/iva/ListadoComprobantesIvaPage'));
const InformeLibroIvaPage = lazy(() => import('./pages/iva/InformeLibroIvaPage'));
const InformeResumenIvaPage = lazy(() => import('./pages/iva/InformeResumenIvaPage'));
const InformeDeclaracionJuradaIvaPage = lazy(() => import('./pages/iva/InformeDeclaracionJuradaIvaPage'));
const InformeComprobantesIvaPage = lazy(() => import('./pages/iva/InformeComprobantesIvaPage'));
const InformeRubrosIvaPage = lazy(() => import('./pages/iva/InformeRubrosIvaPage'));
const InformeProvinciasIvaPage = lazy(() => import('./pages/iva/InformeProvinciasIvaPage'));
const InformeItemsIvaPage = lazy(() => import('./pages/iva/InformeItemsIvaPage'));
const InformeItemsPorComprobantePage = lazy(() => import('./pages/iva/InformeItemsPorComprobantePage'));
const ListadoFormulasAsientoPage = lazy(() => import('./pages/iva/ListadoFormulasAsientoPage'));
const EmpresasPage = lazy(() => import('./pages/configuracion/EmpresasPage'));
const CopiarConfiguracionPage = lazy(() => import('./pages/configuracion/CopiarConfiguracionPage'));
const GenerarCopiaPage = lazy(() => import('./pages/configuracion/GenerarCopiaPage'));
const RestaurarCopiaPage = lazy(() => import('./pages/configuracion/RestaurarCopiaPage'));
const ConveniosPage = lazy(() => import('./pages/configuracion/ConveniosPage'));
const ObrasSocialesPage = lazy(() => import('./pages/configuracion/ObrasSocialesPage'));
const SindicatosPage = lazy(() => import('./pages/configuracion/SindicatosPage'));
const SituacionRevistaPage = lazy(() => import('./pages/configuracion/SituacionRevistaPage'));
const CondicionLaboralPage = lazy(() => import('./pages/configuracion/CondicionLaboralPage'));
const ActividadLaboralPage = lazy(() => import('./pages/configuracion/ActividadLaboralPage'));
const ModalidadContratoPage = lazy(() => import('./pages/configuracion/ModalidadContratoPage'));
const IncapacidadPage = lazy(() => import('./pages/configuracion/IncapacidadPage'));
const CodigoZonaPage = lazy(() => import('./pages/configuracion/CodigoZonaPage'));
const MonedaPage = lazy(() => import('./pages/configuracion/MonedaPage'));
const LocalidadPage = lazy(() => import('./pages/configuracion/LocalidadPage'));
const PaisPage = lazy(() => import('./pages/configuracion/PaisPage'));
const ProyectoPage = lazy(() => import('./pages/configuracion/ProyectoPage'));
const UsuariosPage = lazy(() => import('./pages/configuracion/UsuariosPage'));
const GruposPage = lazy(() => import('./pages/configuracion/GruposPage'));
const PermisosPage = lazy(() => import('./pages/configuracion/PermisosPage'));
const SesionesPage = lazy(() => import('./pages/configuracion/SesionesPage'));

export default function App() {
  return (
    <NotificacionesProvider>
      <QueryProvider>
        <AuthProvider>
          <EmpresaProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route element={<RequireAuth />}>
                  <Route path="/" element={<AppLayout />}>
                    <Route index element={<Home />} />
                    <Route path="estadisticas" element={<EstadisticasPage />} />
                    <Route path="sueldos/estadisticas" element={<EstadisticasPage modulo="sueldos" />} />
                    <Route path="contabilidad/estadisticas" element={<EstadisticasPage modulo="contabilidad" />} />
                    <Route path="iva/estadisticas" element={<EstadisticasPage modulo="iva" />} />
                    {/* sueldos */}
                    <Route path="sueldos/empleados" element={<EmpleadosPage />} />
                    <Route path="sueldos/empleados/:id" element={<div>Ficha de empleado</div>} />
                    <Route path="sueldos/liquidaciones" element={<LiquidacionesPage />} />
                    <Route path="sueldos/liquidaciones/recibos" element={<RecibosPage />} />
                    <Route path="sueldos/liquidaciones/recibo" element={<ReciboEmpleadoPage />} />
                    <Route
                      path="sueldos/liquidaciones/recibo/:periodo/:empleado/:numero"
                      element={<ReciboEmpleadoPage />}
                    />
                    <Route path="sueldos/liquidaciones/recibos-automaticos" element={<RecibosAutomaticosPage />} />
                    <Route path="sueldos/liquidaciones/recibos-recalculados" element={<RecibosRecalculadosPage />} />
                    <Route
                      path="sueldos/liquidaciones/contribuciones"
                      element={<ContribucionesPage columna="CONTRIBUCION" />}
                    />
                    <Route
                      path="sueldos/liquidaciones/auxiliares"
                      element={<ContribucionesPage columna="AUXILIAR" />}
                    />
                    <Route path="sueldos/liquidaciones/eliminacion-masiva" element={<EliminacionMasivaPage />} />
                    <Route path="sueldos/conceptos" element={<ConceptosPage />} />
                    <Route path="sueldos/conceptos/formulas" element={<FormulasPage />} />
                    <Route path="sueldos/conceptos/grupos" element={<GruposDeConceptosPage />} />
                    <Route path="sueldos/conceptos/general" element={<ConceptoGeneralPage />} />
                    <Route path="sueldos/conceptos/clases" element={<ClasesConceptoPage />} />
                    <Route path="sueldos/conceptos/tablas" element={<TablasPage />} />
                    <Route path="sueldos/conceptos/tipos-tabla" element={<TiposTablaPage />} />
                    <Route path="sueldos/novedades" element={<NovedadesPage />} />
                    <Route path="sueldos/novedades/por-tabla" element={<NovedadesPorTablaPage />} />
                    <Route path="sueldos/novedades/secuenciales" element={<NovedadesSecuencialesPage />} />
                    <Route path="sueldos/novedades/automaticas" element={<NovedadesAutomaticasPage />} />
                    <Route path="sueldos/novedades/tipos" element={<TipoNovedadPage />} />
                    <Route path="sueldos/novedades/eliminar" element={<EliminarNovedadesPage />} />
                    <Route path="sueldos/historial" element={<HistorialesPage />} />
                    <Route path="sueldos/historial/empleado" element={<HistorialesEmpleadoPage />} />
                    <Route path="sueldos/historial/automaticos" element={<HistorialesAutomaticosPage />} />
                    <Route path="sueldos/historial/campos" element={<CampoHistorialPage />} />
                    <Route path="sueldos/historial/eliminar" element={<EliminarHistorialesPage />} />
                    <Route path="sueldos/historial/empleado/eliminar" element={<EliminarHistorialesEmpleadoPage />} />
                    <Route path="sueldos/asistencia/motivos-ausentismo" element={<MotivoAusentismoPage />} />
                    <Route path="sueldos/asistencia/ausentismo" element={<AusentismoPage />} />
                    <Route path="sueldos/asistencia/presentismo" element={<PresentismoPage />} />
                    <Route path="sueldos/asistencia/jornada-laboral" element={<JornadaLaboralPage />} />
                    <Route path="sueldos/asistencia/feriados" element={<FeriadosPage />} />
                    {/* informes */}
                    <Route path="sueldos/informes/conceptos-por-grupo" element={<ConceptosPorGrupoPage />} />
                    <Route path="sueldos/informes/conceptos-acumulados" element={<ConceptosAcumuladosPage />} />
                    <Route path="sueldos/informes/conceptos-por-empleado" element={<ConceptosPorEmpleadoPage />} />
                    <Route path="sueldos/informes/conceptos-por-recibo" element={<ConceptosPorReciboPage />} />
                    <Route
                      path="sueldos/informes/remuneracion-por-conceptos"
                      element={<RemuneracionPorConceptosPage />}
                    />
                    <Route
                      path="sueldos/informes/remuneracion-por-empleados"
                      element={<RemuneracionPorEmpleadosPage />}
                    />
                    <Route path="sueldos/informes/remuneracion-por-grupos" element={<RemuneracionPorGruposPage />} />
                    <Route
                      path="sueldos/informes/recibos-agrupados-periodo"
                      element={<RecibosAgrupadosPeriodoPage />}
                    />
                    <Route
                      path="sueldos/informes/recibos-agrupados-empleado"
                      element={<RecibosAgrupadosEmpleadoPage />}
                    />
                    <Route path="sueldos/informes/recibos-sueldo" element={<RecibosSueldoPage />} />
                    <Route path="sueldos/informes/libro-sueldos" element={<LibroSueldoPage />} />
                    <Route path="sueldos/informes/diseno-recibos-sueldo" element={<DisenoRecibosSueldoPage />} />
                    <Route path="sueldos/informes/diseno-libro-sueldos" element={<DisenoLibroSueldosPage />} />
                    <Route path="sueldos/informes/personalizados" element={<InformesPersonalizadosPage />} />
                    <Route
                      path="sueldos/informes/diseno-personalizados"
                      element={<DisenoInformesPersonalizadosPage />}
                    />

                    {/* exportación */}
                    <Route path="sueldos/exportacion/lsd-conceptos" element={<LsdConceptosPage />} />
                    <Route path="sueldos/exportacion/lsd-liquidacion" element={<LsdLiquidacionPage />} />
                    <Route path="sueldos/exportacion/lsd-topes" element={<LsdTopesPage />} />
                    {/* contabilidad */}
                    <Route path="contabilidad/plan-cuentas" element={<PlanDeCuentasPage />} />
                    <Route path="contabilidad/cuentas" element={<ListadoCuentasPage />} />
                    <Route path="contabilidad/centros-costo" element={<CentrosDeCostoPage />} />
                    <Route path="contabilidad/leyendas" element={<LeyendasPage />} />
                    <Route path="contabilidad/ejercicios" element={<EjerciciosPage />} />
                    <Route path="contabilidad/ejercicios/asiento-apertura" element={<AsientoAperturaPage />} />
                    <Route path="contabilidad/ejercicios/asiento-cierre" element={<AsientoCierrePage />} />
                    <Route path="contabilidad/ejercicios/coeficientes" element={<CoeficientesPage />} />
                    <Route path="contabilidad/ejercicios/ajuste-inflacion" element={<AjusteInflacionPage />} />
                    <Route path="contabilidad/asientos" element={<ListadoAsientosPage />} />
                    <Route path="contabilidad/union-asientos" element={<UnionAsientosPage />} />
                    <Route path="contabilidad/asientos-renumeracion" element={<RenumeracionAsientosPage />} />
                    <Route path="contabilidad/asientos-modelo" element={<ListadoAsientosModeloPage />} />
                    <Route path="contabilidad/asientos-desbalanceados" element={<AsientosDesbalanceadosPage />} />
                    <Route path="contabilidad/informes/mayor-cuentas" element={<InformeMayorCuentasPage />} />
                    <Route path="contabilidad/informes/balance-general" element={<InformeBalanceGeneralPage />} />
                    <Route
                      path="contabilidad/informes/balance-sumas-saldos"
                      element={<InformeBalanceSumasSaldosPage />}
                    />
                    <Route
                      path="contabilidad/informes/libro-diario-acumulado"
                      element={<InformeLibroDiarioAcumuladoPage />}
                    />
                    <Route
                      path="contabilidad/informes/libro-centros-costo"
                      element={<InformeLibroCentrosCostoPage />}
                    />
                    <Route
                      path="contabilidad/informes/balance-centros-costo"
                      element={<InformeBalanceCentrosCostoPage />}
                    />
                    {/* iva */}
                    <Route path="iva/compras/comprobantes" element={<ListadoComprobantesIvaPage modulo="COMPRA" />} />
                    <Route path="iva/compras/proveedores" element={<ListadoPersonasPage modulo="COMPRA" />} />
                    <Route path="iva/compras/items" element={<ListadoItemsPage modulo="COMPRA" />} />
                    <Route path="iva/ventas/comprobantes" element={<ListadoComprobantesIvaPage modulo="VENTA" />} />
                    <Route path="iva/ventas/clientes" element={<ListadoPersonasPage modulo="VENTA" />} />
                    <Route path="iva/ventas/items" element={<ListadoItemsPage modulo="VENTA" />} />
                    <Route path="iva/periodos" element={<PeriodosPage />} />
                    <Route path="iva/informes/libro" element={<InformeLibroIvaPage />} />
                    <Route path="iva/informes/resumen" element={<InformeResumenIvaPage />} />
                    <Route path="iva/informes/ddjj" element={<InformeDeclaracionJuradaIvaPage />} />
                    <Route path="iva/informes/comprobantes" element={<InformeComprobantesIvaPage />} />
                    <Route path="iva/informes/rubros" element={<InformeRubrosIvaPage />} />
                    <Route path="iva/informes/provincias" element={<InformeProvinciasIvaPage />} />
                    <Route path="iva/informes/items" element={<InformeItemsIvaPage />} />
                    <Route path="iva/informes/items-por-comprobante" element={<InformeItemsPorComprobantePage />} />
                    <Route path="iva/formulas-asiento" element={<ListadoFormulasAsientoPage />} />
                    <Route path="iva/tablas/impuestos" element={<ImpuestosPage />} />
                    <Route path="iva/tablas/condicion-venta" element={<CondicionVentaPage />} />
                    <Route path="iva/tablas/modalidades" element={<ModalidadesPage />} />
                    <Route path="iva/tablas/tipo-comprobante" element={<TipoComprobantePage />} />
                    <Route path="iva/tablas/modelo-comprobante" element={<ModeloComprobantePage />} />
                    <Route path="iva/tablas/punto-venta" element={<PuntosVentaPage />} />
                    {/* ayuda */}
                    <Route path="ayuda" element={<AyudaPage />} />
                    {/* configuracion */}
                    <Route path="configuracion/empresas" element={<EmpresasPage />} />
                    <Route path="configuracion/empresas/copiar-configuracion" element={<CopiarConfiguracionPage />} />
                    <Route path="configuracion/empresas/generar-copia" element={<GenerarCopiaPage />} />
                    <Route path="configuracion/empresas/restaurar-copia" element={<RestaurarCopiaPage />} />
                    <Route path="configuracion/convenios" element={<ConveniosPage />} />
                    <Route path="configuracion/obras-sociales" element={<ObrasSocialesPage />} />
                    <Route path="configuracion/sindicatos" element={<SindicatosPage />} />
                    <Route path="configuracion/afip/situacion-revista" element={<SituacionRevistaPage />} />
                    <Route path="configuracion/afip/condicion-laboral" element={<CondicionLaboralPage />} />
                    <Route path="configuracion/afip/actividad-laboral" element={<ActividadLaboralPage />} />
                    <Route path="configuracion/afip/modalidad-contrato" element={<ModalidadContratoPage />} />
                    <Route path="configuracion/afip/incapacidad" element={<IncapacidadPage />} />
                    <Route path="configuracion/afip/codigo-zona" element={<CodigoZonaPage />} />
                    <Route path="configuracion/comunes/monedas" element={<MonedaPage />} />
                    <Route path="configuracion/comunes/localidades" element={<LocalidadPage />} />
                    <Route path="configuracion/comunes/paises" element={<PaisPage />} />
                    <Route path="configuracion/comunes/proyectos" element={<ProyectoPage />} />
                    {/* seguridad */}
                    <Route path="configuracion/seguridad/usuarios" element={<UsuariosPage />} />
                    <Route path="configuracion/seguridad/grupos" element={<GruposPage />} />
                    <Route path="configuracion/seguridad/permisos" element={<PermisosPage />} />
                    <Route path="configuracion/seguridad/sesiones" element={<SesionesPage />} />
                  </Route>
                </Route>
              </Routes>
            </BrowserRouter>
          </EmpresaProvider>
        </AuthProvider>
      </QueryProvider>
    </NotificacionesProvider>
  );
}
