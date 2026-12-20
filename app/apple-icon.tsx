import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "180px",
          height: "180px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0c2340",
        }}
      >
        <div
          style={{
            width: "96px",
            height: "96px",
            borderRadius: "999px",
            background: "#1b4f9c",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "999px",
              background: "#f3f6fb",
            }}
          />
        </div>
      </div>
    ),
    size,
  );
}
