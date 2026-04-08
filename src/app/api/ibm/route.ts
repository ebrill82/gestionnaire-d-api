// ─── IBM Connection API Route ─────────────────────────────────────────────────
//
// GET  → Check IBM connection status (health check + config)
// POST → Connect to IBM (validate credentials, obtain first token)
// DELETE → Disconnect from IBM (clear stored tokens on user record)
//

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { testConnection, authenticateWithConfig, IbmError } from "@/lib/ibm/ibm-client";
import { getIbmStatus, isIbmReady, validateIbmConfig } from "@/lib/ibm/config";

// ─── GET: Check IBM connection status ──────────────────────────────────────────

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as { id?: string } | null)?.id;

    // Config-level status (works even without auth)
    const status = getIbmStatus();

    // If authenticated, also check user-level IBM connection
    let userConnection: {
      connected: boolean;
      ibmAccountId: string | null;
      syncedAt: string | null;
    } | null = null;

    if (userId) {
      const user = await db.user.findUnique({
        where: { id: userId },
        select: {
          ibmConnected: true,
          ibmAccountId: true,
          ibmSyncAt: true,
        },
      });

      if (user) {
        userConnection = {
          connected: user.ibmConnected,
          ibmAccountId: user.ibmAccountId,
          syncedAt: user.ibmSyncAt?.toISOString() ?? null,
        };
      }
    }

    // Perform a live health check if IBM is configured
    let health: { connected: boolean; latencyMs: number; version?: string; error?: string } | null = null;
    if (isIbmReady()) {
      health = await testConnection();
    }

    return NextResponse.json({
      success: true,
      data: {
        config: status,
        userConnection,
        health,
      },
    });
  } catch (error: unknown) {
    console.error("[IBM GET /api/ibm] Error:", error);

    const message =
      error instanceof IbmError
        ? error.message
        : "Failed to check IBM connection status";

    return NextResponse.json(
      { success: false, error: message },
      { status: error instanceof IbmError ? error.status : 500 },
    );
  }
}

// ─── POST: Connect to IBM (validate credentials + first token) ────────────────

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    const userId = (session?.user as { id?: string } | null)?.id;

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 },
      );
    }

    // Validate config
    const missing = validateIbmConfig();
    if (missing) {
      return NextResponse.json(
        {
          success: false,
          error: `IBM configuration incomplete. Missing: ${missing.join(", ")}`,
        },
        { status: 400 },
      );
    }

    // Optionally allow overriding credentials from request body
    let clientId = process.env.IBM_CLIENT_ID!;
    let clientSecret = process.env.IBM_CLIENT_SECRET!;

    try {
      const body = await request.json();
      if (body.clientId) clientId = body.clientId;
      if (body.clientSecret) clientSecret = body.clientSecret;
    } catch {
      // no body — use env vars
    }

    // Authenticate and get first token
    const authResult = await authenticateWithConfig();

    // Test the connection
    const health = await testConnection();

    if (!health.connected) {
      return NextResponse.json(
        {
          success: false,
          error: health.error || "IBM connection test failed",
        },
        { status: 502 },
      );
    }

    // Store tokens on the user record
    await db.user.update({
      where: { id: userId },
      data: {
        ibmAccessToken: authResult.access_token,
        ibmRefreshToken: authResult.refresh_token,
        ibmConnected: true,
        ibmSyncAt: new Date(),
      },
    });

    // Log the connection
    await db.ibmSyncLog.create({
      data: {
        userId,
        action: "connect",
        status: "success",
        details: JSON.stringify({
          latencyMs: health.latencyMs,
          expiresIn: authResult.expires_in,
          scope: authResult.scope,
        }),
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        connected: true,
        expiresIn: authResult.expires_in,
        scope: authResult.scope,
        latencyMs: health.latencyMs,
      },
    });
  } catch (error: unknown) {
    console.error("[IBM POST /api/ibm] Error:", error);

    const status = error instanceof IbmError ? error.status : 500;
    const message =
      error instanceof IbmError
        ? error.message
        : "Failed to connect to IBM Cloud Private";

    // Log the error
    try {
      const session = await getServerSession(authOptions);
      const errUserId = (session?.user as { id?: string } | null)?.id;
      if (errUserId) {
        await db.ibmSyncLog.create({
          data: {
            userId: errUserId,
            action: "connect",
            status: "error",
            details: JSON.stringify({ error: message, code: error instanceof IbmError ? error.code : "UNKNOWN" }),
          },
        });
      }
    } catch {
      // best-effort logging
    }

    return NextResponse.json({ success: false, error: message }, { status });
  }
}

// ─── DELETE: Disconnect from IBM (clear stored tokens) ────────────────────────

export async function DELETE() {
  try {
    const session = await getServerSession(authOptions);

    const userId = (session?.user as { id?: string } | null)?.id;

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 },
      );
    }

    const user = await db.user.findUnique({
      where: { id: userId },
      select: {
        ibmConnected: true,
        ibmAccountId: true,
      },
    });

    if (!user || !user.ibmConnected) {
      return NextResponse.json({
        success: true,
        data: { message: "Not connected to IBM" },
      });
    }

    // Clear IBM tokens from user record
    await db.user.update({
      where: { id: userId },
      data: {
        ibmAccessToken: null,
        ibmRefreshToken: null,
        ibmConnected: false,
        ibmAccountId: null,
        ibmSyncAt: null,
      },
    });

    // Log the disconnection
    await db.ibmSyncLog.create({
      data: {
        userId,
        action: "connect",
        status: "success",
        details: JSON.stringify({ disconnected: true, previousAccountId: user.ibmAccountId }),
      },
    });

    return NextResponse.json({
      success: true,
      data: { message: "Disconnected from IBM Cloud Private" },
    });
  } catch (error: unknown) {
    console.error("[IBM DELETE /api/ibm] Error:", error);

    return NextResponse.json(
      { success: false, error: "Failed to disconnect from IBM" },
      { status: 500 },
    );
  }
}
