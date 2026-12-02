import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

// Reemplazá este número por tu WhatsApp real (549 + código de área + número sin 15)
const WHATSAPP_ADMIN = '5493834243569';

const normalizarUrl = (valor, baseSocial = '') => {
  if (!valor) return '';
  const limpio = valor.trim();
  if (!limpio) return '';
  if (limpio.startsWith('http://') || limpio.startsWith('https://')) return limpio;
  if (limpio.startsWith('@') && baseSocial) return `${baseSocial}${limpio.slice(1)}`;
  return `https://${limpio}`;
};

function ClubDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [club, setClub] = useState(null);
  const [todosLosClubes, setTodosLosClubes] = useState([]);
  const [torneosDelClub, setTorneosDelClub] = useState([]);
  const [profesoresDelClub, setProfesoresDelClub] = useState([]);
  const [tabTorneos, setTabTorneos] = useState('proximos'); // 'proximos' | 'historicos'

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const cargarDatosSede = async () => {
      setLoading(true);
      setError(null);
      setTabTorneos('proximos');
      try {
        const [resClub, resTorneos, resTodosClubes, resProfesores] = await Promise.all([
          api.get(`/clubes/${id}`),
          api.get(`/torneos?club=${id}`),
          api.get('/clubes'),
          api.get('/profesores')
        ]);

        setClub(resClub.data);
        setTorneosDelClub(Array.isArray(resTorneos.data) ? resTorneos.data : []);
        setTodosLosClubes(Array.isArray(resTodosClubes.data) ? resTodosClubes.data : []);

        // Filtro los profesores activos que dictan clases en esta sede y ordeno destacados primero
        const profesSede = (Array.isArray(resProfesores.data) ? resProfesores.data : [])
          .filter(
            (p) =>
              Array.isArray(p.clubes) &&
              p.clubes.some((c) => (c._id || c) === id)
          )
          .sort((a, b) => Number(Boolean(b.esDestacado)) - Number(Boolean(a.esDestacado)));

        setProfesoresDelClub(profesSede);
      } catch (err) {
        setError('No se pudo cargar la información del club.');
      } finally {
        setLoading(false);
      }
    };

    cargarDatosSede();
  }, [id]);

  const indiceActual = todosLosClubes.findIndex((c) => c._id === id);
  const clubAnterior =
    indiceActual > -1 && todosLosClubes.length > 1
      ? todosLosClubes[(indiceActual - 1 + todosLosClubes.length) % todosLosClubes.length]
      : null;

  const clubSiguiente =
    indiceActual > -1 && todosLosClubes.length > 1
      ? todosLosClubes[(indiceActual + 1) % todosLosClubes.length]
      : null;

  if (loading) return <p className="text-center mt-16 text-gray-500">Cargando ficha del club... ⏳</p>;
  if (error || !club) {
    return (
      <div className="text-center mt-16">
        <p className="text-red-500 font-bold mb-4">{error || 'Club no encontrado'}</p>
        <Link to="/clubes" className="text-primary underline font-bold">← Volver a clubes</Link>
      </div>
    );
  }

  // Control de propiedad: solo el administrador o el dueño del club ven el botón de edición directa
  const puedeEditar = Boolean(
    user && (user.rol === 'admin' || (club.usuario?._id || club.usuario) === user.id)
  );

  const handleVolver = () => {
    if (location.state?.desdeEdicion) {
      navigate('/clubes');
      return;
    }
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/clubes');
    }
  };

  // --- CLASIFICACIÓN DE TORNEOS: PRÓXIMOS VS HISTÓRICOS DEL AÑO VIGENTE ---
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const anioVigente = hoy.getFullYear();

  const torneosProximos = torneosDelClub.filter((t) => {
    const fechaReferencia = new Date(t.fechaFin || t.fechaInicio);
    return t.estado !== 'finalizado' && fechaReferencia >= hoy;
  });

  const torneosHistoricosAnio = torneosDelClub
    .filter((t) => {
      const fechaInicio = new Date(t.fechaInicio);
      const fechaFin = new Date(t.fechaFin || t.fechaInicio);
      const yaPaso = t.estado === 'finalizado' || fechaFin < hoy;
      return yaPaso && fechaInicio.getFullYear() === anioVigente;
    })
    .sort((a, b) => new Date(b.fechaInicio) - new Date(a.fechaInicio));

  const torneosMostrados =
    tabTorneos === 'proximos' ? torneosProximos : torneosHistoricosAnio;

  const telefonoLimpio = club.telefono?.replace(/\D/g, '');
  const whatsappUrl = telefonoLimpio
    ? `https://wa.me/549${telefonoLimpio}?text=${encodeURIComponent(`Hola ${club.nombre}, vi el club en Catamarca Pádel y quería hacer una consulta.`)}`
    : null;

  const reservarTurnoUrl = normalizarUrl(club.reservarTurno);

  const whatsappSponsorUrl = `https://wa.me/${WHATSAPP_ADMIN}?text=${encodeURIComponent(
    `Hola! Soy de ${club.nombre} (${club.departamento || 'Capital'}) y me interesa destacar el club como Sponsor Oficial en Catamarca Pádel.`
  )}`;

  const busquedaUbicacion = `${club.nombre}, ${club.direccion}, ${club.departamento || 'Capital'}, Catamarca, Argentina`;
  const queryMaps = encodeURIComponent(busquedaUbicacion);
  const googleMapsUrl = club.ubicacionMaps?.trim()
    ? normalizarUrl(club.ubicacionMaps)
    : `https://www.google.com/maps/search/?api=1&query=${queryMaps}`;
  const mapaEmbedUrl = `https://maps.google.com/maps?q=${queryMaps}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

  const redesActivas = [
    { id: 'instagram', label: 'Instagram', icon: '📸', url: normalizarUrl(club.instagram, 'https://instagram.com/') },
    { id: 'facebook', label: 'Facebook', icon: '📘', url: normalizarUrl(club.facebook, 'https://facebook.com/') },
    { id: 'x', label: 'X (Twitter)', icon: '✖️', url: normalizarUrl(club.x, 'https://x.com/') },
    { id: 'sitioWeb', label: 'Sitio Web', icon: '🌐', url: normalizarUrl(club.sitioWeb) }
  ].filter((r) => Boolean(r.url));

  return (
    <div className="max-w-5xl mx-auto py-10 px-4">
      {/* BARRA SUPERIOR: VOLVER + FLECHAS ANTERIOR / SIGUIENTE CLUB */}
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <button
          type="button"
          onClick={handleVolver}
          className="inline-flex items-center text-sm font-bold text-primary hover:underline cursor-pointer"
        >
          ← Volver
        </button>

        {clubAnterior && clubSiguiente && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate(`/clubes/${clubAnterior._id}`)}
              title={`Ver ${clubAnterior.nombre}`}
              className="bg-white border border-gray-200 text-primary hover:border-secondary px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm"
            >
              <span>←</span>
              <span className="hidden sm:inline">{clubAnterior.nombre}</span>
              <span className="sm:hidden">Anterior</span>
            </button>

            <button
              type="button"
              onClick={() => navigate(`/clubes/${clubSiguiente._id}`)}
              title={`Ver ${clubSiguiente.nombre}`}
              className="bg-white border border-gray-200 text-primary hover:border-secondary px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm"
            >
              <span className="hidden sm:inline">{clubSiguiente.nombre}</span>
              <span className="sm:hidden">Siguiente</span>
              <span>→</span>
            </button>
          </div>
        )}
      </div>

      {/* CABECERA DEL CLUB */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden mb-8">
        <div className="bg-primary text-white p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-secondary !text-slate-950 text-xs font-black px-3 py-1 rounded-full uppercase">
                Departamento {club.departamento || 'Capital'}
              </span>

              {club.esSponsor && (
                <span className="bg-amber-400 !text-slate-950 text-xs font-black px-3 py-1 rounded-full uppercase tracking-wide shadow-sm">
                  ⭐ Sponsor Oficial
                </span>
              )}
            </div>

            <h1 className="text-3xl md:text-4xl font-black mt-3">🏟️ {club.nombre}</h1>
            <p className="text-gray-200 text-sm mt-2">📍 {club.direccion}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {puedeEditar && (
              <Link
                to={`/admin/clubes/editar/${club._id}`}
                state={{ volverA: `/clubes/${club._id}` }}
                className="bg-white/15 hover:bg-white/25 border border-white/30 !text-white font-bold px-4 py-3 rounded-xl transition-colors text-sm"
              >
                ✏️ Editar Club
              </Link>
            )}

            {reservarTurnoUrl && (
              <a
                href={reservarTurnoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-secondary !text-slate-950 font-extrabold px-5 py-3 rounded-xl hover:bg-lime-400 transition-colors shadow-md text-sm"
              >
                🎾 Reservar Turno
              </a>
            )}

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`${reservarTurnoUrl
                  ? 'bg-white/15 hover:bg-white/25 border border-white/30 !text-white font-bold px-5 py-3 rounded-xl text-sm'
                  : 'bg-secondary !text-slate-950 font-extrabold px-6 py-3 rounded-xl hover:bg-lime-400 shadow-md text-sm'
                  } transition-colors`}
              >
                💬 WhatsApp
              </a>
            )}
          </div>
        </div>

        {/* FRANJA DE RECONOCIMIENTO PARA CLUBES SPONSORS */}
        {club.esSponsor && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 md:px-8 py-2.5 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold !text-amber-900">
              ⭐ <span className="font-extrabold">{club.nombre}</span> auspicia y apoya el desarrollo de{' '}
              <span className="font-extrabold">catamarcapadel.com.ar</span>.
            </p>
            <span className="hidden sm:inline text-[11px] font-bold !text-amber-700 uppercase tracking-wider">
              Sede Destacada
            </span>
          </div>
        )}

        <div className="p-6 md:p-8 space-y-8">
          {/* BLOQUE 1: SERVICIOS + REDES (IZQUIERDA) Y MAPA (DERECHA) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-primary mb-3">Servicios e Instalaciones</h2>
                {club.servicios && club.servicios.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {club.servicios.map((srv, idx) => (
                      <span
                        key={idx}
                        className="bg-surface border border-gray-200 text-primary font-semibold px-4 py-2 rounded-lg text-sm"
                      >
                        ✓ {srv}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">Sin servicios especificados.</p>
                )}
              </div>

              {/* REDES SOCIALES Y WEB */}
              {redesActivas.length > 0 && (
                <div>
                  <h2 className="text-lg font-bold text-primary mb-3">Redes Sociales y Web</h2>
                  <div className="flex flex-wrap gap-2.5">
                    {redesActivas.map((red) => (
                      <a
                        key={red.id}
                        href={red.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 bg-surface border border-gray-200 hover:border-secondary text-primary font-bold px-4 py-2 rounded-xl text-sm transition-colors shadow-sm"
                      >
                        <span>{red.icon}</span>
                        <span>{red.label}</span>
                        <span className="text-xs text-secondary">↗</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* MAPA DE UBICACIÓN */}
            <div>
              <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
                <h2 className="text-lg font-bold text-primary">Ubicación</h2>
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-extrabold text-secondary hover:underline"
                >
                  🗺️ Abrir en Google Maps ↗
                </a>
              </div>

              <div className="rounded-xl overflow-hidden border border-gray-200 shadow-sm h-60 bg-surface">
                <iframe
                  title={`Mapa de ${club.nombre}`}
                  src={mapaEmbedUrl}
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </div>

          {/* BLOQUE 2: TORNEOS Y PROFESORES UNO AL LADO DEL OTRO CON SCROLL INTERNO */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-6 border-t border-gray-100">
            {/* TARJETA IZQUIERDA: TORNEOS EN ESTA SEDE */}
            <div className="bg-surface border border-gray-200 rounded-2xl p-5 flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-lg font-bold text-primary">🏆 Torneos en esta sede</h2>

                {/* Pestañas Próximos vs Historial del año vigente */}
                <div className="inline-flex gap-1 bg-white p-1 rounded-xl border border-gray-200">
                  <button
                    type="button"
                    onClick={() => setTabTorneos('proximos')}
                    className={`py-1 px-2.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${tabTorneos === 'proximos'
                      ? 'bg-secondary !text-slate-950 shadow-2xs'
                      : 'text-gray-500 hover:text-primary'
                      }`}
                  >
                    Próximos ({torneosProximos.length})
                  </button>

                  <button
                    type="button"
                    onClick={() => setTabTorneos('historicos')}
                    className={`py-1 px-2.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${tabTorneos === 'historicos'
                      ? 'bg-secondary !text-slate-950 shadow-2xs'
                      : 'text-gray-500 hover:text-primary'
                      }`}
                  >
                    Historial {anioVigente} ({torneosHistoricosAnio.length})
                  </button>
                </div>
              </div>

              {torneosMostrados.length === 0 ? (
                <div className="flex-grow flex items-center justify-center py-8 text-center">
                  <p className="text-sm text-gray-500">
                    {tabTorneos === 'proximos'
                      ? 'Este club no tiene torneos próximos programados por el momento.'
                      : `No hay torneos finalizados registrados en ${anioVigente}.`}
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                  {torneosMostrados.map((torneo) => (
                    <Link
                      key={torneo._id}
                      to={`/torneos/${torneo._id}`}
                      state={{ volverA: `/clubes/${club._id}`, textoVolver: `← Volver a ${club.nombre}` }}
                      className="bg-white p-3.5 rounded-xl border border-gray-200 hover:border-secondary transition-colors shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-primary text-sm truncate group-hover:text-secondary transition-colors">
                            {torneo.nombre}
                          </p>
                          {tabTorneos === 'historicos' && (
                            <span className="bg-slate-200 !text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded uppercase shrink-0">
                              Jugado
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-gray-500 mt-1">
                          📅 {new Date(torneo.fechaInicio).toLocaleDateString('es-AR')}
                          {torneo.categorias?.length > 0 && ` • ${torneo.categorias.join(', ')}`}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 inline-flex items-center justify-center font-extrabold text-xs py-2 px-3.5 rounded-lg transition-colors ${tabTorneos === 'proximos'
                          ? 'bg-secondary !text-slate-950 group-hover:bg-lime-500'
                          : 'bg-slate-200 !text-slate-800 group-hover:bg-slate-300'
                          }`}
                      >
                        {tabTorneos === 'proximos' ? '🏆 Ver detalle' : '📋 Ver ficha'}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* TARJETA DERECHA: PROFESORES EN ESTA SEDE */}
            <div className="bg-surface border border-gray-200 rounded-2xl p-5 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-lg font-bold text-primary">
                  🎓 Profesores en esta sede ({profesoresDelClub.length})
                </h2>
                <Link
                  to="/profesores"
                  className="text-xs font-extrabold text-secondary hover:underline shrink-0"
                >
                  Ver todos →
                </Link>
              </div>

              {profesoresDelClub.length === 0 ? (
                <div className="flex-grow flex items-center justify-center py-8 text-center">
                  <p className="text-sm text-gray-500">
                    Aún no hay profesores registrados dictando clases en este complejo.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                  {profesoresDelClub.map((profe) => {
                    const nombreProfe = profe.usuario?.nombre || 'Profesor';
                    const telProfe = profe.telefono?.replace(/\D/g, '');
                    const waProfeUrl = telProfe
                      ? `https://wa.me/549${telProfe}?text=${encodeURIComponent(
                        `Hola ${nombreProfe}, vi tu perfil en ${club.nombre} a través de Catamarca Pádel y quería consultar por clases.`
                      )}`
                      : null;

                    return (
                      <div
                        key={profe._id}
                        className={`bg-white p-3.5 rounded-xl border transition-colors shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${profe.esDestacado ? 'border-amber-400' : 'border-gray-200'
                          }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-primary text-sm truncate">
                              {nombreProfe}
                            </p>
                            {profe.esDestacado && (
                              <span className="bg-amber-400 !text-slate-950 text-[10px] font-black px-2 py-0.5 rounded uppercase shrink-0">
                                ⭐ Destacado
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-gray-600 font-medium mt-0.5 truncate">
                            {profe.titulo}
                          </p>

                          {profe.diasHorarios && (
                            <p className="text-[11px] text-gray-500 mt-1 truncate">
                              🕒 {profe.diasHorarios}
                            </p>
                          )}
                        </div>

                        {waProfeUrl && (
                          <a
                            href={waProfeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 inline-flex items-center justify-center bg-secondary !text-slate-950 font-extrabold text-xs py-2 px-3.5 rounded-lg hover:bg-lime-500 transition-colors"
                          >
                            💬 Consultar
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* PIE SUTIL PARA INVITAR A DUEÑOS A CONVERTIRSE EN SPONSORS (SOLO SI NO ES SPONSOR) */}
        {!club.esSponsor && (
          <div className="bg-surface border-t border-gray-100 px-6 md:px-8 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
            <span>¿Sos dueño o administrador de este complejo?</span>
            <a
              href={whatsappSponsorUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-primary hover:text-secondary underline"
            >
              ⭐ Destacá tu club como Sponsor Oficial →
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

export default ClubDetalle;