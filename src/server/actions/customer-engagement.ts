"use server";

import { revalidatePath } from "next/cache";
import { getPrisma } from "@/lib/prisma/client";

const branchId = "branch_balibowlhouse_centro";
const defaultCampaignId = "review_campaign_google_mock";
const firstReviewRewardId = "review_reward_first_review_points";
const birthdayRewardId = "reward_birthday_mock";
const firstReviewRewardPoints = 25;

export type EngagementResult = {
  ok: boolean;
  message: string;
  customerId?: string;
  loyaltyPointsEarned?: number;
  reviewIntentId?: string;
};

export type CustomerCrmRow = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  birthday: string | null;
  totalOrders: number;
  totalSpend: number;
  lastVisit: string | null;
  segment: "Nuevo" | "Frecuente" | "VIP" | "Dormido" | "Embajador";
  points: number;
  referralCount: number;
  ambassadorCode: string | null;
  orders: Array<{ id: string; total: number; createdAt: string; status: string }>;
};

export type LoyaltySnapshot = {
  connected: boolean;
  customers: Array<{
    id: string;
    name: string;
    phone: string | null;
    points: number;
    tier: string;
    segment: CustomerCrmRow["segment"];
    totalSpend: number;
  }>;
  rewards: Array<{ id: string; name: string; description: string | null; pointsCost: number; isActive: boolean }>;
  transactions: Array<{ id: string; customerName: string; type: string; points: number; reason: string; reference: string | null; createdAt: string }>;
  redemptions: Array<{ id: string; customerName: string; rewardName: string; status: string; redeemedAt: string }>;
};

export type ReviewSnapshot = {
  connected: boolean;
  intents: Array<{
    id: string;
    customerName: string;
    customerPhone: string | null;
    orderId: string | null;
    status: string;
    rewardGranted: boolean;
    alreadyRewarded: boolean;
    createdAt: string;
    approvedAt: string | null;
    reviewUrl: string | null;
  }>;
  campaign: { id: string; name: string; rewardPoints: number } | null;
};

export type ClubSnapshot = {
  connected: boolean;
  customer: CustomerCrmRow | null;
  rewards: LoyaltySnapshot["rewards"];
  recentTransactions: LoyaltySnapshot["transactions"];
};

function normalizePhone(phone?: string | null) {
  const value = phone?.replace(/[^\d+]/g, "").trim();
  return value && value.length >= 8 ? value : null;
}

function pointsForSale(total: number) {
  return Math.floor(total / 10);
}

function segmentFor(input: { totalOrders: number; totalSpend: number; lastVisit: Date | null; ambassadorCode?: string | null }): CustomerCrmRow["segment"] {
  if (input.ambassadorCode) return "Embajador";
  if (input.totalSpend >= 1200) return "VIP";
  if (input.totalOrders >= 3) return "Frecuente";
  if (input.lastVisit) {
    const daysSinceLastVisit = (Date.now() - input.lastVisit.getTime()) / 86_400_000;
    if (daysSinceLastVisit >= 45) return "Dormido";
  }
  return "Nuevo";
}

async function ensureReviewFoundation() {
  const prisma = getPrisma();
  await prisma.reward.upsert({
    where: { id: birthdayRewardId },
    update: { name: "Bebida cumpleañera", pointsCost: 60, isActive: true },
    create: {
      id: birthdayRewardId,
      name: "Bebida cumpleañera",
      description: "Mock reward para Club Bali.",
      pointsCost: 60,
      isActive: true,
    },
  });
  await prisma.reward.upsert({
    where: { id: "reward_extra_aguacate_mock" },
    update: { name: "Extra aguacate", pointsCost: 35, isActive: true },
    create: {
      id: "reward_extra_aguacate_mock",
      name: "Extra aguacate",
      description: "Canje mock para toppings.",
      pointsCost: 35,
      isActive: true,
    },
  });
  await prisma.reward.upsert({
    where: { id: "reward_bowl_upgrade_mock" },
    update: { name: "Upgrade bowl", pointsCost: 90, isActive: true },
    create: {
      id: "reward_bowl_upgrade_mock",
      name: "Upgrade bowl",
      description: "Upgrade mock para bowls.",
      pointsCost: 90,
      isActive: true,
    },
  });
  const campaign = await prisma.reviewCampaign.upsert({
    where: { id: defaultCampaignId },
    update: { branchId, name: "Primera reseña Google Mock", isActive: true },
    create: {
      id: defaultCampaignId,
      branchId,
      name: "Primera reseña Google Mock",
      channel: "GOOGLE",
      qrSlug: "club-bali-review-mock",
      isActive: true,
    },
  });
  await prisma.reviewReward.upsert({
    where: { id: firstReviewRewardId },
    update: { reviewCampaignId: campaign.id, points: firstReviewRewardPoints, onlyFirstReview: true, requiresApproval: true },
    create: {
      id: firstReviewRewardId,
      reviewCampaignId: campaign.id,
      points: firstReviewRewardPoints,
      onlyFirstReview: true,
      requiresApproval: true,
    },
  });
  return campaign;
}

async function ensureCustomer(input: { name?: string; phone?: string | null; email?: string | null }) {
  const prisma = getPrisma();
  const phone = normalizePhone(input.phone);
  if (phone) {
    return prisma.customer.upsert({
      where: { phone },
      update: { name: input.name?.trim() || undefined, email: input.email?.trim() || undefined },
      create: { name: input.name?.trim() || `Cliente ${phone.slice(-4)}`, phone, email: input.email?.trim() || undefined, source: "POS" },
    });
  }
  return prisma.customer.create({ data: { name: input.name?.trim() || "Cliente mostrador", email: input.email?.trim() || undefined, source: "POS" } });
}

async function ensureLoyaltyAccount(customerId: string) {
  const prisma = getPrisma();
  return prisma.loyaltyAccount.upsert({
    where: { customerId },
    update: {},
    create: { customerId, points: 0, tier: "CLUB" },
  });
}

async function maybePromoteAmbassador(customerId: string) {
  const prisma = getPrisma();
  const [referrals, orders] = await Promise.all([
    prisma.referral.count({ where: { referrerCustomerId: customerId, status: "COMPLETED" } }),
    prisma.order.aggregate({ where: { customerId }, _sum: { total: true }, _count: true }),
  ]);
  const totalSpend = Number(orders._sum.total ?? 0);
  if (referrals >= 2 || totalSpend >= 1200 || orders._count >= 5) {
    await prisma.ambassadorProfile.upsert({
      where: { customerId },
      update: { status: "ACTIVE" },
      create: { customerId, code: `BALI-${customerId.slice(-6).toUpperCase()}`, status: "ACTIVE" },
    });
  }
}

async function grantLoyaltyPoints(input: { customerId: string; points: number; reason: string; reference: string }) {
  if (input.points <= 0) return false;
  const prisma = getPrisma();
  const existing = await prisma.loyaltyTransaction.findFirst({ where: { reference: input.reference, type: "EARNED" } });
  if (existing) return false;
  const account = await ensureLoyaltyAccount(input.customerId);
  await prisma.$transaction([
    prisma.loyaltyAccount.update({ where: { id: account.id }, data: { points: { increment: input.points } } }),
    prisma.loyaltyTransaction.create({
      data: {
        loyaltyAccountId: account.id,
        type: "EARNED",
        points: input.points,
        reason: input.reason,
        reference: input.reference,
      },
    }),
  ]);
  return true;
}

function revalidateEngagementViews() {
  revalidatePath("/pos");
  revalidatePath("/crm");
  revalidatePath("/loyalty");
  revalidatePath("/reviews");
  revalidatePath("/club");
  revalidatePath("/rewards");
}

export async function attachCustomerToOrder(input: {
  orderId: string;
  customerName?: string;
  customerPhone?: string;
  total: number;
  paymentVerified: boolean;
}): Promise<EngagementResult> {
  try {
    const prisma = getPrisma();
    const campaign = await ensureReviewFoundation();
    const hasCustomerInput = Boolean(input.customerName?.trim() || normalizePhone(input.customerPhone));
    const customer = hasCustomerInput ? await ensureCustomer({ name: input.customerName, phone: input.customerPhone }) : null;
    if (customer) {
      await prisma.order.update({ where: { id: input.orderId }, data: { customerId: customer.id } });
      await ensureLoyaltyAccount(customer.id);
      await prisma.customerEvent.create({
        data: {
          customerId: customer.id,
          type: "ORDER_ATTACHED",
          payload: { orderId: input.orderId, source: "POS", phase: "3" },
        },
      });
    }

    const reviewIntent = await prisma.customerReviewIntent.upsert({
      where: { id: `review_intent_${input.orderId}` },
      update: { customerId: customer?.id, status: "MANUAL_REVIEW" },
      create: {
        id: `review_intent_${input.orderId}`,
        reviewCampaignId: campaign.id,
        customerId: customer?.id,
        orderId: input.orderId,
        status: "MANUAL_REVIEW",
        reviewUrl: `/reviews?intent=review_intent_${input.orderId}`,
      },
    });

    const points = customer && input.paymentVerified ? pointsForSale(input.total) : 0;
    if (customer && points > 0) {
      await grantLoyaltyPoints({
        customerId: customer.id,
        points,
        reason: "Compra POS",
        reference: `ORDER:${input.orderId}`,
      });
      await maybePromoteAmbassador(customer.id);
    }
    revalidateEngagementViews();
    return {
      ok: true,
      message: customer ? "Cliente, loyalty y review intent actualizados." : "Review intent creado sin cliente.",
      customerId: customer?.id,
      loyaltyPointsEarned: points,
      reviewIntentId: reviewIntent.id,
    };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No se pudo actualizar CRM/Loyalty." };
  }
}

export async function awardSalePointsForVerifiedOrder(orderId: string): Promise<EngagementResult> {
  try {
    const prisma = getPrisma();
    const order = await prisma.order.findUnique({ where: { id: orderId }, include: { customer: true } });
    if (!order?.customerId) return { ok: true, message: "Orden verificada sin cliente asociado." };
    const points = pointsForSale(Number(order.total));
    const granted = await grantLoyaltyPoints({
      customerId: order.customerId,
      points,
      reason: "Compra POS",
      reference: `ORDER:${order.id}`,
    });
    await maybePromoteAmbassador(order.customerId);
    revalidateEngagementViews();
    return { ok: true, message: granted ? "Puntos de compra otorgados." : "Puntos de compra ya otorgados.", customerId: order.customerId, loyaltyPointsEarned: granted ? points : 0 };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No se pudieron otorgar puntos." };
  }
}

export async function approveReviewIntent(intentId: string): Promise<EngagementResult> {
  try {
    const prisma = getPrisma();
    await ensureReviewFoundation();
    const intent = await prisma.customerReviewIntent.findUnique({ where: { id: intentId }, include: { customer: true } });
    if (!intent) return { ok: false, message: "Review intent no encontrado." };
    if (!intent.customerId) {
      await prisma.customerReviewIntent.update({ where: { id: intent.id }, data: { status: "APPROVED", approvedAt: new Date() } });
      return { ok: true, message: "Review validada sin cliente; no se otorgaron puntos." };
    }
    const alreadyRewarded = await prisma.customerReviewIntent.findFirst({
      where: { customerId: intent.customerId, rewardedAt: { not: null }, id: { not: intent.id } },
    });
    if (alreadyRewarded || intent.rewardedAt) {
      await prisma.customerReviewIntent.update({
        where: { id: intent.id },
        data: { status: "APPROVED", approvedAt: intent.approvedAt ?? new Date() },
      });
      revalidateEngagementViews();
      return { ok: true, message: "Reseña validada; recompensa ya otorgada antes.", customerId: intent.customerId, loyaltyPointsEarned: 0 };
    }
    await grantLoyaltyPoints({
      customerId: intent.customerId,
      points: firstReviewRewardPoints,
      reason: "Primera reseña validada",
      reference: `REVIEW:${intent.id}`,
    });
    await prisma.customerReviewIntent.update({
      where: { id: intent.id },
      data: { status: "REWARDED", approvedAt: new Date(), rewardedAt: new Date() },
    });
    await maybePromoteAmbassador(intent.customerId);
    revalidateEngagementViews();
    return { ok: true, message: "Reseña validada y recompensa otorgada.", customerId: intent.customerId, loyaltyPointsEarned: firstReviewRewardPoints };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No se pudo validar la reseña." };
  }
}

export async function rejectReviewIntent(intentId: string): Promise<EngagementResult> {
  try {
    const prisma = getPrisma();
    await prisma.customerReviewIntent.update({ where: { id: intentId }, data: { status: "REJECTED" } });
    revalidateEngagementViews();
    return { ok: true, message: "Reseña rechazada." };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No se pudo rechazar la reseña." };
  }
}

export async function redeemReward(input: { customerId: string; rewardId: string }): Promise<EngagementResult> {
  try {
    const prisma = getPrisma();
    const [account, reward] = await Promise.all([
      prisma.loyaltyAccount.findUnique({ where: { customerId: input.customerId } }),
      prisma.reward.findUnique({ where: { id: input.rewardId } }),
    ]);
    if (!account || !reward) return { ok: false, message: "Cuenta o recompensa no encontrada." };
    if (account.points < reward.pointsCost) return { ok: false, message: "Puntos insuficientes para canjear." };
    await prisma.$transaction([
      prisma.loyaltyAccount.update({ where: { id: account.id }, data: { points: { decrement: reward.pointsCost } } }),
      prisma.loyaltyTransaction.create({
        data: {
          loyaltyAccountId: account.id,
          type: "REDEEMED",
          points: -reward.pointsCost,
          reason: `Canje mock: ${reward.name}`,
          reference: `REWARD:${reward.id}:${Date.now()}`,
        },
      }),
      prisma.rewardRedemption.create({ data: { loyaltyAccountId: account.id, rewardId: reward.id, status: "APPROVED" } }),
    ]);
    revalidateEngagementViews();
    return { ok: true, message: "Canje mock registrado.", customerId: input.customerId };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No se pudo canjear." };
  }
}

export async function simulateReviewFromClub(input: { customerId: string }): Promise<EngagementResult> {
  try {
    const prisma = getPrisma();
    const campaign = await ensureReviewFoundation();
    const intent = await prisma.customerReviewIntent.create({
      data: {
        reviewCampaignId: campaign.id,
        customerId: input.customerId,
        status: "MANUAL_REVIEW",
        reviewUrl: `/reviews?customer=${input.customerId}`,
        manualEvidence: "Simulación PWA Club Bali.",
      },
    });
    revalidateEngagementViews();
    return { ok: true, message: "Reseña enviada a validación manual.", customerId: input.customerId, reviewIntentId: intent.id };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "No se pudo simular reseña." };
  }
}

async function crmRows(): Promise<CustomerCrmRow[]> {
  const prisma = getPrisma();
  await ensureReviewFoundation();
  const customers = await prisma.customer.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      orders: { orderBy: { createdAt: "desc" }, take: 10 },
      loyaltyAccount: true,
      referralsMade: true,
      ambassador: true,
    },
  });
  return customers.map((customer) => {
    const totalSpend = customer.orders.reduce((total, order) => total + Number(order.total), 0);
    const lastVisitDate = customer.orders[0]?.createdAt ?? null;
    return {
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      birthday: customer.birthday?.toISOString() ?? null,
      totalOrders: customer.orders.length,
      totalSpend,
      lastVisit: lastVisitDate?.toISOString() ?? null,
      segment: segmentFor({
        totalOrders: customer.orders.length,
        totalSpend,
        lastVisit: lastVisitDate,
        ambassadorCode: customer.ambassador?.code,
      }),
      points: customer.loyaltyAccount?.points ?? 0,
      referralCount: customer.referralsMade.length,
      ambassadorCode: customer.ambassador?.code ?? null,
      orders: customer.orders.map((order) => ({
        id: order.id,
        total: Number(order.total),
        createdAt: order.createdAt.toISOString(),
        status: order.status,
      })),
    };
  });
}

export async function loadCrmSnapshot(): Promise<{ connected: boolean; customers: CustomerCrmRow[] }> {
  try {
    return { connected: true, customers: await crmRows() };
  } catch {
    return { connected: false, customers: [] };
  }
}

export async function loadLoyaltySnapshot(): Promise<LoyaltySnapshot> {
  try {
    const prisma = getPrisma();
    const [customers, rewards, transactions, redemptions] = await Promise.all([
      crmRows(),
      prisma.reward.findMany({ where: { isActive: true }, orderBy: { pointsCost: "asc" } }),
      prisma.loyaltyTransaction.findMany({
        orderBy: { createdAt: "desc" },
        take: 30,
        include: { account: { include: { customer: true } } },
      }),
      prisma.rewardRedemption.findMany({
        orderBy: { redeemedAt: "desc" },
        take: 12,
        include: { account: { include: { customer: true } }, reward: true },
      }),
    ]);
    return {
      connected: true,
      customers: customers.map((customer) => ({
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        points: customer.points,
        tier: customer.points >= 150 ? "VIP" : "CLUB",
        segment: customer.segment,
        totalSpend: customer.totalSpend,
      })),
      rewards: rewards.map((reward) => ({
        id: reward.id,
        name: reward.name,
        description: reward.description,
        pointsCost: reward.pointsCost,
        isActive: reward.isActive,
      })),
      transactions: transactions.map((transaction) => ({
        id: transaction.id,
        customerName: transaction.account.customer.name,
        type: transaction.type,
        points: transaction.points,
        reason: transaction.reason,
        reference: transaction.reference,
        createdAt: transaction.createdAt.toISOString(),
      })),
      redemptions: redemptions.map((redemption) => ({
        id: redemption.id,
        customerName: redemption.account.customer.name,
        rewardName: redemption.reward.name,
        status: redemption.status,
        redeemedAt: redemption.redeemedAt.toISOString(),
      })),
    };
  } catch {
    return { connected: false, customers: [], rewards: [], transactions: [], redemptions: [] };
  }
}

export async function loadReviewSnapshot(): Promise<ReviewSnapshot> {
  try {
    const prisma = getPrisma();
    const campaign = await ensureReviewFoundation();
    const intents = await prisma.customerReviewIntent.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      include: { customer: true },
    });
    const rewardedCustomers = new Set(
      intents.filter((intent) => intent.customerId && intent.rewardedAt).map((intent) => intent.customerId as string),
    );
    return {
      connected: true,
      campaign: { id: campaign.id, name: campaign.name, rewardPoints: firstReviewRewardPoints },
      intents: intents.map((intent) => ({
        id: intent.id,
        customerName: intent.customer?.name ?? "Cliente sin identificar",
        customerPhone: intent.customer?.phone ?? null,
        orderId: intent.orderId,
        status: intent.status,
        rewardGranted: Boolean(intent.rewardedAt),
        alreadyRewarded: Boolean(intent.customerId && rewardedCustomers.has(intent.customerId) && !intent.rewardedAt),
        createdAt: intent.createdAt.toISOString(),
        approvedAt: intent.approvedAt?.toISOString() ?? null,
        reviewUrl: intent.reviewUrl,
      })),
    };
  } catch {
    return { connected: false, campaign: null, intents: [] };
  }
}

export async function loadClubSnapshot(customerId?: string): Promise<ClubSnapshot> {
  try {
    const [crm, loyalty] = await Promise.all([loadCrmSnapshot(), loadLoyaltySnapshot()]);
    const customer = customerId ? crm.customers.find((item) => item.id === customerId) ?? null : crm.customers[0] ?? null;
    return {
      connected: crm.connected && loyalty.connected,
      customer,
      rewards: loyalty.rewards,
      recentTransactions: loyalty.transactions.filter((transaction) => !customer || transaction.customerName === customer.name).slice(0, 8),
    };
  } catch {
    return { connected: false, customer: null, rewards: [], recentTransactions: [] };
  }
}
