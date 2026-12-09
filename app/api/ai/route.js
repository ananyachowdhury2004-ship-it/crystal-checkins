import { NextResponse } from 'next/server';
import { EMPLOYEES } from '@/lib/users';

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

async function llm(system, user, json = false) {
  if (!process.env.GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY is not set on the server.');
  }

  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
      temperature: 0.3,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      ...(json ? { response_format: { type: 'json_object' } } : {}),
    }),
  });

  if (!res.ok) {
    const errorDetails = await res.text();

    console.error(
      'Groq API Error:',
      res.status,
      errorDetails
    );

    throw new Error(
      `Groq API error (${res.status}): ${errorDetails}`
    );
  }

  const data = await res.json();

  if (!data.choices?.[0]?.message?.content) {
    throw new Error('Groq returned an empty response.');
  }

  return data.choices[0].message.content.trim();
}

const SCALE = 'Scores run 1 (poor) to 5 (excellent).';

// 1. Feedback coach
async function coach({ employee, scores, comment }) {
  const system = `You help a manager write fair, specific performance feedback. ${SCALE}
You get three scores (output quality, attendance, teamwork) and the manager's written comment.
Return ONLY JSON with this shape:
{
  "consistent": boolean,
  "flags": [{"dimension": "output_quality"|"attendance"|"teamwork"|"overall", "issue": string}],
  "specificity": "vague" | "ok" | "specific",
  "suggestions": [string],
  "improved_comment": string
}
Rules: Flag only real mismatches (e.g. high Teamwork score but the comment describes conflicts; low score with only praise). Never invent facts in improved_comment: use only what the manager wrote and put [bracketed placeholders] where a concrete example is needed. Keep a professional, kind tone. If the comment is already specific and consistent, return empty flags and suggestions.`;

  const out = await llm(
    system,
    JSON.stringify({ employee, scores, comment }),
    true
  );

  // Models occasionally wrap JSON in code fences or add text; extract the object.
  const cleaned = out.replace(/```json|```/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('AI returned an unreadable response. Try again.');
  return JSON.parse(cleaned.slice(start, end + 1));
}

// 2. Trend summary
async function trend({ audience, employee, reviews }) {
  if (!reviews || reviews.length < 2) {
    return 'Not enough history yet. A trend summary needs at least two monthly reviews.';
  }

  const you = audience === 'employee';

  const system = `You summarise an employee's monthly performance reviews in plain English. ${SCALE}
Write ${you ? 'to the employee in second person ("you")' : `for their manager about ${employee}`}.
Format: one short paragraph (3 to 4 sentences) on the direction of each dimension and the themes in the comments, then a line "Next month:" followed by 2 or 3 concrete, realistic actions${you ? ' you can take' : ' the manager can take'}.
Use only the data given. Do not guess causes. If scores are flat, say so. No headings, no markdown, no bullet symbols other than hyphens in the Next month list.`;

  return llm(system, JSON.stringify({ employee, reviews }));
}

// 3. HR assistant
async function ask({ question, month, reviews }) {
  const reviewed = new Set(
    reviews.filter((r) => r.month === month).map((r) => r.employee_id)
  );

  const context = {
    month,

    reviewed_this_month: EMPLOYEES
      .filter((e) => reviewed.has(e.id))
      .map((e) => e.name),

    not_reviewed_this_month: EMPLOYEES
      .filter((e) => !reviewed.has(e.id))
      .map((e) => e.name),

    reviews: reviews.map((r) => ({
      employee: r.employee_name,
      month: r.month,
      output_quality: r.output_quality,
      attendance: r.attendance,
      teamwork: r.teamwork,
      comment: r.comment,
    })),
  };

  const system = `You are an HR assistant for a manager of ${EMPLOYEES.length} people. ${SCALE}
Answer ONLY from the JSON data provided. For "who has/hasn't been reviewed" questions use the two precomputed lists exactly. If the data cannot answer the question, say so plainly. Be brief: a sentence or a short hyphen list of names with the key figure. No markdown formatting other than hyphen lists.`;

  return llm(
    system,
    `Data:\n${JSON.stringify(context)}\n\nQuestion: ${question}`
  );
}

// API POST handler
export async function POST(req) {
  try {
    const { task, payload } = await req.json();

    const handlers = {
      coach,
      trend,
      ask,
    };

    if (!handlers[task]) {
      return NextResponse.json(
        { error: 'Unknown task' },
        { status: 400 }
      );
    }

    const result = await handlers[task](payload);

    return NextResponse.json({ result });

  } catch (e) {
    console.error('API Route Error:', e);

    return NextResponse.json(
      { error: e.message || 'AI request failed' },
      { status: 500 }
    );
  }
}