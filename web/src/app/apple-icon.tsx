import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0a0c10", backgroundImage: "radial-gradient(circle at 30% 18%, #1c2236, #0a0c10 80%)" }}>
        <svg width="116" height="116" viewBox="0 0 64 64" fill="none">
          <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7c9cff" /><stop offset="1" stopColor="#34d399" /></linearGradient></defs>
          <circle cx="32" cy="32" r="22" stroke="url(#g)" strokeWidth="8" />
          <circle cx="32" cy="32" r="8" fill="url(#g)" />
        </svg>
      </div>
    ),
    size,
  );
}
