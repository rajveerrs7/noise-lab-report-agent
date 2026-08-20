import { NextResponse } from "next/server";
import { getReports, updateTest } from "@/lib/store";
export const runtime = "nodejs";
export async function GET() {
  return NextResponse.json({ reports: getReports() });
}
export async function PATCH(req) {
  try {
    const { reportId, testName, value } = await req.json();
    const report = updateTest(reportId, testName, value);
    if (!report)
      return NextResponse.json(
        { error: "Report/test not found" },
        { status: 404 },
      );
    return NextResponse.json({ message: "Correction saved", report });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
