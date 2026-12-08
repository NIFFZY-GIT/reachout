import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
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
    return NextResponse.json({ error: "Invalid automatic-deletion setting." }, { status: 400 });
  }

  const { userId } = await context.params;
  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.user.updateMany({
      where: { id: userId, role: "USER" },
      data: { autoDeletionEnabled: parsed.data.enabled },
    });
    if (result.count === 0) return false;

    if (!parsed.data.enabled) {
      await tx.conversation.updateMany({
        where: { userId, deletionStatus: "PENDING" },
        data: { deletionStatus: "NONE", deletionScheduledAt: null },
      });
    }
    return true;
  });

  if (!updated) return NextResponse.json({ error: "User not found." }, { status: 404 });
  return NextResponse.json({ enabled: parsed.data.enabled });
}
