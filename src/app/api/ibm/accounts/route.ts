// ─── IBM Accounts API Route ───────────────────────────────────────────────────
//
// GET → Fetch IBM accounts, sync them into the local DB as ApiEntry records
//

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { getAccounts, IbmError } from "@/lib/ibm/ibm-client";
import { isIbmReady } from "@/lib/ibm/config";
import type { IbmSyncResult } from "@/lib/ibm/types";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    const userId = (session?.user as { id?: string } | null)?.id;

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 },
      );
    }

    // Check that IBM is configured
    if (!isIbmReady()) {
      return NextResponse.json(
        { success: false, error: "IBM is not configured. Set the required environment variables." },
        { status: 400 },
      );
    }

    // Get the user's stored IBM access token
    const user = await db.user.findUnique({
      where: { id: userId },
      select: {
        ibmConnected: true,
        ibmAccessToken: true,
        ibmRefreshToken: true,
        ibmSyncAt: true,
        role: true,
      },
    });

    if (!user || !user.ibmConnected || !user.ibmAccessToken) {
      return NextResponse.json(
        { success: false, error: "Not connected to IBM. Please connect first via POST /api/ibm." },
        { status: 400 },
      );
    }

    // Parse optional query params
    const { searchParams } = new URL(request.url);
    const skipCache = searchParams.get("nocache") === "true";

    // Check if we have a recent sync (within 5 minutes)
    if (!skipCache && user.ibmSyncAt) {
      const syncAge = Date.now() - user.ibmSyncAt.getTime();
      const cacheTtl = 5 * 60 * 1000; // 5 minutes

      if (syncAge < cacheTtl) {
        // Return cached accounts from DB
        const cachedAccounts = await db.apiEntry.findMany({
          where: {
            userId,
            ibmSynced: true,
          },
          orderBy: { createdAt: "desc" },
          include: {
            tags: true,
            _count: { select: { favorites: true } },
          },
        });

        return NextResponse.json({
          success: true,
          data: {
            accounts: cachedAccounts,
            total: cachedAccounts.length,
            source: "cache",
            syncedAt: user.ibmSyncAt.toISOString(),
          },
        });
      }
    }

    // Fetch accounts from IBM
    const ibmResponse = await getAccounts(user.ibmAccessToken);

    const syncResult: IbmSyncResult = {
      synced: 0,
      created: 0,
      updated: 0,
      failed: 0,
      errors: [],
    };

    // Sync each IBM account into ApiEntry records
    for (const account of ibmResponse.accounts) {
      try {
        // Check if we already have this IBM account synced
        const existing = await db.apiEntry.findFirst({
          where: {
            ibmAccountId: account.id,
          },
        });

        if (existing) {
          // Update existing entry
          await db.apiEntry.update({
            where: { id: existing.id },
            data: {
              name: account.name,
              description: account.description || existing.description,
              baseUrl: account.orgId ? `ibm://${account.orgId}` : existing.baseUrl,
              category: "infrastructure",
              status: "completed",
              ibmSynced: true,
              updatedAt: new Date(),
            },
          });
          syncResult.updated++;
        } else {
          // Create new ApiEntry from IBM account
          await db.apiEntry.create({
            data: {
              name: `[IBM] ${account.name}`,
              description: account.description || `IBM Cloud Private account: ${account.name}`,
              baseUrl: account.orgId ? `ibm://${account.orgId}` : `ibm://${account.id}`,
              sourceType: "url",
              category: "infrastructure",
              status: "completed",
              ibmAccountId: account.id,
              ibmSynced: true,
              isFree: false,
              maturityScore: 70,
              qualityScore: 70,
              performanceScore: 70,
              hasAuth: true,
              authTypes: "oauth2",
              userId,
            },
          });
          syncResult.created++;
        }

        syncResult.synced++;
      } catch (err: unknown) {
        syncResult.failed++;
        syncResult.errors.push(
          `Account ${account.id}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    // Update user sync timestamp
    await db.user.update({
      where: { id: userId },
      data: { ibmSyncAt: new Date() },
    });

    // Log the sync operation
    await db.ibmSyncLog.create({
      data: {
        userId,
        action: "sync_accounts",
        status: syncResult.failed > 0 ? "error" : "success",
        details: JSON.stringify(syncResult),
      },
    });

    // Fetch the synced accounts for the response
    const syncedAccounts = await db.apiEntry.findMany({
      where: {
        userId,
        ibmSynced: true,
      },
      orderBy: { createdAt: "desc" },
      include: {
        tags: true,
        _count: { select: { favorites: true } },
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        accounts: syncedAccounts,
        total: syncedAccounts.length,
        source: "ibm",
        syncResult,
      },
    });
  } catch (error: unknown) {
    console.error("[IBM GET /api/ibm/accounts] Error:", error);

    const status = error instanceof IbmError ? error.status : 500;
    const message =
      error instanceof IbmError
        ? error.message
        : "Failed to sync IBM accounts";

    // Log the error
    try {
      const session = await getServerSession(authOptions);
      const errUserId = (session?.user as { id?: string } | null)?.id;
      if (errUserId) {
        await db.ibmSyncLog.create({
          data: {
            userId: errUserId,
            action: "sync_accounts",
            status: "error",
            details: JSON.stringify({ error: message }),
          },
        });
      }
    } catch {
      // best-effort logging
    }

    return NextResponse.json({ success: false, error: message }, { status });
  }
}
