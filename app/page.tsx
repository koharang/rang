"use client";

import { useState, useRef } from "react";

const SUBJECTS = [
  { id: "korean", label: "국어" },
  { id: "english", label: "영어" },
  { id: "math", label: "수학" },
  { id: "science", label: "과학" },
  { id: "history", label: "역사" },
];

const COUNT_OPTIONS = [3, 5, 10];

interface AnalysisResult {
  subject: string;
  topic: string;
  concepts: string[];
  problemType: string;
  originalProblem: string;
}

interface GeneratedProblem {
  number: number;
  question: string;
  choices?: string[];
  answer: string;
  explanation: string;
}

export default function Home() {
  const [selectedSubject, setSelectedSubject] = useState<string>("");
  const [problemCount, setProblemCount] = useState<number>(5);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [problems, setProblems] = useState<GeneratedProblem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  /** 이미지 파일 선택 핸들러 */
  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("이미지 파일만 업로드할 수 있습니다.");
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setAnalysis(null);
    setProblems([]);
    setError(null);
  };

  /** 드래그 앤 드롭 핸들러 */
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("이미지 파일만 업로드할 수 있습니다.");
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setAnalysis(null);
    setProblems([]);
    setError(null);
  };

  /** 이미지 분석 요청 */
  const handleAnalyze = async () => {
    if (!imageFile || !selectedSubject) {
      setError("이미지와 과목을 모두 선택해주세요.");
      return;
    }
    setIsAnalyzing(true);
    setError(null);
    setAnalysis(null);
    setProblems([]);

    try {
      const formData = new FormData();
      formData.append("image", imageFile);
      formData.append("subject", selectedSubject);

      const res = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "분석에 실패했습니다.");
      }

      const data = await res.json();
      setAnalysis(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "분석 중 오류가 발생했습니다.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  /** 문제 생성 요청 */
  const handleGenerate = async () => {
    if (!analysis) {
      setError("먼저 문제를 분석해주세요.");
      return;
    }
    setIsGenerating(true);
    setError(null);
    setProblems([]);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          analysis,
          count: problemCount,
          subject: selectedSubject,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "문제 생성에 실패했습니다.");
      }

      const data = await res.json();
      setProblems(data.problems);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "문제 생성 중 오류가 발생했습니다.");
    } finally {
      setIsGenerating(false);
    }
  };

  const subjectLabel = SUBJECTS.find((s) => s.id === selectedSubject)?.label ?? "";

  return (
    <main className="min-h-screen" style={{ backgroundColor: "#0047AB", color: "#FFFFFF" }}>
      {/* 헤더 */}
      <header
        className="w-full py-6 px-4 text-center shadow-lg"
        style={{ backgroundColor: "#003080" }}
      >
        <h1 className="text-4xl font-bold tracking-wide" style={{ color: "#FFFFFF" }}>
          새앙토끼
        </h1>
        <p className="mt-1 text-sm" style={{ color: "rgba(255,255,255,0.75)" }}>
          틀린 문제를 업로드하면 AI가 비슷한 유형의 문제를 만들어 드립니다
        </p>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
        {/* 과목 선택 */}
        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ color: "#FFFFFF" }}>
            1. 과목 선택
          </h2>
          <div className="flex flex-wrap gap-3">
            {SUBJECTS.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedSubject(s.id)}
                className="px-5 py-2 rounded-full font-medium text-sm transition-all duration-200"
                style={
                  selectedSubject === s.id
                    ? { backgroundColor: "#FFFFFF", color: "#0047AB", fontWeight: "bold" }
                    : {
                        backgroundColor: "rgba(255,255,255,0.15)",
                        color: "#FFFFFF",
                        border: "1px solid rgba(255,255,255,0.4)",
                      }
                }
              >
                {s.label}
              </button>
            ))}
          </div>
        </section>

        {/* 이미지 업로드 */}
        <section>
          <h2 className="text-xl font-semibold mb-3" style={{ color: "#FFFFFF" }}>
            2. 문제 사진 업로드
          </h2>
          <div
            onClick={() => fileInputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            className="relative border-2 border-dashed rounded-xl cursor-pointer flex flex-col items-center justify-center transition-all duration-200 hover:opacity-80"
            style={{
              borderColor: "rgba(255,255,255,0.5)",
              backgroundColor: "rgba(255,255,255,0.08)",
              minHeight: "200px",
            }}
          >
            {imagePreview ? (
              <img
                src={imagePreview}
                alt="업로드된 문제"
                className="max-h-64 rounded-lg object-contain p-2"
              />
            ) : (
              <div className="text-center py-10 px-4">
                <div className="text-5xl mb-3">📷</div>
                <p className="text-lg font-medium" style={{ color: "#FFFFFF" }}>
                  클릭하거나 사진을 여기에 끌어다 놓으세요
                </p>
                <p className="text-sm mt-1" style={{ color: "rgba(255,255,255,0.6)" }}>
                  JPG, PNG, WEBP 지원
                </p>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageSelect}
            />
          </div>
          {imageFile && (
            <p className="mt-2 text-sm" style={{ color: "rgba(255,255,255,0.7)" }}>
              선택된 파일: {imageFile.name}
            </p>
          )}
        </section>

        {/* 분석 버튼 */}
        <section>
          <button
            onClick={handleAnalyze}
            disabled={!imageFile || !selectedSubject || isAnalyzing}
            className="w-full py-3 rounded-xl font-bold text-lg transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ backgroundColor: "#FFFFFF", color: "#0047AB" }}
          >
            {isAnalyzing ? "분석 중..." : "문제 분석하기"}
          </button>
        </section>

        {/* 에러 메시지 */}
        {error && (
          <div
            className="rounded-xl p-4 text-sm font-medium"
            style={{ backgroundColor: "rgba(255,80,80,0.25)", color: "#FFD0D0" }}
          >
            ⚠️ {error}
          </div>
        )}

        {/* 분석 결과 */}
        {analysis && (
          <section
            className="rounded-2xl p-6 space-y-4"
            style={{ backgroundColor: "rgba(255,255,255,0.1)" }}
          >
            <h2 className="text-xl font-bold" style={{ color: "#FFFFFF" }}>
              📊 분석 결과
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span className="text-sm" style={{ color: "rgba(255,255,255,0.7)" }}>
                  과목
                </span>
                <p className="font-semibold text-lg">{subjectLabel}</p>
              </div>
              <div>
                <span className="text-sm" style={{ color: "rgba(255,255,255,0.7)" }}>
                  주제
                </span>
                <p className="font-semibold text-lg">{analysis.topic}</p>
              </div>
              <div>
                <span className="text-sm" style={{ color: "rgba(255,255,255,0.7)" }}>
                  문제 유형
                </span>
                <p className="font-semibold">{analysis.problemType}</p>
              </div>
            </div>
            {analysis.originalProblem && (
              <div>
                <span className="text-sm" style={{ color: "rgba(255,255,255,0.7)" }}>
                  인식된 문제
                </span>
                <p
                  className="mt-1 p-3 rounded-lg text-sm"
                  style={{ backgroundColor: "rgba(255,255,255,0.1)" }}
                >
                  {analysis.originalProblem}
                </p>
              </div>
            )}
            <div>
              <span className="text-sm" style={{ color: "rgba(255,255,255,0.7)" }}>
                관련 개념
              </span>
              <div className="flex flex-wrap gap-2 mt-2">
                {analysis.concepts.map((concept, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 rounded-full text-sm font-medium"
                    style={{ backgroundColor: "rgba(255,255,255,0.2)", color: "#FFFFFF" }}
                  >
                    {concept}
                  </span>
                ))}
              </div>
            </div>

            {/* 문제 개수 선택 & 생성 버튼 */}
            <div
              className="pt-4 border-t"
              style={{ borderColor: "rgba(255,255,255,0.2)" }}
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div>
                  <span
                    className="text-sm block mb-1"
                    style={{ color: "rgba(255,255,255,0.7)" }}
                  >
                    생성할 문제 수
                  </span>
                  <div className="flex gap-2">
                    {COUNT_OPTIONS.map((n) => (
                      <button
                        key={n}
                        onClick={() => setProblemCount(n)}
                        className="w-12 h-10 rounded-lg font-bold transition-all duration-200"
                        style={
                          problemCount === n
                            ? { backgroundColor: "#FFFFFF", color: "#0047AB" }
                            : {
                                backgroundColor: "rgba(255,255,255,0.15)",
                                color: "#FFFFFF",
                                border: "1px solid rgba(255,255,255,0.3)",
                              }
                        }
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className="flex-1 sm:flex-none px-8 py-3 rounded-xl font-bold text-base transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{ backgroundColor: "#FFD700", color: "#0047AB" }}
                >
                  {isGenerating
                    ? "문제 생성 중..."
                    : `문제 ${problemCount}개 생성하기`}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* 생성된 문제들 */}
        {problems.length > 0 && (
          <section className="space-y-6">
            <h2 className="text-2xl font-bold" style={{ color: "#FFFFFF" }}>
              ✏️ 생성된 문제 ({problems.length}개)
            </h2>
            {problems.map((problem) => (
              <div
                key={problem.number}
                className="rounded-2xl p-6 space-y-4"
                style={{ backgroundColor: "rgba(255,255,255,0.1)" }}
              >
                <div className="flex items-start gap-3">
                  <span
                    className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm"
                    style={{ backgroundColor: "#FFFFFF", color: "#0047AB" }}
                  >
                    {problem.number}
                  </span>
                  <p
                    className="font-medium text-base leading-relaxed"
                    style={{ color: "#FFFFFF" }}
                  >
                    {problem.question}
                  </p>
                </div>

                {problem.choices && problem.choices.length > 0 && (
                  <div className="ml-11 space-y-2">
                    {problem.choices.map((choice, ci) => (
                      <div
                        key={ci}
                        className="px-4 py-2 rounded-lg text-sm"
                        style={{ backgroundColor: "rgba(255,255,255,0.08)" }}
                      >
                        {choice}
                      </div>
                    ))}
                  </div>
                )}

                <details className="ml-11">
                  <summary
                    className="cursor-pointer text-sm font-semibold"
                    style={{ color: "#FFD700" }}
                  >
                    정답 및 해설 보기
                  </summary>
                  <div
                    className="mt-3 p-4 rounded-xl text-sm space-y-2"
                    style={{ backgroundColor: "rgba(255,255,255,0.12)" }}
                  >
                    <p>
                      <span className="font-bold" style={{ color: "#FFD700" }}>
                        정답:
                      </span>{" "}
                      {problem.answer}
                    </p>
                    <p>
                      <span className="font-bold" style={{ color: "#FFD700" }}>
                        해설:
                      </span>{" "}
                      {problem.explanation}
                    </p>
                  </div>
                </details>
              </div>
            ))}
          </section>
        )}

        {/* 로딩 오버레이 */}
        {(isAnalyzing || isGenerating) && (
          <div
            className="fixed inset-0 flex items-center justify-center z-50"
            style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
          >
            <div
              className="rounded-2xl p-8 flex flex-col items-center gap-4"
              style={{ backgroundColor: "#003080" }}
            >
              <div
                className="w-12 h-12 rounded-full border-4 animate-spin"
                style={{
                  borderColor: "rgba(255,255,255,0.3)",
                  borderTopColor: "#FFFFFF",
                }}
              />
              <p className="font-semibold text-lg" style={{ color: "#FFFFFF" }}>
                {isAnalyzing
                  ? "AI가 문제를 분석하고 있습니다..."
                  : "AI가 문제를 생성하고 있습니다..."}
              </p>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
