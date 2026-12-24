
import { Resvg } from "@cf-wasm/resvg/workerd";
import fontData from "./fonts/NotoSans-Regular.ttf";
import fontBoldData from "./fonts/NotoSans-Bold.ttf";

function escapeXml(value) {
  return String(value).replace(/[<>&"'`]/g, (char) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    '"': "&quot;",
    "'": "&apos;",
    "`": "&#96;"
  })[char]);
}

function isValidAvatarUrl(value) {
  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" &&
      (
        url.hostname === "rbxcdn.com" ||
        url.hostname.endsWith(".rbxcdn.com")
      )
    );
  } catch {
    return false;
  }
}

async function getAvatarData(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Could not load Roblox avatar.");
  }

  const contentType = response.headers.get("content-type") || "";

  if (!contentType.startsWith("image/")) {
    throw new Error("Invalid avatar image.");
  }

  const image = await response.arrayBuffer();

  if (image.byteLength > 2_000_000) {
    throw new Error("Avatar image is too large.");
  }

  const mime = contentType.split(";")[0];

  const base64 = btoa(
    Array.from(new Uint8Array(image))
      .map((byte) => String.fromCharCode(byte))
      .join("")
  );

  return `data:${mime};base64,${base64}`;
}

export default {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, OPTIONS"
        }
      });
    }

    if (request.method !== "GET") {
      return new Response("Method not allowed.", { status: 405 });
    }

    try {
      const { searchParams } = new URL(request.url);

      const donor = searchParams.get("donor");
      const recipient = searchParams.get("recipient");
      const amount = Number(searchParams.get("amount"));

      const donorAvatar = searchParams.get("donorAvatar");
      const recipientAvatar = searchParams.get("recipientAvatar");

      if (
        !donor ||
        !recipient ||
        !Number.isSafeInteger(amount) ||
        amount < 1 ||
        amount > 999999999 ||
        !isValidAvatarUrl(donorAvatar) ||
        !isValidAvatarUrl(recipientAvatar)
      ) {
        return new Response("Invalid image parameters.", {
          status: 400
        });
      }

      const [donorImage, recipientImage] = await Promise.all([
        getAvatarData(donorAvatar),
        getAvatarData(recipientAvatar)
      ]);

      const formattedAmount = amount.toLocaleString("en-US");

      // Robux symbol positioning
      const amountWidth = formattedAmount.length * 36;
      const contentWidth = amountWidth + 66;
      const startX = 600 - contentWidth / 2;

      const svg = `
        <svg xmlns="http://www.w3.org/2000/svg"
             xmlns:xlink="http://www.w3.org/1999/xlink"
             width="1200" height="450"
             viewBox="0 0 1200 450">

          <rect width="1200" height="450" fill="#0f172a"/>

          <circle cx="190" cy="190" r="112"
                  fill="#2563eb" opacity="0.16"/>
          <circle cx="190" cy="190" r="94"
                  fill="none" stroke="#2563eb" stroke-width="8"/>
          <image x="110" y="110" width="160" height="160"
                 xlink:href="${donorImage}"
                 preserveAspectRatio="xMidYMid slice"
                 clip-path="url(#donorClip)"/>

          <circle cx="1010" cy="190" r="112"
                  fill="#3b82f6" opacity="0.16"/>
          <circle cx="1010" cy="190" r="94"
                  fill="none" stroke="#3b82f6" stroke-width="8"/>
          <image x="930" y="110" width="160" height="160"
                 xlink:href="${recipientImage}"
                 preserveAspectRatio="xMidYMid slice"
                 clip-path="url(#recipientClip)"/>

          <defs>
            <clipPath id="donorClip">
              <circle cx="190" cy="190" r="80"/>
            </clipPath>
            <clipPath id="recipientClip">
              <circle cx="1010" cy="190" r="80"/>
            </clipPath>
          </defs>

          <text x="190" y="330" text-anchor="middle"
                font-family="Noto Sans" font-size="27"
                font-weight="bold" fill="#ffffff">
            ${escapeXml(donor)}
          </text>

          <text x="1010" y="330" text-anchor="middle"
                font-family="Noto Sans" font-size="27"
                font-weight="bold" fill="#ffffff">
            ${escapeXml(recipient)}
          </text>

          <text x="600" y="130" text-anchor="middle"
                font-family="Noto Sans" font-size="25"
                font-weight="bold" fill="#94a3b8">
            DONATED
          </text>

          <!-- Robux symbol and donation amount -->
          <g transform="translate(${startX}, 0)">

            <path
              d="M10 0 H38 L48 10 V38 L38 48 H10 L0 38 V10 Z
                 M16 16 H32 V32 H16 Z"
              transform="translate(0 178)"
              fill="#60a5fa"
              fill-rule="evenodd"/>

            <text x="66" y="225"
                  font-family="Noto Sans"
                  font-size="64"
                  font-weight="bold"
                  fill="#60a5fa">
              ${formattedAmount}
            </text>

          </g>

          <text x="600" y="275" text-anchor="middle"
                font-family="Noto Sans" font-size="22"
                fill="#94a3b8">
            TO
          </text>

          <text x="600" y="410" text-anchor="middle"
                font-family="Noto Sans" font-size="19"
                font-weight="bold" letter-spacing="3"
                fill="#64748b">
            MANATON GAMES • MG DONATE
          </text>

        </svg>
      `;

      const renderer = await Resvg.async(svg, {
        fitTo: {
          mode: "width",
          value: 1200
        },
        font: {
          fontBuffers: [
            new Uint8Array(fontData),
            new Uint8Array(fontBoldData)
          ],
          defaultFontFamily: "Noto Sans"
        }
      });

      const rendered = renderer.render();

      try {
        const png = rendered.asPng();

        return new Response(png, {
          headers: {
            "Content-Type": "image/png",
            "Cache-Control": "no-store",
            "Access-Control-Allow-Origin": "*"
          }
        });
      } finally {
        rendered.free();
        renderer.free();
      }

    } catch (error) {
      console.error("MG DONATE PNG ERROR:", error);

      return new Response(
        "Image generation failed.",
        { status: 500 }
      );
    }
  }
};
