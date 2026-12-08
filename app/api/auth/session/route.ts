import { NextResponse } from "next/server";
import { isUserSessionTimeoutEnabled, requireAuth, touchSession } from "@/lib/auth";

export async function GET() {
  const session = await requireAuth();
  if (!session) return NextResponse.json({ authenticated: false }, { status: 401 });
  await touchSession();
  const sessionTimeoutEnabled =
    session.user.role === "USER" &&
    (session.user.autoLogoutEnabled ?? (await isUserSessionTimeoutEnabled()));
  return NextResponse.json({
    authenticated: true,
    user: {
      id: session.user.id,
      username: session.user.username,
      role: session.user.role,
    },
    sessionTimeoutEnabled,
    expiresAt: sessionTimeoutEnabled ? session.expiresAt.toISOString() : null,
  });
}
