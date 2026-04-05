import OpenAI from "openai";

const SUBJECT_NAMES: Record<string, string> = {
  korean: "중학교 국어",
  english: "중학교 영어",
  math: "중학교 수학",
  science: "중학교 과학",
  history: "중학교 역사",
};

interface AnalysisResult {
  subject: string;
  topic: string;
  concepts: string[];
  problemType: string;
  originalProblem: string;
}

/**
 * 분석 결과를 바탕으로 GPT-4o가 비슷한 유형의 문제를 지정된 개수만큼 생성합니다.
 */
export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "OpenAI API 키가 설정되지 않았습니다." }, { status: 500 });
  }

  let body: { analysis: AnalysisResult; count: number; subject: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "요청 파싱에 실패했습니다." }, { status: 400 });
  }

  const { analysis, count, subject } = body;
  if (!analysis || !count || !subject) {
    return Response.json({ error: "필수 데이터가 누락되었습니다." }, { status: 400 });
  }

  const subjectName = SUBJECT_NAMES[subject] ?? subject;
  const safeCount = Math.min(Math.max(1, count), 10);

  const openai = new OpenAI({ apiKey });

  const systemPrompt = `당신은 ${subjectName} 전문 교사입니다.
아래 분석 결과를 바탕으로 비슷한 유형의 문제 ${safeCount}개를 만들어주세요.

[분석 정보]
- 주제: ${analysis.topic}
- 문제 유형: ${analysis.problemType}
- 관련 개념: ${analysis.concepts.join(", ")}
- 원본 문제: ${analysis.originalProblem || "없음"}

[조건]
1. 원본 문제와 동일한 유형과 난이도로 만들어주세요.
2. 선택형이면 보기 4~5개를 포함해주세요.
3. 각 문제에 정답과 해설을 반드시 포함해주세요.
4. 중학생 수준에 맞게 만들어주세요.

반드시 다음 JSON 형식으로만 응답하세요 (다른 텍스트 없이):
{
  "problems": [
    {
      "number": 1,
      "question": "문제 내용",
      "choices": ["① 보기1", "② 보기2", "③ 보기3", "④ 보기4"],
      "answer": "정답",
      "explanation": "해설 내용"
    }
  ]
}

선택형이 아닌 경우 choices는 빈 배열 []로 두세요.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "user", content: systemPrompt },
      ],
      max_tokens: 4000,
    });

    const content = response.choices[0]?.message?.content ?? "";
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("AI 응답에서 JSON을 찾을 수 없습니다.");
    }

    const parsed = JSON.parse(jsonMatch[0]);

    if (!Array.isArray(parsed.problems)) {
      throw new Error("문제 배열을 찾을 수 없습니다.");
    }

    return Response.json({ problems: parsed.problems });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "문제 생성 중 오류가 발생했습니다.";
    return Response.json({ error: message }, { status: 500 });
  }
}
