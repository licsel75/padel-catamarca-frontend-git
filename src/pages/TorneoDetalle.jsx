import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
// Importo las funciones desde mis servicios dedicados para mantener la vista desacoplada de las APIs externas
import { obtenerPronosticoTorneo, interpretarCodigoClima } from '../services/climaService';
import { obtenerFeriadosCercanos } from '../services/feriadosService';

function TorneoDetalle() {
  // Capturo el parámetro dinámico ":id" de la URL para saber qué torneo consultar en la base de datos
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  // Si vengo desde la ficha de un club (u otra vista con state), vuelvo ahí; si no, al listado general de torneos
  const rutaVolver = location.state?.volverA || '/torneos';
  const textoVolver = location.state?.textoVolver || '← Volver al listado de torneos';

  // Estados principales para los datos del torneo y el control de carga/errores
  const [torneo, setTorneo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Estados para controlar si el usuario logueado ya guardó este torneo en su agenda
  const [esFavorito, setEsFavorito] = useState(false);
  const [cargandoFav, setCargandoFav] = useState(false);

  // Estado tipo acordeón para desplegar u ocultar la sección de Información Adicional (replegada por defecto)
  const [mostrarInfoAdicional, setMostrarInfoAdicional] = useState(false);

  // Estados independientes para las APIs externas (clima y feriados), así una demora externa no frena la pantalla principal
  const [climaData, setClimaData] = useState(null);
  const [loadingClima, setLoadingClima] = useState(true);

  const [feriados, setFeriados] = useState([]);
  const [loadingFeriados, setLoadingFeriados] = useState(true);

  useEffect(() => {
    const cargarTodo = async () => {
      setLoading(true);
      try {
        // 1. Pido los datos completos del torneo a mi Backend (incluye clubes y organizador populados)
        const resTorneo = await api.get(`/torneos/${id}`);
        const datosTorneo = resTorneo.data;
        setTorneo(datosTorneo);

        // 2. Si hay una sesión activa, consulto los favoritos del usuario para pintar el corazón como corresponde
        if (user) {
          try {
            const resFavs = await api.get('/favoritos');
            const yaGuardado = resFavs.data.some(
              (f) => (f.torneo?._id || f._id) === datosTorneo._id
            );
            setEsFavorito(yaGuardado);
          } catch {
            // Si falla la consulta de favoritos, no bloqueo el resto de la información del torneo
          }
        }

        // 3. Delego la consulta meteorológica a mi climaService pasándole las fechas del torneo
        setLoadingClima(true);
        try {
          const datosClima = await obtenerPronosticoTorneo(
            datosTorneo.fechaInicio,
            datosTorneo.fechaFin
          );
          setClimaData(datosClima);
        } catch {
          setClimaData(null);
        } finally {
          setLoadingClima(false);
        }

        // 4. Delego la consulta de feriados nacionales cercanos (±3 días) a mi feriadosService
        setLoadingFeriados(true);
        try {
          const feriadosEncontrados = await obtenerFeriadosCercanos(
            datosTorneo.fechaInicio,
            datosTorneo.fechaFin
          );
          setFeriados(feriadosEncontrados);
        } catch {
          setFeriados([]);
        } finally {
          setLoadingFeriados(false);
        }
      } catch (err) {
        setError('No se pudo cargar la información del torneo.');
      } finally {
        setLoading(false);
      }
    };

    cargarTodo();
  }, [id, user]);

  // Manejador para agregar o quitar el torneo de la agenda personal del usuario
  const handleToggleFavorito = async () => {
    // Si es un visitante sin sesión, lo redirijo al Login en lugar de tirar un error 401
    if (!user) {
      navigate('/login');
      return;
    }

    setCargandoFav(true);
    try {
      // Uso un endpoint tipo "toggle" en mi Backend que crea o elimina el favorito en una sola petición
      const res = await api.post(`/favoritos/toggle/${torneo._id}`);
      setEsFavorito(res.data.agregado);
    } catch (err) {
      alert('No se pudo actualizar favoritos');
    } finally {
      setCargandoFav(false);
    }
  };

  // Renderizado condicional temprano mientras espero la respuesta del servidor
  if (loading) return <p className="text-center mt-16 text-gray-500">Cargando detalle del torneo... ⏳</p>;

  // Si el ID no existe o hubo un fallo de red, muestro un mensaje claro y un enlace de retorno
  if (error || !torneo) {
    return (
      <div className="text-center mt-16">
        <p className="text-red-500 font-bold mb-4">{error || 'Torneo no encontrado'}</p>
        <Link to={rutaVolver} className="text-primary underline font-semibold">
          {textoVolver}
        </Link>
      </div>
    );
  }

  // Formateo las fechas ISO de MongoDB a un formato legible en español de Argentina.
  // Uso timeZone: 'UTC' para evitar que la diferencia horaria de Argentina (-3 hs) reste un día.
  const fechaInicioFmt = new Date(torneo.fechaInicio).toLocaleDateString('es-AR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
  });
  const fechaFinFmt = new Date(torneo.fechaFin).toLocaleDateString('es-AR', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC'
  });
  const fechaLimiteFmt = torneo.fechaLimiteInscripcion
    ? new Date(torneo.fechaLimiteInscripcion).toLocaleDateString('es-AR', {
      weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC'
    })
    : null;

  const esFinalizado = torneo.estado?.toLowerCase() === 'finalizado';

  // Control de propiedad visual: solo el admin o el creador del torneo ven el acceso directo a editar
  const idCreador = torneo.usuario?._id || torneo.usuario;
  const puedeEditar = Boolean(
    user && (user.rol === 'admin' || idCreador === user.id)
  );

  return (
    <div className="max-w-5xl mx-auto py-10 px-4">
      <Link to={rutaVolver} className="inline-flex items-center text-sm font-bold text-primary hover:underline mb-6">
        {textoVolver}
      </Link>

      {/* TARJETA PRINCIPAL DEL TORNEO */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden mb-8">
        <div className="bg-primary text-white p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <span
              className={`text-xs font-black px-3 py-1 rounded-full uppercase ${esFinalizado ? 'bg-gray-600 text-gray-200' : 'bg-secondary !text-slate-950'
                }`}
            >
              {torneo.estado}
            </span>
            <h1 className="text-3xl md:text-4xl font-black mt-3 !text-white">🏆 {torneo.nombre}</h1>
            <p className="text-gray-200 text-sm mt-2">
              📅 Del {fechaInicioFmt} al {fechaFinFmt}
            </p>
          </div>

          {/* BOTONES DE ACCIÓN EN EL ENCABEZADO (Editar si es dueño/admin + Guardar en Mi Agenda) */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {puedeEditar && (
              <Link
                to={`/admin/editar/${torneo._id}`}
                state={{ volverA: `/torneos/${torneo._id}` }}
                className="px-5 py-3 rounded-xl font-bold text-sm bg-white/15 !text-white border border-white/25 hover:bg-white/25 transition-all shadow-md"
              >
                ✏️ Editar Torneo
              </Link>
            )}

            <button
              onClick={handleToggleFavorito}
              disabled={cargandoFav}
              className={`px-6 py-3 rounded-xl font-bold text-sm transition-all shadow-md shrink-0 cursor-pointer ${esFavorito
                  ? 'bg-red-100 !text-red-600 hover:bg-red-200'
                  : 'bg-secondary !text-slate-950 hover:bg-lime-400'
                }`}
            >
              {cargandoFav
                ? 'Actualizando...'
                : esFavorito
                  ? '❤️ Guardado en Mi Agenda'
                  : '🤍 Guardar en Mi Agenda'}
            </button>
          </div>
        </div>

        {/* CUERPO DEL TORNEO */}
        <div className="p-6 md:p-8 space-y-6">
          {/* BLOQUE 1: DATOS PRINCIPALES DEL TORNEO */}
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-primary mb-2">Categorías habilitadas</h2>
              <div className="flex flex-wrap gap-2">
                {torneo.categorias && torneo.categorias.length > 0 ? (
                  torneo.categorias.map((cat) => (
                    <span
                      key={cat}
                      className="bg-primary border border-secondary/50 !text-white font-bold px-4 py-1.5 rounded-lg text-sm shadow-2xs"
                    >
                      {cat}
                    </span>
                  ))
                ) : (
                  <span className="text-gray-500 text-sm">A confirmar</span>
                )}
              </div>
            </div>

            {/* TARJETAS DESTACADAS: VALOR DE INSCRIPCIÓN + PREMIACIÓN */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-100 border border-slate-300 border-l-4 border-l-primary p-4 rounded-xl shadow-xs">
                <span className="text-xs font-bold uppercase !text-slate-600 block">
                  Valor de Inscripción
                </span>
                <p className="text-lg font-extrabold !text-slate-900 mt-1">
                  💵{' '}
                  {torneo.precioInscripcion > 0
                    ? `$${Number(torneo.precioInscripcion).toLocaleString('es-AR')}`
                    : 'A confirmar'}
                </p>
                {!esFinalizado && fechaLimiteFmt && (
                  <p className="text-xs font-semibold !text-amber-800 mt-1.5">
                    ⏳ Cierre de inscripción: {fechaLimiteFmt}
                  </p>
                )}
              </div>

              {torneo.premio && (
                <div className="bg-amber-100/80 border border-amber-300 border-l-4 border-l-amber-500 p-4 rounded-xl shadow-xs">
                  <span className="text-xs font-bold uppercase !text-amber-800 block">
                    Premiación
                  </span>
                  <p className="text-lg font-extrabold !text-amber-950 mt-1">
                    🥇 {torneo.premio}
                  </p>
                </div>
              )}
            </div>

            {/* CLUBES SEDE */}
            <div>
              <h2 className="text-lg font-bold text-primary mb-3">Clubes Sede</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {torneo.clubes && torneo.clubes.map((club) => (
                  <Link
                    key={club._id}
                    to={`/clubes/${club._id}`}
                    className="group block bg-slate-100 border border-slate-300 hover:bg-slate-200/70 hover:border-primary rounded-xl p-4 transition-all shadow-xs hover:shadow-md"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <h3 className="font-bold !text-slate-900 group-hover:underline text-base">
                        🏟️ {club.nombre}
                      </h3>
                      <span className="text-xs font-extrabold !text-slate-950 bg-secondary px-2.5 py-0.5 rounded-full group-hover:translate-x-0.5 transition-transform shrink-0">
                        Ver club →
                      </span>
                    </div>
                    <p className="text-sm !text-slate-700 mt-2">📍 {club.direccion}</p>
                    {club.telefono && (
                      <p className="text-sm !text-slate-700 mt-1">📞 {club.telefono}</p>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* BLOQUE 2: ACORDEÓN DESPLEGABLE DE INFORMACIÓN ADICIONAL */}
          <div className="pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setMostrarInfoAdicional((prev) => !prev)}
              aria-expanded={mostrarInfoAdicional}
              className="w-full flex items-center justify-between gap-3 bg-slate-100 hover:bg-slate-200/80 border border-slate-300 px-5 py-3.5 rounded-xl transition-colors cursor-pointer"
            >
              <div className="flex flex-wrap items-center gap-2 text-left">
                <span className="font-extrabold text-sm md:text-base !text-slate-900">
                  {mostrarInfoAdicional ? 'Ocultar información adicional' : 'Ver información adicional'}
                </span>
                <span className="text-xs !text-slate-600 font-medium">
                  (Pronóstico del clima y feriados cercanos)
                </span>
                {!loadingFeriados && feriados.length > 0 && (
                  <span className="text-[11px] font-extrabold bg-secondary !text-slate-950 px-2.5 py-0.5 rounded-full">
                    🗓️ {feriados.length} feriado{feriados.length > 1 ? 's' : ''} cerca
                  </span>
                )}
              </div>

              <span
                className={`text-xs font-black !text-slate-900 transition-transform duration-200 shrink-0 ${mostrarInfoAdicional ? 'rotate-180' : ''
                  }`}
              >
                ▼
              </span>
            </button>

            {/* CONTENIDO DESPLEGABLE (SOLO VISIBLE AL HACER CLIC) */}
            {mostrarInfoAdicional && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch mt-5">
                {/* WIDGET 1: CLIMA EN CATAMARCA (Open-Meteo API) */}
                <div className="bg-gradient-to-br from-blue-900 to-primary text-white rounded-2xl p-6 flex flex-col justify-between shadow-inner">
                  <div>
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="font-bold text-lg !text-white">Clima en Catamarca</h3>
                      <span className="text-xs bg-white/20 !text-white px-2 py-1 rounded">Open-Meteo API</span>
                    </div>

                    {loadingClima ? (
                      <p className="text-sm text-gray-200">Consultando satélite meteorológico... ⛅</p>
                    ) : !climaData ? (
                      <p className="text-sm text-gray-200">No se pudo obtener el pronóstico en este momento.</p>
                    ) : climaData.diasTorneo.length > 0 ? (
                      <div className="space-y-3">
                        <p className="text-xs text-lime-300 font-semibold uppercase">
                          Pronóstico para los días del torneo:
                        </p>
                        {climaData.diasTorneo.map((dia) => {
                          const info = interpretarCodigoClima(dia.code);
                          return (
                            <div key={dia.fecha} className="bg-white/10 rounded-xl p-3 flex justify-between items-center">
                              <div>
                                <p className="text-xs font-bold capitalize !text-white">
                                  {new Date(dia.fecha + 'T12:00:00').toLocaleDateString('es-AR', {
                                    weekday: 'short', day: 'numeric', month: 'short'
                                  })}
                                </p>
                                <p className="text-xs text-gray-200">{info.texto} • 💧 {dia.lluvia}%</p>
                              </div>
                              <div className="text-right">
                                <span className="text-2xl">{info.icono}</span>
                                <p className="text-xs font-bold !text-white">
                                  {dia.max}° / <span className="text-gray-300">{dia.min}°</span>
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="bg-white/10 rounded-xl p-4 text-center">
                          <span className="text-4xl block mb-1">
                            {interpretarCodigoClima(climaData.actual?.weather_code).icono}
                          </span>
                          <p className="text-3xl font-black !text-white">
                            {Math.round(climaData.actual?.temperature_2m)}°C
                          </p>
                          <p className="text-xs text-gray-200 mt-1">
                            Ahora en S.F.V. de Catamarca ({interpretarCodigoClima(climaData.actual?.weather_code).texto})
                          </p>
                        </div>
                        <p className="text-xs text-gray-200 bg-black/20 p-3 rounded-lg leading-relaxed">
                          ℹ️ El pronóstico detallado día por día para este torneo estará disponible automáticamente 15 días antes de su inicio.
                        </p>
                      </div>
                    )}
                  </div>

                  <p className="text-[11px] text-gray-300 mt-6 pt-3 border-t border-white/10">
                    Ideal para planificar si se juega en canchas descubiertas o techadas.
                  </p>
                </div>

                {/* WIDGET 2: FERIADOS Y FINDES LARGOS (ArgentinaDatos API) */}
                <div className="bg-gradient-to-br from-blue-900 to-primary text-white rounded-2xl p-6 flex flex-col justify-between shadow-inner">
                  <div>
                    <div className="flex justify-between items-center gap-2 mb-4">
                      <h3 className="font-bold text-lg !text-white">Feriados (±3 días)</h3>
                      <span className="text-xs bg-white/20 !text-white px-2 py-1 rounded shrink-0">
                        ArgentinaDatos API
                      </span>
                    </div>

                    {loadingFeriados ? (
                      <p className="text-sm text-gray-200">Verificando calendario nacional... 🗓️</p>
                    ) : feriados.length > 0 ? (
                      <div className="space-y-3">
                        <p className="text-xs text-lime-300 font-semibold uppercase">
                          ¡Atención! Feriado(s) cerca del torneo:
                        </p>
                        {feriados.map((feriado) => (
                          <div
                            key={feriado.fecha}
                            className="bg-white/10 rounded-xl p-3"
                          >
                            <div className="flex justify-between items-center gap-2 mb-1.5">
                              <span className="text-xs font-bold capitalize !text-white">
                                🗓️{' '}
                                {new Date(`${feriado.fecha}T12:00:00`).toLocaleDateString('es-AR', {
                                  weekday: 'short', day: 'numeric', month: 'short'
                                })}
                              </span>
                              <span className="text-[10px] font-extrabold bg-secondary !text-slate-950 px-2 py-0.5 rounded-full">
                                {feriado.relacion}
                              </span>
                            </div>
                            <p className="text-xs font-bold !text-white leading-snug">
                              {feriado.nombre}
                            </p>
                            {feriado.tipo && (
                              <p className="text-[11px] text-gray-300 capitalize mt-0.5">
                                Tipo: {feriado.tipo}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-200 bg-black/20 p-3 rounded-lg leading-relaxed">
                        ℹ️ No se registran feriados nacionales entre 3 días antes y 3 días después de este torneo.
                      </p>
                    )}
                  </div>

                  <p className="text-[11px] text-gray-300 mt-6 pt-3 border-t border-white/10">
                    Útil para organizar viajes al interior o aprovechar fines de semana largos.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* PIE DE AUTORÍA */}
          {torneo.usuario && (
            <p className="text-xs text-slate-600 pt-4 border-t border-slate-200">
              Organizado por: <span className="font-bold text-slate-800">{torneo.usuario.nombre}</span> ({torneo.usuario.email})
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default TorneoDetalle;