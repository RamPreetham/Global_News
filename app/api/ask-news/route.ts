import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

export async function POST(req: NextRequest) {
  try {
    const { question, headlines } = await req.json();

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({
        answer: "OpenAI API key not configured. Add OPENAI_API_KEY in your local or GitHub environment secrets to enable AI briefings."
      });
    }

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const input = [
      {
        role: "system",
        content: [
          {
            type: "input_text",
            text:
              "You are the editorial intelligence layer for The Daily Globe. Answer as a concise, balanced newsroom analyst in 2 to 4 sentences unless the user asks for more detail."
          }
        ]
      },
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: `Question: ${question}\n\nCurrent headlines:\n${(headlines || []).join("\n")}`
          }
        ]
      }
    ];

    const response = await client.responses.create({
      model: "gpt-4.1-mini",
      input
    });

    return NextResponse.json({ answer: response.output_text || "No answer returned." });
  } catch (error) {
    return NextResponse.json(
      { answer: "AI analysis is temporarily unavailable." },
      { status: 200 }
    );
  }
}
