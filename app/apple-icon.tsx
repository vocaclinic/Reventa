import { ImageResponse } from "next/og";
import { markImage } from "@/components/brand/markImage";

/** iOS home-screen icon. iOS ignores SVG icons and doesn't support transparency, so this is a solid PNG. */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#1C335F",
        }}
      >
        {markImage(132)}
      </div>
    ),
    size,
  );
}
