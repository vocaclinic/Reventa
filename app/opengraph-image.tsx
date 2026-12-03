import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { markImage } from "@/components/brand/markImage";
import { siteConfig } from "@/lib/site";

export const alt = `${siteConfig.name} — ${siteConfig.tagline} Revenue cycle management for Home Health and Hospice.`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The site's own typefaces, so the shared image matches the website (Satori can't use next/font). */
async function loadFonts() {
  const dir = join(process.cwd(), "assets/fonts");
  const [serif, serifItalic, logo, sans] = await Promise.all(
    ["newsreader-regular.woff", "newsreader-italic.woff", "plus-jakarta-sans-bold.woff", "geist-regular.woff"].map(
      (file) => readFile(join(dir, file)),
    ),
  );
  return [
    { name: "Newsreader", data: serif, weight: 400 as const, style: "normal" as const },
    { name: "Newsreader", data: serifItalic, weight: 400 as const, style: "italic" as const },
    { name: "Plus Jakarta Sans", data: logo, weight: 700 as const, style: "normal" as const },
    { name: "Geist", data: sans, weight: 400 as const, style: "normal" as const },
  ];
}

export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "76px 88px",
          backgroundColor: "#1C335F",
          backgroundImage: "linear-gradient(160deg, #2B4A82 0%, #243F70 45%, #172B52 100%)",
          color: "#FFFFFF",
          fontFamily: "Newsreader",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {markImage(80)}
          <div style={{ fontFamily: "Plus Jakarta Sans", fontSize: 50, fontWeight: 700, letterSpacing: -1.2 }}>
            Revdian
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 120, lineHeight: 1, letterSpacing: -3.6 }}>Revenue,</div>
          <div style={{ fontSize: 120, lineHeight: 1.08, letterSpacing: -3.6, color: "#D4AF67", fontStyle: "italic" }}>
            guarded.
          </div>
          <div
            style={{
              marginTop: 34,
              display: "flex",
              alignItems: "center",
              gap: 20,
              fontFamily: "Geist",
              fontSize: 28,
              color: "#E3E8F1",
            }}
          >
            <div style={{ width: 56, height: 2, backgroundColor: "#D4AF67" }} />
            Revenue cycle management for Home Health and Hospice
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: await loadFonts() },
  );
}
