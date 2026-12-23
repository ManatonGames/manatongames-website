
// ==========================================
// MANATON GAMES | MG DONATE
// DISCORD WEBHOOK API
// ==========================================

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

        const WEBHOOK_URL =
            process.env.MG_DONATE_DISCORD_WEBHOOK;

        const SECRET_TOKEN =
            process.env.MG_DONATE_WEBHOOK_TOKEN_2;

        if (!WEBHOOK_URL || !SECRET_TOKEN) {
            return res.status(503).json({
                success: false,
                error: "Discord integration is not configured."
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
        // REQUEST DATA
        // ==========================================

        const { event, donor, recipient, amount } =
            req.body || {};

        if (
            event !== "NewDonation" ||
            !donor ||
            !recipient ||
            !Number.isSafeInteger(donor.userId) ||
            !Number.isSafeInteger(recipient.userId) ||
            donor.userId <= 0 ||
            recipient.userId <= 0 ||
            typeof donor.username !== "string" ||
            typeof recipient.username !== "string" ||
            !Number.isSafeInteger(amount) ||
            amount < 1 ||
            amount > 999999999
        ) {
            return res.status(400).json({
                success: false,
                error: "Invalid donation data."
            });
        }

        // ==========================================
        // GET ROBLOX AVATARS
        // ==========================================

        const avatarResponse = await fetch(
            `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${donor.userId},${recipient.userId}&size=420x420&format=Png&isCircular=false`
        );

        if (!avatarResponse.ok) {
            throw new Error("Could not retrieve Roblox avatars.");
        }

        const avatarData = await avatarResponse.json();

        const avatars = avatarData.data || [];

        const donorAvatar = avatars.find(
            avatar => avatar.targetId === donor.userId
        );

        const recipientAvatar = avatars.find(
            avatar => avatar.targetId === recipient.userId
        );

        if (!donorAvatar?.imageUrl || !recipientAvatar?.imageUrl) {
            throw new Error("Roblox avatar unavailable.");
        }

        // ==========================================
        // DISCORD EMBED
        // ==========================================

        const discordPayload = {

            username: "MG DONATE",

            allowed_mentions: {
                parse: []
            },

            embeds: [{

                color: 0x2563EB,

                author: {
                    name: "MG DONATE | New Donation",
                    icon_url: donorAvatar.imageUrl
                },

                fields: [

                    {
                        name: donor.username,
                        value: "Donated",
                        inline: true
                    },

                    {
                        name: `💰 R$ ${amount.toLocaleString("en-US")}`,
                        value: "to",
                        inline: true
                    },

                    {
                        name: recipient.username,
                        value: "Recipient",
                        inline: true
                    }

                ],

                thumbnail: {
                    url: recipientAvatar.imageUrl
                },

                footer: {
                    text: "MANATON GAMES • MG DONATE"
                }

            }]

        };

        // ==========================================
        // SEND TO DISCORD
        // ==========================================

        const discordResponse = await fetch(
            WEBHOOK_URL,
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
            message: "Donation notification sent."
        });

    } catch (error) {

        console.error(
            "[MG DONATE] Discord API Error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            error: "Could not send Discord notification."
        });

    }

}
