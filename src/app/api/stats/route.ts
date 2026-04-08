import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const [totalApis, completed, pending, failed, avgMaturity, categoryData, recentApis, topApis] =
      await Promise.all([
        db.apiEntry.count(),
        db.apiEntry.count({ where: { status: "completed" } }),
        db.apiEntry.count({ where: { status: "pending" } }),
        db.apiEntry.count({ where: { status: "failed" } }),
        db.apiEntry.aggregate({
          where: { status: "completed" },
          _avg: { maturityScore: true },
        }),
        db.apiEntry.groupBy({
          by: ["category"],
          _count: { id: true },
          orderBy: { _count: { id: "desc" } },
        }),
        db.apiEntry.findMany({
          take: 5,
          orderBy: { createdAt: "desc" },
          include: {
            analysisResults: true,
            tags: true,
            notes: true,
            favorites: { select: { id: true } },
          },
        }),
        db.apiEntry.findMany({
          where: { status: "completed" },
          take: 5,
          orderBy: { maturityScore: "desc" },
          include: {
            analysisResults: true,
            tags: true,
            notes: true,
            favorites: { select: { id: true } },
          },
        }),
      ]);

    const recentEnriched = recentApis.map((e) => ({
      ...e,
      isFavorite: e.favorites.length > 0,
      _count: { favorites: e.favorites.length },
    }));

    const topEnriched = topApis.map((e) => ({
      ...e,
      isFavorite: e.favorites.length > 0,
      _count: { favorites: e.favorites.length },
    }));

    return NextResponse.json({
      success: true,
      data: {
        totalApis,
        completedAnalyses: completed,
        pendingAnalyses: pending,
        failedAnalyses: failed,
        averageMaturity: Math.round(avgMaturity._avg.maturityScore || 0),
        categoryDistribution: categoryData.map((c) => ({
          category: c.category,
          count: c._count.id,
        })),
        recentApis: recentEnriched,
        topApis: topEnriched,
      },
    });
  } catch (error) {
    console.error("Erreur stats dashboard:", error);
    return NextResponse.json(
      { error: "Erreur lors du chargement des statistiques" },
      { status: 500 }
    );
  }
}
