// Protege el panel de administración con usuario y contraseña.
// La contraseña NO va en este archivo: se lee de la variable ADMIN_PASSWORD
// que configuras en Vercel (Settings → Environment Variables).

export const config = {
  matcher: ['/admin', '/admin.html', '/admin-clasico.html', '/admin-clasico', '/admin.js', '/admin.css'],
};

const USUARIO = 'admin';

function iguales(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export default function middleware(request) {
  const clave = process.env.ADMIN_PASSWORD;
  const auth = request.headers.get('authorization') || '';

  if (clave && auth.startsWith('Basic ')) {
    try {
      const [user, ...rest] = atob(auth.slice(6)).split(':');
      if (iguales(user, USUARIO) && iguales(rest.join(':'), clave)) {
        return; // acceso correcto: Vercel sirve la página normalmente
      }
    } catch (e) {
      // cabecera inválida: se trata como acceso denegado
    }
  }

  // Sin contraseña configurada o datos incorrectos: se bloquea el panel.
  return new Response('Acceso restringido al panel de administración.', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Magna Arena Admin", charset="UTF-8"',
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
