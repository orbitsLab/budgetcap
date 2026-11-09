import { type NextRequest, NextResponse } from 'next/server';

// The middleware runs on the Edge runtime, so it cannot import the Prisma-backed
// `auth()` helper. It only checks which session cookies are present; the API
// server enforces the real JWT checks on every request.
const SESSION_COOKIES = [
  'authjs.session-token',
  '__Secure-authjs.session-token',
];
const DEMO_COOKIE = 'budgetcap_demo';

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isAuthPage =
    pathname.startsWith('/login') || pathname.startsWith('/register');
  const isLoggedIn =
    SESSION_COOKIES.some((name) => req.cookies.has(name)) ||
    req.cookies.has(DEMO_COOKIE);

  // Redirect logged-in users away from auth pages
  if (isLoggedIn && isAuthPage) {
    return NextResponse.redirect(new URL('/budget', req.nextUrl));
  }

  // Redirect unauthenticated users from dashboard to login
  if (!isLoggedIn && !isAuthPage) {
    return NextResponse.redirect(
      new URL(
        `/login?callbackUrl=${encodeURIComponent(pathname)}`,
        req.nextUrl,
      ),
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.png$).*)'],
};
