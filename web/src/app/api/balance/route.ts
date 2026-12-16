import { NextResponse, type NextRequest } from "next/server";
import { getBalance, isAddress } from "@/lib/gno";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const addr = req.nextUrl.searchParams.get("addr") ?? "";
  if (!isAddress(addr)) return NextResponse.json({ error: "Invalid address." }, { status: 400 });
  try {
    return NextResponse.json({ ugnot: (await getBalance(addr)).toString() });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Query failed." }, { status: 502 });
  }
}
