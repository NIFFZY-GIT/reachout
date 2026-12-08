import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  status: z.enum(["OPEN", "RESOLVED", "ARCHIVED"]).optional(),
  safetyFlag: z.enum(["NORMAL", "NEEDS_ATTENTION", "URGENT_SAFETY_CONCERN"]).optional(),
});

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ conversationId: string }> },
) {
  const session = await requireAuth("ADMIN");
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { conversationId } = await context.params;
  const after = request.nextUrl.searchParams.get("after");
  const afterDate = after ? new Date(after) : null;
  const now = new Date();
  const selectedConversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: { userId: true },
  });
  if (!selectedConversation) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const siblingConversations = await prisma.conversation.findMany({
    where: { userId: selectedConversation.userId },
    select: { id: true },
  });
  const conversationIds = siblingConversations.map((conversation) => conversation.id);
  const settings = await prisma.appSetting.findUnique({
    where: { id: "global" },
    select: { userSessionTimeoutEnabled: true },
  });
  await prisma.$transaction([
    prisma.adminMessage.updateMany({
      where: { conversationId: { in: conversationIds }, senderRole: "USER", isRead: false },
      data: { isRead: true, readAt: now },
    }),
    prisma.userMessage.updateMany({
      where: { conversationId: { in: conversationIds }, senderRole: "USER", isRead: false },
      data: { isRead: true, readAt: now },
    }),
    prisma.conversation.updateMany({
      where: { id: { in: conversationIds }, adminUnreadCount: { gt: 0 } },
      data: { adminUnreadCount: 0 },
    }),
  ]);
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          email: true,
          autoLogoutEnabled: true,
          sessions: {
            where: { revokedAt: null, expiresAt: { gt: now } },
            orderBy: { expiresAt: "desc" },
            take: 1,
            select: { expiresAt: true },
          },
        },
      },
      adminMessages: {
        where:
          afterDate && !Number.isNaN(afterDate.getTime())
            ? {
                conversationId: { in: conversationIds },
                createdAt: { gte: new Date(afterDate.getTime() - 2000) },
              }
            : { conversationId: { in: conversationIds } },
        orderBy: { createdAt: "asc" },
      },
      adminNotes: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!conversation) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { user, ...conversationData } = conversation;
  const receipts = await prisma.adminMessage.findMany({
    where: { conversationId: { in: conversationIds }, senderRole: "ADMIN" },
    select: { id: true, isRead: true, readAt: true },
  });
  return NextResponse.json({
    conversation: {
      ...conversationData,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        autoLogoutEnabled: user.autoLogoutEnabled ?? settings?.userSessionTimeoutEnabled ?? false,
      },
      userSessionExpiresAt: user.sessions[0]?.expiresAt ?? null,
      userIsTyping:
        Boolean(conversation.userTypingUntil) &&
        conversation.userTypingUntil!.getTime() > Date.now(),
    },
    receipts,
  }, {
    headers: { "Cache-Control": "no-store, private" },
  });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ conversationId: string }> },
) {
  const session = await requireAuth("ADMIN");
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });
  const { conversationId } = await context.params;
  const conversation = await prisma.conversation.update({
    where: { id: conversationId },
    data: parsed.data,
  });
  return NextResponse.json({ conversation });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ conversationId: string }> },
) {
  const session = await requireAuth("ADMIN");
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { conversationId } = await context.params;
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: { userId: true, user: { select: { role: true } } },
  });
  if (!conversation || conversation.user.role !== "USER") {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }

  const deleted = await prisma.$transaction(async (tx) => {
    const result = await tx.conversation.deleteMany({
      where: { id: conversationId },
    });
    if (result.count === 0) return false;

    await tx.userSession.updateMany({
      where: { userId: conversation.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return true;
  });

  if (!deleted) {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
