import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  if (process.env.RETENTION_SECRET && request.headers.get("x-retention-secret") !== process.env.RETENTION_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const due = await prisma.conversation.findMany({
    where: {
      deletionStatus: "PENDING",
      deletionScheduledAt: { lte: new Date() },
      user: { is: { autoDeletionEnabled: true } },
    },
    select: { id: true },
  });
  let completed = 0;
  for (const conversation of due) {
    const deleted = await prisma.$transaction(async (tx) => {
      const current = await tx.conversation.findFirst({
        where: {
          id: conversation.id,
          deletionStatus: "PENDING",
          deletionScheduledAt: { lte: new Date() },
        },
        select: {
          deletionScheduledAt: true,
          user: { select: { autoDeletionEnabled: true } },
        },
      });
      if (!current?.deletionScheduledAt || !current.user.autoDeletionEnabled) return false;

      const logoutAt = new Date(current.deletionScheduledAt.getTime() - 10 * 60 * 1000);
      await tx.userMessage.deleteMany({
        where: { conversationId: conversation.id, createdAt: { lte: logoutAt } },
      });
      await tx.conversation.update({
        where: { id: conversation.id },
        data: { deletionStatus: "COMPLETED" },
      });
      return true;
    });
    if (deleted) completed += 1;
  }
  return NextResponse.json({ completed });
}
