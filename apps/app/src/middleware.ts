import { type NextRequest, NextResponse } from 'next/server';

// The middleware runs on the Edge runtime, so it cannot import the Prisma-backed
// `auth()` helper. It only checks which session cookies are present; the API
// server enforces the real JWT checks on every request.
const SESSION_COOKIES = [
  'authjs.session-token',
  '__Secure-authjs.session-token',
];

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const isAuthPage = pathname.startsWith('/auth/');
  const isLoggedIn = SESSION_COOKIES.some((name) => req.cookies.has(name));

  // Redirect logged-in users away from auth pages
  if (isLoggedIn && isAuthPage) {
    return NextResponse.redirect(new URL('/app/dashboard', req.nextUrl));
  }

  // Redirect unauthenticated users from app pages to sign-in
  if (!isLoggedIn && !isAuthPage) {
    return NextResponse.redirect(
      new URL(
        `/auth/signin?callbackUrl=${encodeURIComponent(pathname + search)}`,
        req.nextUrl,
      ),
    );
  }

  return NextResponse.next();
}

// Runs only on app and auth pages; the landing page and other public pages skip it.
export const config = {
  matcher: ['/app/:path*', '/auth/:path*'],
};
