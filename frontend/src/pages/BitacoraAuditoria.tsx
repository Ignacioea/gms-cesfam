import React, { useState } from 'react';
import { 
  ShieldCheck, Filter, User, Activity, Clock, Search, 
  ChevronDown, ChevronUp, FileText, CheckCircle2, 
  RefreshCw, Download, Database, Layers, ArrowRight, KeyRound, UploadCloud, Settings2
} from 'lucide-react';
import { useBitacoraAuditoriaQuery } from '../api/queries';
import SelectorFecha from '../components/SelectorFecha';

interface UsuarioDetalle {
  id: number;
  rut: string;
  nombres: string;
  apellidos: string;
  email: string;
}

interface RegistroAuditoria {
  id: number;
  accion: string;
  rol_usuario: string;
  tabla_afectada: string;
  valor_anterior: any;
  valor_nuevo: any;
  fecha_hora: string;
  ip_origen: string;
  usuario: number | null;
  usuario_detalle?: UsuarioDetalle | null;
}

const ACCIONES_LABEL: Record<string, { label: string; color: string }> = {
  ACTUALIZAR_MI_PERFIL: { label: 'Actualización de Perfil / Contraseña', color: 'bg-sky-50 text-sky-800 border-sky-200' },
  ACTUALIZAR_POBLACION_DENOMINADORES: { label: 'Actualización de Población FONASA', color: 'bg-blue-50 text-blue-800 border-blue-200' },
  PARAMETRIZAR_META_CELDA: { label: 'Calibración de Meta / Celda REM', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  CARGA_REM: { label: 'Carga de Planilla REM Serie A', color: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  CREAR_USUARIO: { label: 'Creación de Usuario', color: 'bg-purple-50 text-purple-800 border-purple-200' },
  MODIFICAR_USUARIO: { label: 'Modificación de Usuario', color: 'bg-amber-50 text-amber-800 border-amber-200' },
  ELIMINAR_USUARIO: { label: 'Eliminación de Usuario', color: 'bg-rose-50 text-rose-800 border-rose-200' },
  LOGIN: { label: 'Inicio de Sesión', color: 'bg-slate-50 text-slate-800 border-slate-200' },
};

const MODULOS_LABEL: Record<string, string> = {
  Usuario: 'Cuenta de Funcionario',
  RemArchivo: 'Planillas REM Serie A',
  PoblacionAnual: 'Población y Denominadores FONASA',
  Indicador_ComponenteDato: 'Metas e Indicadores Clínicos',
  MetaValor: 'Metas Anuales',
  ComponenteDato: 'Fórmulas y Celdas REM',
};

const CAMPOS_LABEL: Record<string, string> = {
  nombres: 'Nombres',
  apellidos: 'Apellidos',
  password_actualizada: 'Cambio de Contraseña',
  archivo: 'Archivo Cargado',
  mes: 'Mes del Período',
  year: 'Año del Período',
  hojas: 'Hojas Clínicas Validadas',
  establecimiento: 'Establecimiento de Salud',
  estado: 'Estado de Validación',
  indicador: 'Código del Indicador',
  meta_valor: 'Meta Anual Comprometida',
  ponderacion: 'Ponderación IAAPS (%)',
  num_hoja: 'Hoja REM Asignada',
  num_celda: 'Celda REM Asignada',
  anio: 'Año Aplicado',
  poblacion_total: 'Población Total Inscrita (FONASA)',
  mujeres_20_64: 'Mujeres 20-64 años (EMPA)',
  hombres_20_64: 'Hombres 20-64 años (EMPA)',
  adultos_mayores_65: 'Adultos Mayores 65+ años',
  mujeres_25_64_pap: 'Mujeres 25-64 años (PAP)',
  ninos_12_23_meses: 'Niños 12-23 meses (EDPM)',
  adolescentes_10_19: 'Adolescentes 10-19 años',
  prevalencia_dm2: 'Población Diabética Estimada (DM2)',
  prevalencia_hta: 'Población Hipertensa Estimada (HTA)',
  ninos_menores_3_caries: 'Niños menores de 3 años (Caries)',
};

const MESES_NOMBRE = ['', 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

function formatearValorCampo(clave: string, valor: any): string {
  if (valor === null || valor === undefined || valor === '') return '—';
  if (typeof valor === 'boolean') return valor ? 'Sí (Actualizada)' : 'No modificada';
  if (clave === 'mes' && typeof valor === 'number' && MESES_NOMBRE[valor]) {
    return `${MESES_NOMBRE[valor]} (${valor})`;
  }
  if (clave === 'estado' && valor === 'VALIDO') return 'Válido y Procesado';
  if (clave === 'ponderacion' || clave === 'meta_valor') return String(valor);
  if (
    typeof valor === 'string' &&
    /^\d+(\.\d+)?$/.test(valor) &&
    !['anio', 'year', 'mes', 'hojas', 'indicador'].includes(clave)
  ) {
    const num = parseFloat(valor);
    return Number.isInteger(num) ? num.toLocaleString('es-CL') : num.toLocaleString('es-CL', { maximumFractionDigits: 2 });
  }
  if (typeof valor === 'object') return JSON.stringify(valor);
  return String(valor);
}

function construirResumenEvento(r: RegistroAuditoria): string {
  const nuevo = r.valor_nuevo && typeof r.valor_nuevo === 'object' ? r.valor_nuevo : null;
  const anterior = r.valor_anterior && typeof r.valor_anterior === 'object' ? r.valor_anterior : null;

  if (r.accion === 'ACTUALIZAR_MI_PERFIL' && nuevo) {
    if (nuevo.password_actualizada) {
      return 'El funcionario actualizó su contraseña de acceso de forma segura desde Mi Cuenta.';
    }
    return 'El funcionario verificó o guardó ajustes en su cuenta personal.';
  }

  if (r.accion === 'CARGA_REM' && nuevo) {
    const mesNombre = nuevo.mes && MESES_NOMBRE[nuevo.mes] ? MESES_NOMBRE[nuevo.mes] : `Mes ${nuevo.mes || ''}`;
    return `Se cargó y validó la planilla «${nuevo.archivo || 'REM Serie A'}» para ${mesNombre} ${nuevo.year || ''} (${nuevo.hojas || 0} hojas procesadas).`;
  }

  if (r.accion === 'PARAMETRIZAR_META_CELDA' && nuevo) {
    const celda = nuevo.num_hoja && nuevo.num_celda ? ` · Celda REM ${nuevo.num_hoja}!${nuevo.num_celda}` : '';
    const meta = nuevo.meta_valor ? ` · Meta: ${nuevo.meta_valor}` : '';
    return `Se calibró el indicador ${nuevo.indicador || ''} para el año ${nuevo.anio || ''}${meta}${celda}.`;
  }

  if (r.accion === 'ACTUALIZAR_POBLACION_DENOMINADORES' && nuevo) {
    if (anterior) {
      const cambios = Object.keys(nuevo).filter((k) => String(anterior[k] ?? '') !== String(nuevo[k] ?? ''));
      if (cambios.length > 0) {
        const nombresCambios = cambios.slice(0, 3).map((k) => CAMPOS_LABEL[k] || k).join(', ');
        const extra = cambios.length > 3 ? ` y ${cambios.length - 3} más` : '';
        return `Se actualizaron ${cambios.length} parámetro(s) poblacional(es): ${nombresCambios}${extra}.`;
      }
      return 'Se verificaron y confirmaron los parámetros de población FONASA vigentes sin variaciones numéricas.';
    }
    return 'Se registraron los valores oficiales de población inscrita FONASA y denominadores.';
  }

  if (r.accion === 'CREAR_USUARIO') return 'Se registró una nueva cuenta de funcionario en el sistema.';
  if (r.accion === 'MODIFICAR_USUARIO') return 'Se modificaron permisos, estado o datos de un funcionario.';
  if (r.accion === 'ELIMINAR_USUARIO') return 'Se deshabilitó o eliminó una cuenta de funcionario.';
  if (r.accion === 'LOGIN') return 'El funcionario inició sesión correctamente en la plataforma.';

  return `Operación registrada sobre el módulo ${MODULOS_LABEL[r.tabla_afectada] || r.tabla_afectada}.`;
}

function getIconoAccion(accion: string) {
  if (accion === 'ACTUALIZAR_MI_PERFIL') return <KeyRound size={15} className="text-sky-600 shrink-0" />;
  if (accion === 'CARGA_REM') return <UploadCloud size={15} className="text-indigo-600 shrink-0" />;
  if (accion.includes('PARAMETRIZAR') || accion.includes('POBLACION')) return <Settings2 size={15} className="text-emerald-600 shrink-0" />;
  if (accion.includes('USUARIO')) return <User size={15} className="text-purple-600 shrink-0" />;
  return <Activity size={15} className="text-slate-600 shrink-0" />;
}

export default function BitacoraAuditoria() {
  const { data, isLoading: cargando, isError, refetch: cargarBitacora, isFetching } = useBitacoraAuditoriaQuery();
  const registros: RegistroAuditoria[] = data || [];
  const error = isError ? 'No se pudo cargar la bitácora de auditoría. Verifique sus permisos de acceso.' : '';

  // Filtros
  const [busquedaTexto, setBusquedaTexto] = useState('');
  const [filtroAccion, setFiltroAccion] = useState('Todas');
  const [filtroRol, setFiltroRol] = useState('Todos');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [idExpandido, setIdExpandido] = useState<number | null>(null);

  const toggleExpandir = (id: number) => {
    setIdExpandido(idExpandido === id ? null : id);
  };

  // Filtrado de registros en memoria
  const registrosFiltrados = registros.filter(r => {
    const nombre = r.usuario_detalle ? `${r.usuario_detalle.nombres} ${r.usuario_detalle.apellidos}` : 'Sistema Automático';
    const rut = r.usuario_detalle?.rut || '';
    const textoBuscar = `${nombre} ${rut} ${r.accion} ${r.tabla_afectada} ${r.ip_origen} ${r.rol_usuario}`.toLowerCase();
    
    const coincideTexto = busquedaTexto.trim() === '' || textoBuscar.includes(busquedaTexto.toLowerCase());
    const coincideAccion = filtroAccion === 'Todas' || r.accion === filtroAccion;
    const coincideRol = filtroRol === 'Todos' || r.rol_usuario.toLowerCase().includes(filtroRol.toLowerCase());

    let coincideFecha = true;
    if (fechaInicio) {
      coincideFecha = coincideFecha && r.fecha_hora >= fechaInicio;
    }
    if (fechaFin) {
      coincideFecha = coincideFecha && r.fecha_hora <= `${fechaFin}T23:59:59`;
    }

    return coincideTexto && coincideAccion && coincideRol && coincideFecha;
  });

  // Estadísticas rápidas
  const totalRegistros = registros.length;
  const eventosParametrizacion = registros.filter(r => r.accion.includes('PARAM') || r.accion.includes('POBLACION')).length;
  const eventosCargaRem = registros.filter(r => r.accion === 'CARGA_REM').length;

  // Exportar a CSV
  const exportarCSV = () => {
    if (registrosFiltrados.length === 0) {
      alert('No hay registros para exportar.');
      return;
    }
    const headers = ['ID', 'Fecha Hora', 'Accion', 'Rol', 'Funcionario', 'RUT', 'Tabla Afectada', 'IP Origen'];
    const rows = registrosFiltrados.map(r => [
      r.id,
      `"${r.fecha_hora}"`,
      `"${r.accion}"`,
      `"${r.rol_usuario}"`,
      `"${r.usuario_detalle ? `${r.usuario_detalle.nombres} ${r.usuario_detalle.apellidos}` : 'Sistema'}"`,
      `"${r.usuario_detalle?.rut || 'N/A'}"`,
      `"${r.tabla_afectada}"`,
      `"${r.ip_origen}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `bitacora_auditoria_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatearFecha = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleString('es-CL', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="w-full min-h-full bg-slate-50 p-6 md:p-8 space-y-6">
      
      {/* Cabecera del Módulo */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-black text-blue-950 mt-1">Bitácora Oficial de Auditoría</h3>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => cargarBitacora()}
            disabled={cargando}
            className="flex items-center gap-2 bg-slate-100 text-slate-700 hover:bg-slate-200 px-4 py-2.5 rounded-xl font-bold text-xs transition cursor-pointer"
            title="Recargar bitácora"
          >
            <RefreshCw size={15} className={cargando ? 'animate-spin' : ''} />
            Recargar
          </button>
          <button
            onClick={exportarCSV}
            className="flex items-center gap-2 bg-blue-950 text-white px-5 py-2.5 rounded-xl font-bold text-xs shadow hover:bg-blue-900 transition cursor-pointer"
          >
            <Download size={15} /> Exportar Bitácora CSV
          </button>
        </div>
      </div>

      {/* Tarjetas Resumen */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase">Total Eventos Auditados</span>
            <Activity className="text-blue-600" size={18} />
          </div>
          <h4 className="text-2xl font-black text-blue-950">{totalRegistros}</h4>
          <p className="text-[11px] text-slate-500">Registros inmutables de trazabilidad</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase">Cambios de Parametrización</span>
            <Layers className="text-emerald-600" size={18} />
          </div>
          <h4 className="text-2xl font-black text-emerald-600">{eventosParametrizacion}</h4>
          <p className="text-[11px] text-emerald-700 font-medium">Metas, celdas y denominadores FONASA</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase">Ingestas de Planillas REM</span>
            <Database className="text-indigo-600" size={18} />
          </div>
          <h4 className="text-2xl font-black text-indigo-900">{eventosCargaRem}</h4>
          <p className="text-[11px] text-indigo-700 font-medium">Cargas de Excel Serie A auditadas</p>
        </div>
      </div>

      {/* Barra de Búsqueda y Filtros con Fechas, Roles y Acciones */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-blue-950 uppercase tracking-wider pb-2 border-b border-slate-100">
          <Filter size={15} />
          <span>Filtros de Auditoría y Trazabilidad</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Búsqueda por texto */}
          <div className="lg:col-span-2">
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Buscar por Texto</label>
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                value={busquedaTexto}
                onChange={(e) => setBusquedaTexto(e.target.value)}
                placeholder="Funcionario, RUT, IP, tabla..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs bg-slate-50 font-semibold focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>
          </div>

          {/* Filtro por Acción */}
          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Tipo de Acción</label>
            <select
              value={filtroAccion}
              onChange={(e) => setFiltroAccion(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs bg-slate-50 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-900 cursor-pointer"
            >
              <option value="Todas">Todas las acciones</option>
              <option value="ACTUALIZAR_MI_PERFIL">Actualización de Perfil / Contraseña</option>
              <option value="ACTUALIZAR_POBLACION_DENOMINADORES">Actualizar Población / Denominadores</option>
              <option value="PARAMETRIZAR_META_CELDA">Parametrizar Meta / Celda REM</option>
              <option value="CARGA_REM">Carga Planilla REM</option>
              <option value="CREAR_USUARIO">Creación de Usuario</option>
              <option value="MODIFICAR_USUARIO">Modificación de Usuario</option>
              <option value="LOGIN">Inicio de Sesión</option>
            </select>
          </div>

          {/* Filtro por Rol */}
          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Rol de Funcionario</label>
            <select
              value={filtroRol}
              onChange={(e) => setFiltroRol(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs bg-slate-50 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-900 cursor-pointer"
            >
              <option value="Todos">Todos los roles</option>
              <option value="Directora">Directora</option>
              <option value="Subdireccion">Subdirección</option>
              <option value="Gestor">Gestor de Información</option>
              <option value="Jefe">Jefe de Programa</option>
              <option value="Sistema">Sistema</option>
            </select>
          </div>
        </div>

        {/* Filtros de Fecha Calendario con Selector Visual */}
        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-500">Fecha Desde:</span>
            <SelectorFecha
              value={fechaInicio}
              onChange={setFechaInicio}
              placeholder="Desde..."
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-500">Fecha Hasta:</span>
            <SelectorFecha
              value={fechaFin}
              onChange={setFechaFin}
              placeholder="Hasta..."
            />
          </div>

          {(busquedaTexto || filtroAccion !== 'Todas' || filtroRol !== 'Todos' || fechaInicio || fechaFin) && (
            <button
              onClick={() => {
                setBusquedaTexto('');
                setFiltroAccion('Todas');
                setFiltroRol('Todos');
                setFechaInicio('');
                setFechaFin('');
              }}
              className="text-xs font-bold text-rose-600 hover:underline cursor-pointer ml-auto"
            >
              Restablecer Filtros
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-orange-50 text-orange-900 border border-orange-200 text-sm font-semibold">
          {error}
        </div>
      )}

      {/* Lista de Eventos de Auditoría */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-blue-900" />
            <h4 className="font-black text-blue-950 text-sm">
              Historial de Eventos ({registrosFiltrados.length} encontrados)
            </h4>
          </div>
          <span className="text-xs font-semibold text-slate-400">Orden: Más reciente primero</span>
        </div>

        {cargando ? (
          <div className="h-64 flex flex-col items-center justify-center text-slate-400 space-y-3">
            <RefreshCw size={36} className="animate-spin text-blue-900" />
            <p className="text-xs font-bold">Consultando bitácora de auditoría...</p>
          </div>
        ) : registrosFiltrados.length === 0 ? (
          <div className="h-48 flex flex-col items-center justify-center text-slate-400 space-y-2 p-6">
            <FileText size={36} className="text-slate-300" />
            <p className="text-sm font-semibold">No se encontraron registros de auditoría para el filtro actual.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {registrosFiltrados.map((r) => {
              const expandido = idExpandido === r.id;
              const accionInfo = ACCIONES_LABEL[r.accion] || {
                label: r.accion.replace(/_/g, ' '),
                color: 'bg-slate-100 text-slate-800 border-slate-200'
              };
              const moduloLegible = MODULOS_LABEL[r.tabla_afectada] || r.tabla_afectada;
              const resumenEvento = construirResumenEvento(r);
              const funcionarioNombre = r.usuario_detalle
                ? `${r.usuario_detalle.nombres} ${r.usuario_detalle.apellidos}`
                : 'Sistema Automático / Admin';
              const rut = r.usuario_detalle?.rut || 'RUT no asociado';

              const objAnterior = r.valor_anterior && typeof r.valor_anterior === 'object' ? r.valor_anterior : null;
              const objNuevo = r.valor_nuevo && typeof r.valor_nuevo === 'object' ? r.valor_nuevo : null;
              const clavesComparativas = objNuevo
                ? Array.from(new Set([...(objAnterior ? Object.keys(objAnterior) : []), ...Object.keys(objNuevo)]))
                : [];

              return (
                <div key={r.id} className="p-5 hover:bg-slate-50/60 transition space-y-3">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      {/* Etiquetas superiores */}
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${accionInfo.color}`}>
                          {getIconoAccion(r.accion)}
                          {accionInfo.label}
                        </span>
                        <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
                          Módulo: <strong className="text-blue-950">{moduloLegible}</strong>
                        </span>
                        <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                          <Clock size={12} /> {formatearFecha(r.fecha_hora)}
                        </span>
                      </div>

                      {/* Descripción clara en lenguaje natural */}
                      <p className="text-sm font-bold text-slate-900 leading-snug">
                        {resumenEvento}
                      </p>

                      {/* Metadata de autoría */}
                      <p className="text-xs text-slate-500 font-medium flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span>
                          Realizado por <strong className="text-slate-700">{funcionarioNombre}</strong> ({rut})
                        </span>
                        <span>·</span>
                        <span>
                          Rol: <span className="font-bold text-blue-900">{r.rol_usuario}</span>
                        </span>
                        <span>·</span>
                        <span>
                          IP origen: <span className="font-mono text-slate-500">{r.ip_origen}</span>
                        </span>
                      </p>
                    </div>

                    <button
                      onClick={() => toggleExpandir(r.id)}
                      className="flex items-center gap-1.5 text-xs font-bold text-blue-900 hover:text-blue-700 px-3.5 py-2 rounded-xl border border-slate-200 bg-white shadow-sm hover:bg-blue-50 transition cursor-pointer self-start whitespace-nowrap shrink-0"
                    >
                      {expandido ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                      {expandido ? 'Ocultar Detalle' : 'Ver Detalle del Cambio'}
                    </button>
                  </div>

                  {/* Detalle Desplegable Legible */}
                  {expandido && (
                    <div className="pt-3 border-t border-slate-100">
                      {objAnterior && objNuevo ? (
                        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                          <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                            <span>Comparativa de Valores Auditados</span>
                            <span className="text-slate-400 font-semibold normal-case">Los campos modificados se destacan en verde</span>
                          </div>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="bg-slate-50/60 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                  <th className="py-2.5 px-4">Parámetro / Campo</th>
                                  <th className="py-2.5 px-4">Valor Anterior</th>
                                  <th className="py-2.5 px-4 text-center w-8"></th>
                                  <th className="py-2.5 px-4">Valor Nuevo Aplicado</th>
                                  <th className="py-2.5 px-4 text-center">Estado</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {clavesComparativas.map((clave) => {
                                  const vAnt = objAnterior[clave];
                                  const vNue = objNuevo[clave];
                                  const antFmt = formatearValorCampo(clave, vAnt);
                                  const nueFmt = formatearValorCampo(clave, vNue);
                                  const cambio = String(vAnt ?? '') !== String(vNue ?? '');

                                  return (
                                    <tr key={clave} className={cambio ? 'bg-emerald-50/40' : 'hover:bg-slate-50/50'}>
                                      <td className="py-2.5 px-4 font-bold text-slate-700">
                                        {CAMPOS_LABEL[clave] || clave.replace(/_/g, ' ')}
                                      </td>
                                      <td className="py-2.5 px-4 text-slate-500 tabular-nums font-medium">
                                        {antFmt}
                                      </td>
                                      <td className="py-2.5 px-2 text-center text-slate-400">
                                        <ArrowRight size={13} className="inline" />
                                      </td>
                                      <td className={`py-2.5 px-4 tabular-nums font-bold ${cambio ? 'text-emerald-800' : 'text-slate-700'}`}>
                                        {nueFmt}
                                      </td>
                                      <td className="py-2.5 px-4 text-center">
                                        {cambio ? (
                                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">
                                            Modificado
                                          </span>
                                        ) : (
                                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500">
                                            Sin cambios
                                          </span>
                                        )}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ) : objNuevo ? (
                        <div className="bg-slate-50/70 rounded-xl border border-slate-200 p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-black uppercase tracking-wider text-blue-950 flex items-center gap-1.5">
                              <CheckCircle2 size={14} className="text-emerald-600" />
                              Datos Registrados en la Operación
                            </span>
                            <span className="text-[11px] text-slate-400 font-medium">
                              Registro de evento único
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                            {Object.entries(objNuevo).map(([clave, val]) => {
                              const esCambioClave = clave === 'password_actualizada';
                              const esClaveCambiada = esCambioClave && val === true;
                              return (
                                <div
                                  key={clave}
                                  className={`p-3 rounded-xl border bg-white ${
                                    esClaveCambiada ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200/80'
                                  }`}
                                >
                                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                                    {CAMPOS_LABEL[clave] || clave.replace(/_/g, ' ')}
                                  </span>
                                  <span className={`text-xs font-bold ${esClaveCambiada ? 'text-emerald-700' : 'text-slate-800'}`}>
                                    {formatearValorCampo(clave, val)}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic p-3 bg-slate-50 rounded-xl border border-slate-200">
                          No se adjuntaron valores adicionales en este registro.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
