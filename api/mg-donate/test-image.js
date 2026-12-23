
export default async function handler(req, res) {

    // ==========================================
    // METHOD VALIDATION
    // ==========================================

    if (req.method !== "POST") {
        return res.status(405).json({
            success: false,
            error: "Method not allowed."
        });
    }

    try {

        // ==========================================
        // ENVIRONMENT VARIABLES
        // ==========================================

        const TEST_WEBHOOK =
            process.env.MG_DONATE_TEST_DISCORD_WEBHOOK;

        const SECRET_TOKEN =
            process.env.MG_DONATE_DISCORD_WEBHOOK_2;

        if (!TEST_WEBHOOK || !SECRET_TOKEN) {
            return res.status(503).json({
                success: false,
                error: "Test integration is not configured."
            });
        }

        // ==========================================
        // AUTHENTICATION
        // ==========================================

        const requestToken = req.headers["x-api-key"];

        if (
            typeof requestToken !== "string" ||
            requestToken.length !== SECRET_TOKEN.length ||
            requestToken !== SECRET_TOKEN
        ) {
            return res.status(401).json({
                success: false,
                error: "Unauthorized."
            });
        }

        // ==========================================
        // GENERATE NOTIFICATION IMAGE URL
        // ==========================================

        const imageURL = new URL(
            "https://mg-donate-notification-image.manatongames.workers.dev/"
        );

        imageURL.searchParams.set("donor", "TestDonor");
        imageURL.searchParams.set("recipient", "TestRecipient");
        imageURL.searchParams.set("amount", "100000");

        imageURL.searchParams.set(
            "donorAvatar",
            "https://tr.rbxcdn.com/30DAY-AvatarHeadshot-B58885F33295F277162B6F05D0FDD612-Png/150/150/AvatarHeadshot/Webp/noFilter"
        );

        imageURL.searchParams.set(
            "recipientAvatar",
            "https://tr.rbxcdn.com/30DAY-AvatarHeadshot-310966282D3529E36976BF6B07B1DC90-Png/150/150/AvatarHeadshot/Webp/noFilter"
        );

        // ==========================================
        // DISCORD EMBED
        // ==========================================

        const discordPayload = {
            username: "MG DONATE TEST",

            allowed_mentions: {
                parse: []
            },

            embeds: [{
                color: 0x2563EB,

                author: {
                    name: "MG DONATE | Image Test"
                },

                image: {
                    url: imageURL.toString()
                },

                footer: {
                    text: "MANATON GAMES • TEST"
                }
            }]
        };

        // ==========================================
        // SEND TO TEST DISCORD WEBHOOK
        // ==========================================

        const discordResponse = await fetch(
            TEST_WEBHOOK,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(discordPayload)
            }
        );

        if (!discordResponse.ok) {
            throw new Error(
                `Discord returned status ${discordResponse.status}.`
            );
        }

        // ==========================================
        // SUCCESS
        // ==========================================

        return res.status(200).json({
            success: true,
            message: "Test image sent successfully."
        });

    } catch (error) {

        console.error(
            "[MG DONATE TEST] Discord API Error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            error: "Could not send test image."
        });

    }
}
