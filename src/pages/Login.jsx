import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, Link } from 'react-router';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

function Login() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();
  const [errorApi, setErrorApi] = useState(null);
  // Estado booleano para alternar la visibilidad de la contraseña
  const [mostrarPassword, setMostrarPassword] = useState(false);

  const navigate = useNavigate();
  const { login } = useAuth();

  const onSubmit = async (data) => {
    try {
      setErrorApi(null);

      // Hacemos la petición a nuestro Backend
      const response = await api.post('/auth/login', {

        
        email: data.email,
        password: data.password
      });
      //console.log(response); quería ver 

      // El backend nos devuelve { token, user }
      const { token, user } = response.data;

      // Guardamos la sesión en el AuthContext
      login(user, token);

      // Redirigimos según el rol del usuario
      if (['admin', 'organizador', 'dueño_club', 'profesor'].includes(user.rol)) {
        navigate('/admin');
      } else {
        navigate('/torneos');
      }
    } catch (err) {
      // Si el backend dice que las credenciales son inválidas (401)
      setErrorApi(err.response?.data?.error || 'Error al iniciar sesión');
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center bg-surface px-4 py-10">
      <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-xl border border-slate-200">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-black text-primary">Bienvenido de nuevo</h2>
          <p className="text-gray-500 mt-2">Ingresá a tu cuenta para gestionar tus actividades.</p>
        </div>

        {errorApi && (
          <div className="bg-red-100 !text-red-700 p-3 rounded-lg mb-6 text-sm font-semibold text-center">
            {errorApi}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Email</label>
            <input
              type="email"
              {...register('email', {
                required: 'El email es obligatorio',
                pattern: { value: /^\S+@\S+$/i, message: 'Email inválido' }
              })}
              className="w-full bg-slate-50 border border-slate-300 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
              placeholder="tu@email.com"
            />
            {errors.email && <p className="text-red-500 text-xs mt-1 font-semibold">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Contraseña</label>
            <div className="relative">
              <input
                type={mostrarPassword ? 'text' : 'password'}
                {...register('password', { required: 'La contraseña es obligatoria' })}
                className="w-full bg-slate-50 border border-slate-300 p-3 pr-11 rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
                placeholder="••••••••"
              />


             <button
  type="button"
  onClick={() => setMostrarPassword((prev) => !prev)}
  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
  tabIndex={-1}
>
  {mostrarPassword ? (
    /* Ojo tachado (Ocultar) */
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
    </svg>
  ) : (
    /* Ojo abierto (Mostrar) */
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )}
  
</button>


            </div>
            {errors.password && <p className="text-red-500 text-xs mt-1 font-semibold">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-secondary !text-slate-950 font-extrabold text-lg py-3 rounded-lg mt-2 hover:bg-lime-500 disabled:opacity-50 transition-colors cursor-pointer shadow-xs"
          >
            {isSubmitting ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>

        <p className="text-center text-gray-500 text-sm mt-6">
          ¿No tenés cuenta?{' '}
          <Link to="/registro" className="text-primary font-bold underline hover:text-secondary">
            Registrate acá
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Login;