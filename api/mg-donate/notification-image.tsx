import React from "react";
import { ImageResponse } from "@vercel/og";

// ==========================================
// MANATON GAMES | MG DONATE
// DONATION NOTIFICATION IMAGE
// ==========================================

export default async function handler(request: Request) {

    try {

        const { searchParams } = new URL(request.url);

        const donor = searchParams.get("donor");
        const recipient = searchParams.get("recipient");
        const amount = Number(searchParams.get("amount"));

        const donorAvatar = searchParams.get("donorAvatar");
        const recipientAvatar = searchParams.get("recipientAvatar");

        // ==========================================
        // VALIDATION
        // ==========================================

        if (
            !donor ||
            !recipient ||
            !Number.isSafeInteger(amount) ||
            amount < 1 ||
            amount > 999999999 ||
            !donorAvatar ||
            !recipientAvatar
        ) {
            return new Response("Invalid image parameters.", {
                status: 400
            });
        }

        // Only allow Roblox thumbnail URLs.

        const validAvatarURL = (value) => {
            try {
                const url = new URL(value);

                return (
                    url.protocol === "https:" &&
                    (
                        url.hostname === "tr.rbxcdn.com" ||
                        url.hostname.endsWith(".rbxcdn.com")
                    )
                );

            } catch {
                return false;
            }
        };

        if (
            !validAvatarURL(donorAvatar) ||
            !validAvatarURL(recipientAvatar)
        ) {
            return new Response("Invalid avatar URL.", {
                status: 400
            });
        }

        // ==========================================
        // IMAGE
        // ==========================================

        return new ImageResponse(

            (
                <div
                    style={{
                        width: "100%",
                        height: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "55px 65px",
                        background: "#0f172a",
                        color: "white",
                        fontFamily: "Arial"
                    }}
                >

                    {/* DONOR */}

                    <div
                        style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            width: "260px"
                        }}
                    >
                        <img
                            src={donorAvatar}
                            width="190"
                            height="190"
                            style={{
                                borderRadius: "50%",
                                border: "6px solid #2563eb"
                            }}
                        />

                        <div
                            style={{
                                marginTop: "22px",
                                fontSize: "30px",
                                fontWeight: 700
                            }}
                        >
                            @{donor}
                        </div>

                        <div
                            style={{
                                marginTop: "8px",
                                color: "#94a3b8",
                                fontSize: "20px"
                            }}
                        >
                            DONOR
                        </div>
                    </div>

                    {/* DONATION */}

                    <div
                        style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            flex: 1
                        }}
                    >

                        <div
                            style={{
                                fontSize: "25px",
                                color: "#94a3b8",
                                fontWeight: 600
                            }}
                        >
                            DONATED
                        </div>

                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                marginTop: "12px",
                                fontSize: "58px",
                                fontWeight: 800,
                                color: "#60a5fa"
                            }}
                        >
                            
<svg
    width="52"
    height="52"
    viewBox="0 0 100 100"
    style={{ marginRight: "12px" }}
>
    <path
        d="M50 5 L95 30 L95 70 L50 95 L5 70 L5 30 Z"
        fill="#60a5fa"
    />
    <path
        d="M50 27 L73 40 L73 60 L50 73 L27 60 L27 40 Z"
        fill="#0f172a"
    />
</svg>

                            {amount.toLocaleString("en-US")}
                        </div>

                        <div
                            style={{
                                marginTop: "12px",
                                fontSize: "26px",
                                color: "white"
                            }}
                        >
                            TO
                        </div>

                    </div>

                    {/* RECIPIENT */}

                    <div
                        style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            width: "260px"
                        }}
                    >
                        <img
                            src={recipientAvatar}
                            width="190"
                            height="190"
                            style={{
                                borderRadius: "50%",
                                border: "6px solid #3b82f6"
                            }}
                        />

                        <div
                            style={{
                                marginTop: "22px",
                                fontSize: "30px",
                                fontWeight: 700
                            }}
                        >
                            @{recipient}
                        </div>

                        <div
                            style={{
                                marginTop: "8px",
                                color: "#94a3b8",
                                fontSize: "20px"
                            }}
                        >
                            RECIPIENT
                        </div>
                    </div>

                    {/* BRAND */}

                    <div
                        style={{
                            position: "absolute",
                            bottom: "18px",
                            left: 0,
                            right: 0,
                            display: "flex",
                            justifyContent: "center",
                            color: "#64748b",
                            fontSize: "17px",
                            letterSpacing: "3px"
                        }}
                    >
                        MANATON GAMES • MG DONATE
                    </div>

                </div>
            ),

            {
                width: 1200,
                height: 450
            }
        );

    } catch (error) {

        console.error(
            "[MG DONATE] Image generation error:",
            error
        );

        return new Response("Could not generate notification image.", {
            status: 500
        });

         }
}
