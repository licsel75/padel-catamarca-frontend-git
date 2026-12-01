// Servicio dedicado a consultar feriados nacionales de Argentina (ArgentinaDatos API)
// alrededor de las fechas de un torneo, completamente desacoplado de las vistas de React.
const BASE_URL = 'https://api.argentinadatos.com/v1/feriados';

export const obtenerFeriadosCercanos = async (fechaInicioISO, fechaFinISO) => {
  if (!fechaInicioISO || !fechaFinISO) return [];

  // Extraigo solo YYYY-MM-DD para trabajar en UTC y evitar desfases por la zona horaria de Argentina (-3 hs)
  const inicioStr = fechaInicioISO.split('T')[0];
  const finStr = fechaFinISO.split('T')[0];

  // Calculo la ventana: desde 3 días antes del inicio hasta 3 días después del fin (ambos inclusive)
  const ventanaInicio = new Date(`${inicioStr}T00:00:00Z`);
  ventanaInicio.setUTCDate(ventanaInicio.getUTCDate() - 3);

  const ventanaFin = new Date(`${finStr}T23:59:59Z`);
  ventanaFin.setUTCDate(ventanaFin.getUTCDate() + 3);

  // Detecto qué año(s) abarca la ventana (por si un torneo cae cerca de Año Nuevo)
  const anios = [...new Set([ventanaInicio.getUTCFullYear(), ventanaFin.getUTCFullYear()])];

  // Consulto en paralelo los feriados de los años necesarios
  const respuestas = await Promise.all(
    anios.map(async (anio) => {
      const res = await fetch(`${BASE_URL}/${anio}`);
      if (!res.ok) throw new Error('Error al consultar feriados');
      return res.json();
    })
  );

  const todosLosFeriados = respuestas.flat();

  // Filtro solo los feriados que caen dentro de la ventana y les agrego una etiqueta contextual
  return todosLosFeriados
    .filter((f) => {
      const fechaFeriado = new Date(`${f.fecha}T12:00:00Z`);
      return fechaFeriado >= ventanaInicio && fechaFeriado <= ventanaFin;
    })
    .map((f) => {
      let relacion = 'Durante el torneo';
      if (f.fecha < inicioStr) relacion = 'Previo al inicio';
      else if (f.fecha > finStr) relacion = 'Posterior al cierre';

      return {
        fecha: f.fecha,
        nombre: f.nombre,
        tipo: f.tipo,
        relacion
      };
    });
};