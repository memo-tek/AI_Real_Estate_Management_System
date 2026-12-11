import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_UID } from "@/lib/auth/constants";

function copyCookies(source: NextResponse, target: NextResponse) {
  source.cookies.getAll().forEach((cookie) => {
    target.cookies.set(cookie.name, cookie.value, cookie);
  });
}

function clearSupabaseCookies(request: NextRequest, target: NextResponse) {
  request.cookies.getAll().forEach((cookie) => {
    if (cookie.name.startsWith("sb-")) {
      target.cookies.delete(cookie.name);
    }
  });
}

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          response = NextResponse.next({ request });

          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const { pathname, search } = request.nextUrl;
  const isDashboardRoute =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const isLoginRoute = pathname === "/login";

  const hasSupabaseCookies = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-"));

  // Validates the user directly with Supabase Auth and refreshes expired tokens.
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  const isAuthenticated = !error && Boolean(user);
  const isAuthorizedAdmin = isAuthenticated && user?.id === ADMIN_UID;

  if (isDashboardRoute) {
    if (!isAuthenticated) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = "";
      loginUrl.searchParams.set("redirectTo", `${pathname}${search}`);
      if (hasSupabaseCookies) {
        loginUrl.searchParams.set("error", "session-expired");
      }

      const redirectResponse = NextResponse.redirect(loginUrl);
      copyCookies(response, redirectResponse);
      if (hasSupabaseCookies) {
        clearSupabaseCookies(request, redirectResponse);
      }
      return redirectResponse;
    }

    if (!isAuthorizedAdmin) {
      await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = "";
      loginUrl.searchParams.set("error", "unauthorized");

      const redirectResponse = NextResponse.redirect(loginUrl);
      copyCookies(response, redirectResponse);
      clearSupabaseCookies(request, redirectResponse);
      return redirectResponse;
    }
  }

  if (isLoginRoute) {
    if (isAuthorizedAdmin) {
      const dashboardUrl = request.nextUrl.clone();
      dashboardUrl.pathname = "/dashboard";
      dashboardUrl.search = "";

      const redirectResponse = NextResponse.redirect(dashboardUrl);
      copyCookies(response, redirectResponse);
      return redirectResponse;
    }

    if (isAuthenticated && !isAuthorizedAdmin) {
      await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
      clearSupabaseCookies(request, response);
    }
  }

  return response;
}
