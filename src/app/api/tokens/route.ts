import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    // Get user's token usage summary
    const userId = "default-user";

    const user = await db.user.findUnique({
      where: { id: userId },
    });

    // Get recent token usage
    const recentUsage = await db.tokenUsage.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    // Aggregate by action
    const usageByAction = await db.tokenUsage.groupBy({
      by: ["action"],
      where: { userId },
      _sum: { tokens: true },
      _count: true,
    });

    // Daily usage for last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const dailyUsage = await db.tokenUsage.groupBy({
      by: ["createdAt"],
      where: {
        userId,
        createdAt: { gte: sevenDaysAgo },
      },
      _sum: { tokens: true },
    });

    return NextResponse.json({
      success: true,
      tokensUsed: user?.tokensUsed || 0,
      tokensQuota: user?.tokensQuota || 10000,
      recentUsage: recentUsage.map((u) => ({
        id: u.id,
        tokens: u.tokens,
        action: u.action,
        createdAt: u.createdAt,
      })),
      usageByAction: usageByAction.map((u) => ({
        action: u.action,
        totalTokens: u._sum.tokens || 0,
        count: u._count,
      })),
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Erreur de récupération" },
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
