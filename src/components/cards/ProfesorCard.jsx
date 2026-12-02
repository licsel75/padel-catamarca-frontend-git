import { Link } from 'react-router';
import { useAuth } from '../../context/AuthContext';

function ProfesorCard({ perfil }) {
  const { user } = useAuth();

  // 1. Protegemos el acceso al teléfono por si el Backend no lo envía
  const telefonoLimpio = perfil?.telefono ? perfil.telefono.replace(/\D/g, '') : null;
  const nombreProfe = perfil?.usuario?.nombre || 'Profesor';
  const esDestacado = Boolean(perfil?.esDestacado);

  // 2. Control de propiedad: solo el administrador o el dueño del anuncio ven el botón de edición
  const esAdmin = user?.rol === 'admin';
  const esDueno = Boolean(user && (perfil?.usuario?._id || perfil?.usuario) === user.id);
  const puedeEditar = esAdmin || esDueno;

  // Si es admin edita por ID (incluye opción Destacar); si es el propio profe va a su formulario personal
  const rutaEdicion = esAdmin
    ? `/admin/profesores/editar/${perfil._id}`
    : '/admin/mi-anuncio-profesor';

  const whatsappUrl = telefonoLimpio
    ? `https://wa.me/549${telefonoLimpio}?text=${encodeURIComponent(
        `Hola ${nombreProfe}, vi tu anuncio "${perfil.titulo}" en Catamarca Pádel y quería consultar por clases.`
      )}`
    : null;

  return (
    <div
      className={`bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow flex flex-col justify-between ${
        esDestacado ? 'ring-2 ring-amber-400' : ''
      }`}
    >
      {/* CABECERA */}
      <div className="bg-primary text-white p-3 flex justify-between items-center gap-2">
        <span className="font-bold text-sm truncate">🎓 {nombreProfe}</span>

        <div className="flex items-center gap-1.5 shrink-0">
          {esDestacado && (
            <span className="bg-amber-400 !text-slate-950 text-xs font-black px-2 py-1 rounded shadow-sm">
              ⭐ DESTACADO
            </span>
          )}

          {puedeEditar && (
            <Link
              to={rutaEdicion}
              state={{ volverA: '/profesores' }}
              title="Editar anuncio"
              className="bg-white/15 hover:bg-white/25 border border-white/30 !text-white text-xs font-bold px-2.5 py-1 rounded transition-colors"
            >
              ✏️ Editar
            </Link>
          )}
        </div>
      </div>

      {/* CUERPO */}
      <div className="p-5 flex-grow space-y-3">
        <h3 className="text-lg font-extrabold text-primary leading-snug">
          {perfil.titulo}
        </h3>

        {perfil.estudios && (
          <p className="text-xs font-bold !text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-1.5 rounded-lg">
            🏅 {perfil.estudios}
          </p>
        )}

        <p className="text-sm text-gray-700 flex items-start gap-1.5">
          <span>🕒</span>
          <span>{perfil.diasHorarios}</span>
        </p>

        <p className="text-sm text-gray-600 flex items-start gap-1.5">
          <span>📍</span>
          <span>
            {perfil.clubes && perfil.clubes.length > 0
              ? perfil.clubes.map((c) => `${c.nombre} (${c.departamento || 'Capital'})`).join(' • ')
              : 'Club a coordinar'}
          </span>
        </p>

        {perfil.descripcion && (
          <p className="text-xs text-gray-500 italic leading-relaxed">
            "{perfil.descripcion}"
          </p>
        )}

        {perfil.niveles && perfil.niveles.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-2">
            {perfil.niveles.map((nivel) => (
              <span
                key={nivel}
                className="bg-slate-100 border border-slate-200 !text-slate-800 text-xs font-bold px-2 py-1 rounded"
              >
                {nivel}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* PIE */}
      <div className="p-4 border-t border-gray-100">
        {whatsappUrl ? (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full text-center bg-secondary !text-slate-950 font-extrabold py-2.5 rounded-lg hover:bg-lime-500 transition-colors shadow-2xs"
          >
            💬 Consultar Clases
          </a>
        ) : (
          <span className="block w-full text-center bg-gray-100 text-gray-500 font-bold py-2 rounded-lg text-sm">
            📞 {perfil?.telefono || 'Teléfono no disponible'}
          </span>
        )}
      </div>
    </div>
  );
}

export default ProfesorCard;