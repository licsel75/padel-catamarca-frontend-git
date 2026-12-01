import { useState, useRef, useEffect } from 'react';
import { Outlet, Link, NavLink } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [dropdownUsuario, setDropdownUsuario] = useState(false);
  const dropdownRef = useRef(null);

  const cerrarMenu = () => setMenuAbierto(false);

  // Cierro el menú desplegable del usuario si hace clic afuera
  useEffect(() => {
    const handleClickAfuera = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownUsuario(false);
      }
    };
    document.addEventListener('mousedown', handleClickAfuera);
    return () => document.removeEventListener('mousedown', handleClickAfuera);
  }, []);

  const formatearRol = (rol) => {
    const etiquetas = {
      admin: 'Admin',
      dueño_club: 'Dueño Club',
      organizador: 'Organizador',
      profesor: 'Profesor',
      jugador: 'Jugador'
    };
    return etiquetas[rol] || rol;
  };

  const linkClass = ({ isActive }) =>
    `relative group font-bold text-sm py-1 transition-colors ${isActive ? 'text-primary' : 'text-gray-600 hover:text-primary'}`;

  const underlineClass = (isActive) =>
    `block h-0.5 bg-secondary transition-all duration-300 mt-0.5 ${isActive ? 'w-full' : 'w-0 group-hover:w-full'}`;

  // Obtengo la inicial del nombre para el avatar circular
  const inicialUsuario = user?.nombre ? user.nombre.charAt(0).toUpperCase() : 'U';

  return (
    <div className="min-h-screen bg-surface font-display flex flex-col transition-colors duration-200">
      <header className="bg-white shadow-md sticky top-0 z-50 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-3.5 flex justify-between items-center gap-4">

          {/* IZQUIERDA: LOGO */}
          <Link
            to="/"
            onClick={cerrarMenu}
            className="text-xl sm:text-2xl font-black text-primary tracking-tight shrink-0"
          >
            CATAMARCA <span className="text-secondary">PÁDEL</span>
          </Link>

          {/* CENTRO: NAVEGACIÓN LIMPIA (SIEMPRE LOS MISMOS 6 ITEMS) */}
          <nav className="hidden lg:flex items-center gap-6 xl:gap-8">
            <NavLink to="/" end className={linkClass}>
              {({ isActive }) => (
                <>
                  <span>Inicio</span>
                  <span className={underlineClass(isActive)} />
                </>
              )}
            </NavLink>

            <NavLink to="/clubes" className={linkClass}>
              {({ isActive }) => (
                <>
                  <span>Clubes</span>
                  <span className={underlineClass(isActive)} />
                </>
              )}
            </NavLink>

            <NavLink to="/torneos" className={linkClass}>
              {({ isActive }) => (
                <>
                  <span>Torneos</span>
                  <span className={underlineClass(isActive)} />
                </>
              )}
            </NavLink>

            <NavLink to="/profesores" className={linkClass}>
              {({ isActive }) => (
                <>
                  <span>Profesores</span>
                  <span className={underlineClass(isActive)} />
                </>
              )}
            </NavLink>

            <NavLink to="/historia" className={linkClass}>
              {({ isActive }) => (
                <>
                  <span>Historia</span>
                  <span className={underlineClass(isActive)} />
                </>
              )}
            </NavLink>

            <NavLink to="/sponsors" className={linkClass}>
              {({ isActive }) => (
                <>
                  <span>Sponsors</span>
                  <span className={underlineClass(isActive)} />
                </>
              )}
            </NavLink>
          </nav>

          {/* DERECHA: TEMA + MENÚ DE USUARIO COMPACTO */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="p-2 rounded-lg bg-surface border border-gray-200 hover:border-secondary transition-colors text-base cursor-pointer"
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>

            {user ? (
              <div className="relative" ref={dropdownRef}>
                {/* BOTÓN ÚNICO DE PERFIL */}
                <button
                  type="button"
                  onClick={() => setDropdownUsuario((prev) => !prev)}
                  className="flex items-center gap-2.5 bg-surface hover:bg-gray-100 border border-gray-200 pl-2 pr-3 py-1.5 rounded-full transition-colors cursor-pointer"
                >
                  <span className="w-7 h-7 rounded-full bg-primary text-secondary font-black text-xs flex items-center justify-center shrink-0">
                    {inicialUsuario}
                  </span>
                  <span className="text-sm font-bold text-gray-700 max-w-[110px] truncate">
                    {user.nombre}
                  </span>
                  <svg
                    className={`w-4 h-4 text-gray-500 transition-transform ${dropdownUsuario ? 'rotate-180' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* MENÚ DESPLEGABLE DEL USUARIO */}
                {dropdownUsuario && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-200 py-2 z-50">
                    {/* Cabecera con nombre completo y rol */}
                    <div className="px-4 py-2.5 border-b border-gray-100">
                      <p className="text-sm font-bold text-primary truncate">{user.nombre}</p>
                      <span className="inline-block mt-1 bg-primary text-secondary text-[10px] font-extrabold uppercase px-2 py-0.5 rounded">
                        {formatearRol(user.rol)}
                      </span>
                    </div>

                    <div className="py-1">
                      <Link
                        to="/admin"
                        onClick={() => setDropdownUsuario(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-surface hover:text-primary transition-colors"
                      >
                        <span>⚙️</span> Mi Panel
                      </Link>

                      <Link
                        to="/admin?tab=favoritos"
                        onClick={() => setDropdownUsuario(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-surface hover:text-primary transition-colors"
                      >
                        <span>❤️</span> Mis Favoritos
                      </Link>
                    </div>

                    <div className="border-t border-gray-100 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setDropdownUsuario(false);
                          logout();
                        }}
                        className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <span>🚪</span> Cerrar sesión
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="bg-secondary text-primary px-5 py-2 rounded-lg font-extrabold text-sm hover:bg-lime-500 transition-colors"
              >
                Ingresar
              </Link>
            )}
          </div>

          {/* CONTROLES MÓVILES / TABLET: BOTÓN TEMA + HAMBURGUESA */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Cambiar tema"
              className="p-2 rounded-lg bg-surface text-primary border border-gray-200 text-base"
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>

            <button
              type="button"
              onClick={() => setMenuAbierto(!menuAbierto)}
              className="text-primary p-2 rounded-lg hover:bg-gray-100 focus:outline-none"
              aria-label="Abrir menú"
            >
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {menuAbierto ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* MENÚ DESPLEGABLE EN CELULAR / TABLET */}
        {menuAbierto && (
          <nav className="lg:hidden bg-white border-t border-gray-100 px-4 py-4 flex flex-col gap-3 shadow-lg">
            <Link to="/" onClick={cerrarMenu} className="font-semibold text-gray-700 py-2 border-b border-gray-100">
              Inicio
            </Link>
            <Link to="/clubes" onClick={cerrarMenu} className="font-semibold text-gray-700 py-2 border-b border-gray-100">
              Clubes
            </Link>
            <Link to="/torneos" onClick={cerrarMenu} className="font-semibold text-gray-700 py-2 border-b border-gray-100">
              Torneos
            </Link>
            <Link to="/profesores" onClick={cerrarMenu} className="font-semibold text-gray-700 py-2 border-b border-gray-100">
              Profesores
            </Link>
            <Link to="/historia" onClick={cerrarMenu} className="font-semibold text-gray-700 py-2 border-b border-gray-100">
              Historia
            </Link>
            <Link to="/sponsors" onClick={cerrarMenu} className="font-semibold text-gray-700 py-2 border-b border-gray-100">
              Sponsors
            </Link>

            {user ? (
              <>
                <Link
                  to="/admin?tab=favoritos"
                  onClick={cerrarMenu}
                  className="font-semibold text-gray-700 py-2 border-b border-gray-100"
                >
                  ❤️ Mis Favoritos
                </Link>
                <Link
                  to="/admin"
                  onClick={cerrarMenu}
                  className="text-primary font-bold py-2 border-b border-gray-100"
                >
                  Mi Panel
                </Link>
                <div className="flex justify-between items-center pt-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-gray-700">Hola, {user.nombre}</span>
                    <span className="bg-primary text-secondary text-[11px] font-extrabold uppercase px-2 py-0.5 rounded">
                      {formatearRol(user.rol)}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      cerrarMenu();
                      logout();
                    }}
                    className="bg-red-100 text-red-600 px-4 py-2 rounded-lg font-bold text-sm"
                  >
                    Salir
                  </button>
                </div>
              </>
            ) : (
              <Link
                to="/login"
                onClick={cerrarMenu}
                className="bg-secondary text-primary text-center py-2.5 rounded-lg font-bold"
              >
                Ingresar
              </Link>
            )}
          </nav>
        )}
      </header>

      <main className="flex-grow">
        <Outlet />
      </main>

      <footer className="bg-primary text-white mt-auto border-t border-gray-800">
        {/* BLOQUE COMUNITARIO PERSONA A PERSONA */}
        <div className="max-w-4xl mx-auto px-6 pt-12 pb-8 text-center">
          <span className="inline-block text-secondary font-extrabold text-xs uppercase tracking-widest mb-2">
            Comunidad Catamarca Pádel
          </span>
          <h3 className="text-2xl md:text-3xl font-black text-white mb-4">
            A esta página la construimos entre todos 🎾
          </h3>

          <div className="space-y-3 text-sm md:text-base text-gray-300 leading-relaxed max-w-3xl mx-auto">
            <p>
              Sabemos lo que pasa cada semana en nuestra provincia:surgen nuevos torneos, profesores, encuentros y diversas propuestas que terminan dispersos en estados de WhatsApp o publicaciones sueltas que se pierden en unas horas y dependen del "boca a boca".
            </p>
            <p>
              Este espacio nació para reunir en un solo lugar a quienes hacen latir nuestro deporte: <strong className="text-white">jugadores, profesores, dueños de clubes y organizadores varios</strong>. Pero una cartelera viva solo la podemos crear entre todos: si organizás una fecha, tenés un complejo, das clases o te llegó el flyer de un torneo nuevo, un encuentro, premiación o dato curioso, <strong className="text-secondary">sumate y compartilo</strong>.
            </p>
          </div>

          {/* CONTACTO DIRECTO CON EL ADMIN + ANTICIPO DE BUZÓN INTERNO */}
          <div className="mt-7 bg-white/5 border border-white/10 rounded-2xl p-5 max-w-2xl mx-auto">
            <p className="text-sm text-gray-200 mb-3">
              ¿Tenés info de un torneo, un complejo o una sugerencia para mejorar la guía? Mandame un mensaje directo y lo cargamos:
            </p>
           <a
  href="https://wa.me/5493834243569?text=Hola!%20Te%20escribo%20desde%20Catamarca%20P%C3%A1del%20para%20pasar%20info%20de%20un%20torneo%20o%20club"
  target="_blank"
  rel="noopener noreferrer"
  className="inline-flex items-center gap-2.5 bg-secondary !text-slate-950 font-extrabold text-sm px-6 py-3 rounded-lg hover:bg-lime-500 transition-colors shadow-md"
>
  <svg className="w-5 h-5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.274.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824zM12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2z" />
  </svg>
  <span className="!text-slate-950">Escribirle al Administrador por WhatsApp</span>
</a>
            <p className="text-xs text-gray-400 mt-3">
              Próximamente vas a poder dejar tus mensajes y aportes directamente desde tu panel de usuario.
            </p>
          </div>
        </div>

        {/* BARRA INFERIOR DE COPYRIGHT */}
        <div className="border-t border-white/10 py-5 px-4 text-center">
          <p className="text-xs md:text-sm text-gray-400">
            © 2026 Catamarca Pádel — Desarrollado por{' '}
            <a
              href="https://sistemassys.netlify.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-secondary font-bold hover:underline transition-colors"
            >
              S&amp;S Sistemas Informáticos
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}

export default Layout;