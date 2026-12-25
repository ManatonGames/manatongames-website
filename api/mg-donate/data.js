
import { timingSafeEqual } from "node:crypto";

// ==========================================
// MANATON GAMES | MG DONATE
// OPEN CLOUD DATA API
// DIAGNOSTIC VERSION
// ==========================================

const UNIVERSE_ID = "10780264598";

const ROBLOX_API_KEY =
    process.env.ROBLOX_OPEN_CLOUD_API_KEY;

const BOT_API_KEY =
    process.env.MG_DONATE_BOT_API_KEY;

const DATA_STORES = {
    stats: "MG_DONATE_Stats_v1",
    topRaised: "MG_DONATE_TopRaised_v1",
    topDonated: "MG_DONATE_TopDonated_v1"
};

// ==========================================
// AUTHENTICATION
// ==========================================

function isAuthorized(providedKey, expectedKey) {
    if (
        typeof providedKey !== "string" ||
        typeof expectedKey !== "string" ||
        !providedKey ||
        !expectedKey
    ) {
        return false;
    }

    const provided = Buffer.from(providedKey);
    const expected = Buffer.from(expectedKey);

    if (provided.length !== expected.length) {
        return false;
    }

    return timingSafeEqual(provided, expected);
}

// ==========================================
// ROBLOX REQUEST
// ==========================================

async function robloxRequest(url) {
    const response = await fetch(url, {
        method: "GET",
        headers: {
            "x-api-key": ROBLOX_API_KEY
        },
        cache: "no-store"
    });

    if (!response.ok) {
        const error = new Error(
            `Roblox API returned ${response.status}`
        );

        error.status = response.status;
        throw error;
    }

    return response.json();
}

// ==========================================
// PLAYER STATISTICS
// ==========================================

async function getPlayerStats(userId) {
    const store = encodeURIComponent(DATA_STORES.stats);
    const key = encodeURIComponent(`Player_${userId}`);

    const url =
        `https://apis.roblox.com/cloud/v2/universes/${UNIVERSE_ID}` +
        `/data-stores/${store}/scopes/global/entries/${key}`;

    console.log("[MG DIAGNOSTIC] Player lookup started.");
    console.log("[MG DIAGNOSTIC] Store:", DATA_STORES.stats);
    console.log("[MG DIAGNOSTIC] User ID:", userId);
    console.log("[MG DIAGNOSTIC] Entry key:", `Player_${userId}`);

    const entry = await robloxRequest(url);

    console.log("[MG DIAGNOSTIC] Roblox entry received.");
    console.log("[MG DIAGNOSTIC] Entry ID:", entry.id);
    console.log("[MG DIAGNOSTIC] Value type:", typeof entry.value);

    let value = entry.value;

    if (typeof value === "string") {
        console.log("[MG DIAGNOSTIC] Parsing JSON value.");

        try {
            value = JSON.parse(value);
        } catch {
            console.error("[MG DIAGNOSTIC] Invalid JSON value.");
            throw new Error("INVALID_PLAYER_STATS_JSON");
        }
    }

    if (
        !value ||
        typeof value !== "object" ||
        Array.isArray(value)
    ) {
        console.error("[MG DIAGNOSTIC] Invalid value format.");
        throw new Error("INVALID_PLAYER_STATS_FORMAT");
    }

    console.log(
        "[MG DIAGNOSTIC] Available fields:",
        Object.keys(value)
    );

    const raised = Number(value.Raised);
    const donated = Number(value.Donated);

    console.log("[MG DIAGNOSTIC] Raised:", raised);
    console.log("[MG DIAGNOSTIC] Donated:", donated);

    if (
        !Number.isFinite(raised) ||
        !Number.isFinite(donated)
    ) {
        throw new Error("INVALID_PLAYER_STATS_VALUES");
    }

    console.log("[MG DIAGNOSTIC] Player lookup completed.");

    return {
        userId,
        Raised: raised,
        Donated: donated
    };
}

// ==========================================
// TOP LEADERBOARDS
// ==========================================

async function getLeaderboard(storeName) {
    const store = encodeURIComponent(storeName);

    const url = new URL(
        `https://apis.roblox.com/cloud/v2/universes/${UNIVERSE_ID}` +
        `/ordered-data-stores/${store}/scopes/global/entries`
    );

    url.searchParams.set("maxPageSize", "100");
    url.searchParams.set("orderBy", "value desc");

    const result = await robloxRequest(url.toString());

    return (result.orderedDataStoreEntries || []).map(
        (entry, index) => ({
            rank: index + 1,
            userId: String(entry.id),
            amount: Number(entry.value)
        })
    );
}

// ==========================================
// MAIN HANDLER
// ==========================================

export default async function handler(req, res) {

    if (req.method !== "POST") {
        return res.status(405).json({
            success: false,
            error: "Method not allowed."
        });
    }

    if (!ROBLOX_API_KEY || !BOT_API_KEY) {
        console.error("[MG DIAGNOSTIC] Missing environment configuration.");

        return res.status(500).json({
            success: false,
            error: "Server configuration error."
        });
    }

    const providedKey = req.headers["x-api-key"];

    if (!isAuthorized(providedKey, BOT_API_KEY)) {
        return res.status(401).json({
            success: false,
            error: "Unauthorized."
        });
    }

    const body = req.body || {};
    const action = body.action;

    try {

        if (action === "stats" || action === "player") {
            const userId = String(body.userId || "");

            if (!/^\d{1,20}$/.test(userId)) {
                return res.status(400).json({
                    success: false,
                    error: "Invalid userId."
                });
            }

            const stats = await getPlayerStats(userId);

            return res.status(200).json({
                success: true,
                data: stats
            });
        }

        if (action === "top-raised") {
            const data = await getLeaderboard(
                DATA_STORES.topRaised
            );

            return res.status(200).json({
                success: true,
                data
            });
        }

        if (action === "top-donated") {
            const data = await getLeaderboard(
                DATA_STORES.topDonated
            );

            return res.status(200).json({
                success: true,
                data
            });
        }

        return res.status(400).json({
            success: false,
            error: "Unknown action."
        });

    } catch (error) {

        console.error("[MG DONATE DATA API]", error.message);

        const status =
            error.status === 404 ? 404 :
            error.status === 403 ? 403 :
            error.status === 401 ? 401 :
            error.status === 429 ? 429 :
            502;

        return res.status(status).json({
            success: false,
            error: "Unable to retrieve MG DONATE data."
        });
    }
}
