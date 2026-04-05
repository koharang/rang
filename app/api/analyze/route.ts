import OpenAI from "openai";

const SUBJECT_NAMES: Record<string, string> = {
  korean: "중학교 국어",
  english: "중학교 영어",
  math: "중학교 수학",
  science: "중학교 과학",
  history: "중학교 역사",
};

/**
 * 업로드된 문제 이미지를 GPT-4o Vision으로 분석하여
 * 주제, 관련 개념, 문제 유형을 반환합니다.
 */
export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "OpenAI API 키가 설정되지 않았습니다." }, { status: 500 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: "요청 파싱에 실패했습니다." }, { status: 400 });
  }

  const imageFile = formData.get("image") as File | null;
  const subject = formData.get("subject") as string | null;

  if (!imageFile || !subject) {
    return Response.json({ error: "이미지와 과목을 모두 전송해주세요." }, { status: 400 });
  }

  const subjectName = SUBJECT_NAMES[subject] ?? subject;

  // 이미지를 Base64로 변환
  const arrayBuffer = await imageFile.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  const mimeType = imageFile.type || "image/jpeg";

  const openai = new OpenAI({ apiKey });

  const systemPrompt = `당신은 ${subjectName} 전문 교사입니다.
학생이 업로드한 문제 이미지를 분석하여 다음 정보를 JSON 형식으로 반환하세요:
- topic: 문제의 핵심 주제 (예: "소수의 나눗셈", "현재완료 시제", "광합성")
- problemType: 문제 유형 (예: "선택형", "서술형", "계산형", "빈칸 채우기")
- concepts: 관련 핵심 개념 배열 (3~6개, 문자열 배열)
- originalProblem: 이미지에서 인식한 문제 텍스트 (최대한 원문 그대로)

반드시 다음 JSON 형식으로만 응답하세요 (다른 텍스트 없이):
{
  "topic": "...",
  "problemType": "...",
  "concepts": ["개념1", "개념2", "개념3"],
  "originalProblem": "..."
}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: systemPrompt },
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType};base64,${base64}`,
                detail: "high",
              },
            },
          ],
        },
      ],
      max_tokens: 1000,
    });

    const content = response.choices[0]?.message?.content ?? "";
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("AI 응답에서 JSON을 찾을 수 없습니다.");
    }

    const parsed = JSON.parse(jsonMatch[0]);

    return Response.json({
      subject,
      topic: parsed.topic ?? "알 수 없음",
      problemType: parsed.problemType ?? "알 수 없음",
      concepts: Array.isArray(parsed.concepts) ? parsed.concepts : [],
      originalProblem: parsed.originalProblem ?? "",
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "분석 중 오류가 발생했습니다.";
    return Response.json({ error: message }, { status: 500 });
  }
}
