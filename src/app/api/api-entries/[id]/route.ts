import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const entry = await db.apiEntry.findUnique({
      where: { id },
      include: {
        analysisResults: {
          orderBy: { version: "desc" },
        },
        tags: true,
        notes: {
          orderBy: { createdAt: "desc" },
        },
        favorites: { select: { id: true } },
      },
    });

    if (!entry) {
      return NextResponse.json({ error: "API non trouvée" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
        ...entry,
        isFavorite: entry.favorites.length > 0,
        _count: { favorites: entry.favorites.length },
      },
    });
  } catch (error) {
    console.error("Erreur récupération détail API:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const updated = await db.apiEntry.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: body.name }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.officialUrl !== undefined && { officialUrl: body.officialUrl }),
        ...(body.repoUrl !== undefined && { repoUrl: body.repoUrl }),
        ...(body.codeSnippet !== undefined && { codeSnippet: body.codeSnippet }),
        ...(body.openApiSpec !== undefined && { openApiSpec: body.openApiSpec }),
      },
      include: {
        analysisResults: true,
        tags: true,
        notes: true,
        favorites: { select: { id: true } },
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        ...updated,
        isFavorite: updated.favorites.length > 0,
        _count: { favorites: updated.favorites.length },
      },
    });
  } catch (error) {
    console.error("Erreur mise à jour API:", error);
    return NextResponse.json(
      { error: "Erreur lors de la mise à jour" },
      { status: 500 }
    );
  }
}
