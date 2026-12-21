import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { DEFAULT_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from "@/lib/site";

export const alt = `${SITE_NAME} — ${SITE_TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function dataUri(file: string) {
  const svg = await readFile(path.join(process.cwd(), "public", "brand", file));
  return `data:image/svg+xml;base64,${svg.toString("base64")}`;
}

export default async function OpenGraphImage() {
  const logo = await dataUri("lendloop-logo-dark.svg");
  const glyph = await dataUri("lendloop-glyph.svg");
  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #21134d 0%, #17152f 100%)",
          color: "#ffffff",
          padding: "72px",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            right: "-40px",
            top: "40px",
            width: "520px",
            height: "560px",
            display: "flex",
            opacity: 0.35,
          }}
        >
          <img src={glyph} width={520} height={540} alt="" />
        </div>
        <img src={logo} height={56} width={Math.round((56 * 192.3) / 40)} alt="" />
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", fontSize: 78, fontWeight: 800, lineHeight: 1.04, letterSpacing: "-0.04em", maxWidth: 820 }}>
            <span>Borrow what you need.</span>
            <span style={{ color: "#14c8ea", marginLeft: 16 }}>Lend what you don&apos;t.</span>
          </div>
          <div style={{ fontSize: 28, color: "#cfcbec", maxWidth: 780 }}>
            {DEFAULT_DESCRIPTION}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
