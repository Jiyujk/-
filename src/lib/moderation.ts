import { prisma } from "./prisma";

interface BanOptions {
  permanent?: boolean;
  days?: number;
  reason: string;
  bannedById: string;
}

export async function banIp(ip: string, opts: BanOptions): Promise<void> {
  const bannedUntil =
    opts.permanent || !opts.days
      ? null
      : new Date(Date.now() + opts.days * 86400000);

  await prisma.bannedIP.upsert({
    where: { ipAddress: ip },
    create: {
      ipAddress: ip,
      bannedUntil,
      reason: opts.reason,
      bannedById: opts.bannedById,
    },
    update: {
      bannedUntil,
      reason: opts.reason,
      bannedById: opts.bannedById,
    },
  });
}

export async function banUser(
  userId: string,
  opts: BanOptions
): Promise<void> {
  const banUntil =
    opts.permanent || !opts.days
      ? null
      : new Date(Date.now() + opts.days * 86400000);

  await prisma.user.update({
    where: { id: userId },
    data: { isBanned: true, banUntil, banReason: opts.reason },
  });
}

export async function handleJunkDocument(
  documentId: string,
  adminId: string,
  banDays?: number
): Promise<void> {
  const doc = await prisma.document.findUnique({
    where: { id: documentId },
    include: { creator: true },
  });
  if (!doc) return;

  await prisma.document.update({
    where: { id: documentId },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
      deletedReason: "뻘문서 자동 삭제",
      isJunk: true,
    },
  });

  const permanent = banDays === undefined;
  const banOpts: BanOptions = {
    permanent,
    days: banDays,
    reason: `뻘문서 작성 (문서 ID: ${documentId})`,
    bannedById: adminId,
  };

  await banIp(doc.creatorIp, banOpts);

  if (doc.creator) {
    await banUser(doc.creator.id, banOpts);
    if (doc.creator.lastIp && doc.creator.lastIp !== doc.creatorIp) {
      await banIp(doc.creator.lastIp, banOpts);
    }
  }
}

export async function isIpBanned(ip: string): Promise<boolean> {
  const ban = await prisma.bannedIP.findUnique({ where: { ipAddress: ip } });
  if (!ban) return false;
  if (!ban.bannedUntil) return true;
  return ban.bannedUntil > new Date();
}
