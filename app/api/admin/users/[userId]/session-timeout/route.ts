import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, SESSION_TTL_MS, SESSION_UNTIMED_TTL_MS } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({ enabled: z.boolean() });

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ userId: string }> },
) {
  const session = await requireAuth("ADMIN");
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid timeout setting." }, { status: 400 });
  }

  const { userId } = await context.params;
  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + (parsed.data.enabled ? SESSION_TTL_MS : SESSION_UNTIMED_TTL_MS),
  );
  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.user.updateMany({
      where: { id: userId, role: "USER" },
      data: { autoLogoutEnabled: parsed.data.enabled },
    });
    if (result.count === 0) return false;

    await tx.userSession.updateMany({
      where: { userId, revokedAt: null, expiresAt: { gt: now } },
      data: { expiresAt },
    });
    return true;
  });

  if (!updated) return NextResponse.json({ error: "User not found." }, { status: 404 });
  return NextResponse.json({ enabled: parsed.data.enabled });
}
