import { brandResponse, OG_SIZE } from "@/lib/og";

export const alt = "Clarity: prediction markets on Gno.land. Call it. Own the outcome.";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return brandResponse();
}
