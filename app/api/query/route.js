import { NextResponse } from "next/server";
import { answerQuestion } from "@/lib/agent";

export const runtime = "nodejs";

export async function POST(req) {
  try {
    const { question } = await req.json();
    if (!question?.trim()) {
      return NextResponse.json(
        { error: "Question is required" },
        { status: 400 },
      );
    }
    return NextResponse.json(await answerQuestion(question));
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
