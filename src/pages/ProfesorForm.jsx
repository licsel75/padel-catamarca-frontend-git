import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams, useLocation } from 'react-router';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

// Defino los niveles de entrenamiento afuera del componente como una constante inmutable
const NIVELES_DISPONIBLES = [
  'Iniciación',
  '7ma',
  '6ta',
  '5ta',
  '4ta',
  '3ra',
  'Damas',
  'Menores'
];

function ProfesorForm() {
  // Si viene 'id' en la URL (/admin/profesores/editar/:id), estoy editando como Admin;
  // si es undefined (/admin/mi-anuncio-profesor), el propio profesor gestiona su anuncio.
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const esAdmin = user?.rol === 'admin';

  const rutaRetorno = location.state?.volverA || (id ? '/admin?tab=profesores' : '/admin');

  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      activo: true,
      esDestacado: false
    }
  });

  const [clubesDisponibles, setClubesDisponibles] = useState([]);
  const [clubesSeleccionados, setClubesSeleccionados] = useState([]);
  const [nivelesSeleccionados, setNivelesSeleccionados] = useState([]);
  const [nombreProfesorEditado, setNombreProfesorEditado] = useState('');

  const [loadingDatos, setLoadingDatos] = useState(true);
  const [errorApi, setErrorApi] = useState(null);

  const activoActual = watch('activo');

  useEffect(() => {
    const cargarDatosIniciales = async () => {
      setLoadingDatos(true);
      try {
        // 1. Traigo todos los clubes disponibles
        const resClubes = await api.get('/clubes');
        setClubesDisponibles(resClubes.data);

        // 2. Cargo el perfil según si estoy editando por ID (Admin) o mi propio perfil (Profesor)
        let perfilExistente = null;

        if (id) {
          // Intento primero GET /profesores/:id y si el backend solo tiene el listado general, lo busco ahí
          try {
            const resUno = await api.get(`/profesores/${id}`);
            perfilExistente = resUno.data;
          } catch {
            const resTodos = await api.get('/profesores');
            perfilExistente = resTodos.data.find((p) => p._id === id) || null;
          }
          if (perfilExistente?.usuario?.nombre) {
            setNombreProfesorEditado(perfilExistente.usuario.nombre);
          }
        } else {
          const resPerfil = await api.get('/profesores/mi-perfil');
          perfilExistente = resPerfil.data;
        }

        // 3. Si existe un perfil previo, hidrato todo el formulario
        if (perfilExistente) {
          setValue('titulo', perfilExistente.titulo);
          setValue('estudios', perfilExistente.estudios || '');
          setValue('diasHorarios', perfilExistente.diasHorarios);
          setValue('telefono', perfilExistente.telefono);
          setValue('descripcion', perfilExistente.descripcion || '');
          setValue('activo', perfilExistente.activo);
          setValue('esDestacado', Boolean(perfilExistente.esDestacado));

          setClubesSeleccionados(
            perfilExistente.clubes ? perfilExistente.clubes.map((c) => c._id || c) : []
          );
          setNivelesSeleccionados(perfilExistente.niveles || []);
        } else if (id) {
          setErrorApi('No se encontró el anuncio del profesor seleccionado.');
        }
      } catch (err) {
        setErrorApi('No se pudieron cargar los datos del formulario.');
      } finally {
        setLoadingDatos(false);
      }
    };

    cargarDatosIniciales();
  }, [id, setValue]);

  const toggleClub = (clubId) => {
    setClubesSeleccionados((prev) =>
      prev.includes(clubId) ? prev.filter((item) => item !== clubId) : [...prev, clubId]
    );
  };

  const toggleNivel = (nivel) => {
    setNivelesSeleccionados((prev) =>
      prev.includes(nivel) ? prev.filter((n) => n !== nivel) : [...prev, nivel]
    );
  };

  const onSubmit = async (data) => {
    try {
      setErrorApi(null);

      const payload = {
        titulo: data.titulo,
        estudios: data.estudios,
        clubes: clubesSeleccionados,
        niveles: nivelesSeleccionados,
        diasHorarios: data.diasHorarios,
        telefono: data.telefono,
        descripcion: data.descripcion,
        activo: data.activo,
        ...(esAdmin && { esDestacado: Boolean(data.esDestacado) })
      };

      if (id) {
        // Edición como Administrador sobre el perfil de un profesor específico
        await api.put(`/profesores/${id}`, payload);
        alert('Anuncio del profesor actualizado ✅');
      } else {
        // Upsert del propio profesor logueado
        await api.post('/profesores/mi-perfil', payload);
        alert('Tu anuncio profesional fue guardado ✅');
      }

      navigate(rutaRetorno);
    } catch (err) {
      setErrorApi(err.response?.data?.error || 'Error al guardar el anuncio profesional.');
    }
  };

  if (loadingDatos) {
    return <p className="text-center mt-16 text-gray-500">Cargando perfil profesional... ⏳</p>;
  }

  return (
    <div className="max-w-2xl mx-auto py-10 px-4">
      {/* Navegación rápida dinámica a la vista anterior */}
      <button
        type="button"
        onClick={() => navigate(rutaRetorno)}
        className="inline-flex items-center text-sm font-bold text-primary hover:underline mb-6 cursor-pointer"
      >
        ← Volver
      </button>

      <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 md:p-8">
        <h1 className="text-2xl md:text-3xl font-black text-primary mb-2">
          {id
            ? `🎓 Editar Anuncio${nombreProfesorEditado ? `: ${nombreProfesorEditado}` : ''}`
            : '🎓 Mi Anuncio de Profesor'}
        </h1>
        <p className="text-sm text-gray-500 mb-6">
          Esta tarjeta se mostrará en la sección pública de Profesores para que los jugadores puedan contactar por WhatsApp.
        </p>

        {errorApi && (
          <div className="bg-red-100 !text-red-700 p-3 rounded-lg mb-6 text-sm font-semibold">
            {errorApi}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
             {/* Interruptor exclusivo de Administrador para destacar el anuncio */}
          {esAdmin && (
            <div className="flex items-center justify-between bg-amber-50 p-4 rounded-xl border border-amber-300">
              <div>
                <p className="text-sm font-bold !text-amber-950">⭐ Anuncio Destacado (Solo Admin)</p>
                <p className="text-xs !text-amber-800">
                  Posiciona este profesor con insignia especial y prioridad en el directorio público.
                </p>
              </div>
              <input
                type="checkbox"
                {...register('esDestacado')}
                className="w-5 h-5 accent-amber-600 cursor-pointer"
              />
            </div>
          )}
          {/* Título */}
          <div>
            <label className="block text-sm font-bold mb-1">
              Título del anuncio *
            </label>
            <input
              type="text"
              {...register('titulo', {
                required: 'El título es obligatorio',
                maxLength: { value: 60, message: 'Máximo 60 caracteres' }
              })}
              placeholder="Ej: Clases individuales, grupales y clínicas"
              className="w-full bg-slate-50 border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-secondary outline-none"
            />
            {errors.titulo && <p className="text-red-500 text-xs mt-1 font-semibold">{errors.titulo.message}</p>}
          </div>

          {/* Certificaciones */}
          <div>
            <label className="block text-sm font-bold mb-1">
              Certificaciones / Experiencia (APA, AJPP, Categoría)
            </label>
            <input
              type="text"
              {...register('estudios', {
                maxLength: { value: 250, message: 'Máximo 250 caracteres' }
              })}
              placeholder="Ej: Instructor Certificado APA • Jugador 2da Categoría"
              className="w-full bg-slate-50 border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-secondary outline-none"
            />
          </div>

          {/* Disponibilidad horaria */}
          <div>
            <label className="block text-sm font-bold mb-1">
              Días y horarios disponibles *
            </label>
            <input
              type="text"
              {...register('diasHorarios', {
                required: 'Indicá tus días y horarios',
                maxLength: { value: 100, message: 'Máximo 100 caracteres' }
              })}
              placeholder="Ej: Lunes a Viernes de 14:00 a 21:00 hs"
              className="w-full bg-slate-50 border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-secondary outline-none"
            />
            {errors.diasHorarios && (
              <p className="text-red-500 text-xs mt-1 font-semibold">{errors.diasHorarios.message}</p>
            )}
          </div>

          {/* WhatsApp */}
          <div>
            <label className="block text-sm font-bold mb-1">
              WhatsApp de contacto (sin 0 ni 15) *
            </label>
            <input
              type="text"
              {...register('telefono', {
                required: 'El teléfono es obligatorio para el botón de WhatsApp'
              })}
              placeholder="Ej: 3834123456"
              className="w-full bg-slate-50 border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-secondary outline-none"
            />
            {errors.telefono && <p className="text-red-500 text-xs mt-1 font-semibold">{errors.telefono.message}</p>}
          </div>

          {/* Clubes donde dicta clases (con alto contraste en claro y oscuro) */}
          <div>
            <label className="block text-sm font-bold mb-2">
              Clubes donde dictás clases
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto border border-slate-300 p-3 rounded-lg bg-slate-50">
              {clubesDisponibles.map((club) => {
                const seleccionado = clubesSeleccionados.includes(club._id);
                return (
                  <label
                    key={club._id}
                    className={`flex items-center gap-2 text-sm cursor-pointer p-2.5 rounded-lg transition-all ${
                      seleccionado
                        ? 'bg-slate-200 border-2 border-primary !text-slate-950 font-bold shadow-2xs'
                        : 'bg-white border border-slate-300 !text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={seleccionado}
                      onChange={() => toggleClub(club._id)}
                      className="accent-primary w-4 h-4 shrink-0"
                    />
                    <span className="truncate">
                      {club.nombre}{' '}
                      <span className="text-xs !text-slate-500">({club.departamento || 'Capital'})</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Selector múltiple tipo chips para niveles (legible en ambos temas) */}
          <div>
            <label className="block text-sm font-bold mb-2">
              Niveles y categorías que entrenás
            </label>
            <div className="flex flex-wrap gap-2">
              {NIVELES_DISPONIBLES.map((nivel) => {
                const seleccionado = nivelesSeleccionados.includes(nivel);
                return (
                  <button
                    key={nivel}
                    type="button"
                    onClick={() => toggleNivel(nivel)}
                    className={`px-3.5 py-1.5 rounded-full text-xs border transition-all cursor-pointer ${
                      seleccionado
                        ? 'bg-secondary border-secondary !text-slate-950 font-extrabold shadow-2xs'
                        : 'bg-slate-100 border-slate-300 !text-slate-800 font-semibold hover:bg-slate-200'
                    }`}
                  >
                    {nivel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Descripción */}
          <div>
            <label className="block text-sm font-bold mb-1">
              Descripción de tu metodología (Máx. 250 caracteres)
            </label>
            <textarea
              rows={3}
              {...register('descripcion', {
                maxLength: { value: 250, message: 'Máximo 250 caracteres' }
              })}
              placeholder="Ej: Entrenamiento técnico-táctico, preparación para torneos y clases para principiantes desde cero."
              className="w-full bg-slate-50 border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-secondary outline-none"
            />
          </div>

          {/* Interruptor de visibilidad */}
          <div className="flex items-center justify-between bg-slate-100 p-4 rounded-xl border border-slate-300">
            <div>
              <p className="text-sm font-bold !text-slate-900">Estado de la publicación</p>
              <p className="text-xs !text-slate-600">
                {activoActual
                  ? 'Visible públicamente en la sección Profesores.'
                  : 'Pausada (oculta al público temporalmente).'}
              </p>
            </div>
            <input
              type="checkbox"
              {...register('activo')}
              className="w-5 h-5 accent-primary cursor-pointer"
            />
          </div>

       

          {/* Botones de acción */}
          <div className="flex gap-4 pt-2">
            <button
              type="button"
              onClick={() => navigate(rutaRetorno)}
              className="w-1/3 bg-slate-200 border border-slate-300 !text-slate-900 font-bold py-3 rounded-lg hover:bg-slate-300 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-2/3 bg-secondary !text-slate-950 font-extrabold text-base py-3 rounded-lg hover:bg-lime-500 transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
            >
              {isSubmitting ? 'Guardando...' : id ? 'Guardar Cambios' : 'Guardar Anuncio'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ProfesorForm;