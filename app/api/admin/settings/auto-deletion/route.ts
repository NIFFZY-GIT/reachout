import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({ enabled: z.boolean() });

export async function GET() {
  const session = await requireAuth("ADMIN");
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const settings = await prisma.appSetting.findUnique({
    where: { id: "global" },
    select: { userAutoDeletionEnabled: true },
  });
  return NextResponse.json({ enabled: settings?.userAutoDeletionEnabled ?? true });
}

export async function PATCH(request: NextRequest) {
  const session = await requireAuth("ADMIN");
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid automatic-deletion setting." }, { status: 400 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.appSetting.upsert({
      where: { id: "global" },
      create: {
        id: "global",
        userAutoDeletionEnabled: parsed.data.enabled,
      },
      update: { userAutoDeletionEnabled: parsed.data.enabled },
    });

    if (!parsed.data.enabled) {
      await tx.conversation.updateMany({
        where: { deletionStatus: "PENDING" },
        data: { deletionStatus: "NONE", deletionScheduledAt: null },
      });
    }
  });

  return NextResponse.json({ enabled: parsed.data.enabled });
}
