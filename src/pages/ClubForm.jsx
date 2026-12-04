import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams, useLocation } from 'react-router';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { DEPARTAMENTOS_CATAMARCA } from '../constants/departamentos';

function ClubForm() {
  // Capturo el parámetro ":id" de la URL: si existe, estoy en modo EDICIÓN; si es undefined, en modo CREACIÓN
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const esAdmin = user?.rol === 'admin';
  // Si vine desde la ficha pública del club (state.volverA), vuelvo ahí; si vine desde el panel, vuelvo a /admin
  const rutaRetorno = location.state?.volverA || '/admin';

  const [errorApi, setErrorApi] = useState(null);
  const [cargando, setCargando] = useState(Boolean(id));
  const [errorPreview, setErrorPreview] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting }
  } = useForm();

  // Observo la URL ingresada para mostrar una vista previa inmediata mientras el usuario la pega
  const imagenUrlActual = watch('imagen');

  useEffect(() => {
    setErrorPreview(false);
  }, [imagenUrlActual]);

  // Si estoy en modo EDICIÓN (existe "id"), pido los datos actuales del club al backend y relleno el formulario
  useEffect(() => {
    if (id) {
      const cargarClub = async () => {
        try {
          const res = await api.get(`/clubes/${id}`);
          const club = res.data;

          setValue('nombre', club.nombre);
          setValue('direccion', club.direccion);
          setValue('telefono', club.telefono);
          setValue('departamento', club.departamento || 'Capital');
          setValue('servicios', club.servicios ? club.servicios.join(', ') : '');
          setValue('ubicacionMaps', club.ubicacionMaps || '');
          setValue('reservarTurno', club.reservarTurno || '');
          setValue('sitioWeb', club.sitioWeb || '');
          setValue('instagram', club.instagram || '');
          setValue('facebook', club.facebook || '');
          setValue('x', club.x || '');
          setValue('esSponsor', Boolean(club.esSponsor));
          setValue('imagen', club.imagen || '');
        } catch (err) {
          setErrorApi('Error al cargar los datos del club');
        } finally {
          setCargando(false);
        }
      };
      cargarClub();
    }
  }, [id, setValue]);

  const volverAnterior = () => {
    navigate(rutaRetorno, { state: { desdeEdicion: true } });
  };

  const onSubmit = async (data) => {
    try {
      setErrorApi(null);

      // Transformo el texto separado por comas en un Array limpio de strings para guardarlo en MongoDB
      const serviciosArray = data.servicios
        ? data.servicios.split(',').map((s) => s.trim()).filter(Boolean)
        : [];

      const payload = {
        nombre: data.nombre,
        direccion: data.direccion,
        departamento: data.departamento,
        telefono: data.telefono,
        servicios: serviciosArray,
        ubicacionMaps: data.ubicacionMaps?.trim() || '',
        reservarTurno: data.reservarTurno?.trim() || '',
        sitioWeb: data.sitioWeb?.trim() || '',
        instagram: data.instagram?.trim() || '',
        facebook: data.facebook?.trim() || '',
        x: data.x?.trim() || '',
        imagen: data.imagen?.trim() || '',
        ...(esAdmin ? { esSponsor: Boolean(data.esSponsor) } : {})
      };

      if (id) {
        await api.put(`/clubes/${id}`, payload);
        alert('Club actualizado ✅');
      } else {
        await api.post('/clubes', payload);
        alert('Club creado con éxito 🏟️');
      }

      volverAnterior();
    } catch (err) {
      setErrorApi(err.response?.data?.error || err.response?.data?.mensaje || 'Error al guardar el club');
    }
  };

  if (cargando) return <p className="text-center mt-10">Cargando datos del club... ⏳</p>;

  return (
    <div className="max-w-2xl mx-auto py-10 px-4">
      {/* BOTÓN VOLVER DINÁMICO A LA PANTALLA ANTERIOR */}
      <button
        type="button"
        onClick={volverAnterior}
        className="inline-flex items-center text-sm font-bold text-primary hover:underline mb-6 cursor-pointer"
      >
        ← Volver
      </button>

      <div className="bg-white p-8 rounded-xl shadow-lg border border-slate-200">
        <h2 className="text-3xl font-bold text-primary mb-6">
          {id ? 'Editar Club' : 'Registrar Nuevo Club'}
        </h2>

        {/* Cartel de error proveniente del servidor */}
        {errorApi && (
          <div className="bg-red-100 !text-red-700 p-3 rounded-lg mb-4 font-medium">
            {errorApi}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          {/* OPCIÓN EXCLUSIVA ADMIN: MARCAR COMO SPONSOR */}
          {esAdmin && (
            <label className="flex items-center justify-between gap-3 p-4 rounded-xl bg-amber-50 border border-amber-300 cursor-pointer">
              <div>
                <span className="block text-sm font-extrabold !text-amber-950">
                  ⭐ Club Sponsor / Auspiciante Oficial
                </span>
                <span className="block text-xs !text-amber-800">
                  Destaca este club primero en el listado y muestra su sello de patrocinador oficial.
                </span>
              </div>
              <input
                type="checkbox"
                {...register('esSponsor')}
                className="w-5 h-5 accent-amber-600 cursor-pointer shrink-0"
              />
            </label>
          )}

          <div>
            <label className="block text-sm font-bold mb-1">Nombre del Club *</label>
            <input
              type="text"
              placeholder="Ej: Los Pinos Pádel"
              {...register('nombre', { required: 'El nombre del club es obligatorio' })}
              className="w-full bg-slate-50 border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-secondary outline-none"
            />
            {errors.nombre && <p className="text-red-500 text-xs mt-1">{errors.nombre.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-bold mb-1">Departamento *</label>
            <select
              {...register('departamento', { required: 'Seleccioná un departamento' })}
              className="w-full bg-slate-50 border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-secondary outline-none"
            >
              {DEPARTAMENTOS_CATAMARCA.map((dep) => (
                <option key={dep} value={dep}>
                  {dep}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold mb-1">Dirección *</label>
            <input
              type="text"
              placeholder="Ej: Av. Belgrano 1250, Catamarca"
              {...register('direccion', { required: 'La dirección es obligatoria' })}
              className="w-full bg-slate-50 border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-secondary outline-none"
            />
            {errors.direccion && <p className="text-red-500 text-xs mt-1">{errors.direccion.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-bold mb-1">Teléfono / WhatsApp *</label>
            <input
              type="text"
              placeholder="Ej: 3834123456"
              {...register('telefono', { required: 'El teléfono es obligatorio' })}
              className="w-full bg-slate-50 border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-secondary outline-none"
            />
            {errors.telefono && <p className="text-red-500 text-xs mt-1">{errors.telefono.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-bold mb-1">Servicios (separados por coma)</label>
            <input
              type="text"
              placeholder="Ej: Canchas blindex, Cantina, Estacionamiento, Vestuarios"
              {...register('servicios')}
              className="w-full bg-slate-50 border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-secondary outline-none"
            />
          </div>

          {/* SECCIÓN OPCIONAL: IMAGEN, UBICACIÓN, TURNERO Y REDES SOCIALES */}
          <div className="pt-4 mt-2 border-t border-slate-200 space-y-4">
            <div>
              <h3 className="text-base font-bold text-primary">Imagen, Ubicación y Redes Sociales (Opcional)</h3>
              <p className="text-xs text-gray-500">
                Completá la foto de portada y los enlaces que tenga el club para mostrarlos en su ficha.
              </p>
            </div>

            <div>
              <label className="block text-sm font-bold mb-1">🖼️ URL de Imagen / Portada del Club</label>
              <input
                type="text"
                placeholder="Ej: https://images.unsplash.com/... (si queda vacío usa imagen por defecto)"
                {...register('imagen')}
                className="w-full bg-slate-50 border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-secondary outline-none text-sm"
              />

              {/* Vista previa en vivo si hay URL cargada */}
              {imagenUrlActual?.trim() && (
                <div className="mt-2 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 h-36 flex items-center justify-center">
                  {!errorPreview ? (
                    <img
                      src={imagenUrlActual.trim()}
                      alt="Vista previa del club"
                      onError={() => setErrorPreview(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <p className="text-xs text-amber-700 font-semibold px-4 text-center">
                      ⚠️ No se pudo cargar la vista previa desde esa URL (se mostrará la imagen por defecto).
                    </p>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-bold mb-1">🎾 Link para Reservar Turno (PlayWith, AlquilaTuCancha, etc.)</label>
              <input
                type="text"
                placeholder="Ej: https://manager.playwith.com.ar/..."
                {...register('reservarTurno')}
                className="w-full bg-slate-50 border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-secondary outline-none text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-bold mb-1">📍 Link de Google Maps</label>
              <input
                type="text"
                placeholder="Ej: https://maps.app.goo.gl/..."
                {...register('ubicacionMaps')}
                className="w-full bg-slate-50 border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-secondary outline-none text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold mb-1">📸 Instagram</label>
                <input
                  type="text"
                  placeholder="Ej: @ilpadel o https://instagram.com/..."
                  {...register('instagram')}
                  className="w-full bg-slate-50 border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-secondary outline-none text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-bold mb-1">📘 Facebook</label>
                <input
                  type="text"
                  placeholder="Ej: https://facebook.com/..."
                  {...register('facebook')}
                  className="w-full bg-slate-50 border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-secondary outline-none text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-bold mb-1">✖️ X (Twitter)</label>
                <input
                  type="text"
                  placeholder="Ej: @ilpadel o https://x.com/..."
                  {...register('x')}
                  className="w-full bg-slate-50 border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-secondary outline-none text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-bold mb-1">🌐 Sitio Web</label>
                <input
                  type="text"
                  placeholder="Ej: https://..."
                  {...register('sitioWeb')}
                  className="w-full bg-slate-50 border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-secondary outline-none text-sm"
                />
              </div>
            </div>
          </div>

          <div className="flex gap-4 mt-6">
            <button
              type="button"
              onClick={volverAnterior}
              className="w-1/3 bg-slate-200 border border-slate-300 !text-slate-900 font-bold py-3 rounded-lg hover:bg-slate-300 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-2/3 bg-secondary !text-slate-950 font-extrabold py-3 rounded-lg hover:bg-lime-500 disabled:opacity-50 transition-colors cursor-pointer shadow-xs"
            >
              {isSubmitting ? 'Guardando...' : id ? 'Guardar Cambios' : 'Crear Club'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ClubForm;