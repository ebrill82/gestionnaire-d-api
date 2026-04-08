import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const categories = searchParams.get("categories")?.split(",").filter(Boolean) || [];
    const status = searchParams.get("status")?.split(",").filter(Boolean) || [];
    const sortBy = searchParams.get("sortBy") || "recent";
    const sortOrder = searchParams.get("sortOrder") || "desc";
    const minScore = parseInt(searchParams.get("minScore") || "0", 10);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "20", 10);

    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } },
        { category: { contains: search } },
        { baseUrl: { contains: search } },
      ];
    }

    if (categories.length > 0) {
      where.category = { in: categories };
    }

    if (status.length > 0) {
      where.status = { in: status };
    }

    if (minScore > 0) {
      where.maturityScore = { gte: minScore };
    }

    // Tri
    const orderBy: Record<string, string> = {};
    switch (sortBy) {
      case "name":
        orderBy.name = sortOrder;
        break;
      case "score":
        orderBy.maturityScore = sortOrder;
        break;
      case "endpoints":
        orderBy.endpointCount = sortOrder;
        break;
      case "recent":
      default:
        orderBy.createdAt = sortOrder;
        break;
    }

    const [entries, total] = await Promise.all([
      db.apiEntry.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          analysisResults: true,
          tags: true,
          notes: true,
          favorites: { select: { id: true } },
        },
      }),
      db.apiEntry.count({ where }),
    ]);

    // Ajouter isFavorite et _count
    const enriched = entries.map((entry) => ({
      ...entry,
      isFavorite: entry.favorites.length > 0,
      _count: { favorites: entry.favorites.length },
    }));

    return NextResponse.json({
      success: true,
      data: enriched,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Erreur récupération APIs:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des APIs" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID requis" }, { status: 400 });
    }

    await db.analysisResult.deleteMany({ where: { apiEntryId: id } });
    await db.favorite.deleteMany({ where: { apiEntryId: id } });
    await db.apiNote.deleteMany({ where: { apiEntryId: id } });
    await db.apiEntry.delete({ where: { id } });

    return NextResponse.json({ success: true, message: "API supprimée" });
  } catch (error) {
    console.error("Erreur suppression API:", error);
    return NextResponse.json(
      { error: "Erreur lors de la suppression" },
      { status: 500 }
    );
  }
}
