export interface JunkResult {
  score: number;
  reasons: string[];
}

export function detectJunk(title: string, content: string): JunkResult {
  const reasons: string[] = [];
  let score = 0;

  const trimmedContent = content.trim();

  if (trimmedContent.length === 0) {
    score += 0.6;
    reasons.push("내용 없음");
  } else if (trimmedContent.length < 20) {
    score += 0.5;
    reasons.push("내용이 너무 짧음 (20자 미만)");
  }

  if (title.trim() === trimmedContent) {
    score += 0.3;
    reasons.push("제목과 내용이 동일");
  }

  const urlMatches = trimmedContent.match(/https?:\/\//g) ?? [];
  if (urlMatches.length > 5 && trimmedContent.length < 200) {
    score += 0.4;
    reasons.push("짧은 문서에 URL 과다");
  }

  const repeatedKorean = /(.)\1{9,}/.test(trimmedContent);
  if (repeatedKorean) {
    score += 0.3;
    reasons.push("반복 문자 패턴 감지");
  }

  const hangulPattern = /[가-힣ㄱ-ㅎㅏ-ㅣ]/g;
  const asciiPattern = /[a-zA-Z0-9\s.,!?]/g;
  const hangulCount = (trimmedContent.match(hangulPattern) ?? []).length;
  const asciiCount = (trimmedContent.match(asciiPattern) ?? []).length;
  const totalLen = trimmedContent.length;
  if (totalLen > 5) {
    const otherRatio = 1 - (hangulCount + asciiCount) / totalLen;
    if (otherRatio > 0.6) {
      score += 0.4;
      reasons.push("의미 없는 특수문자 비율 높음");
    }
  }

  const spamKeywords = ["광고", "홍보", "클릭", "무료", "이벤트당첨", "카지노"];
  const keywordHits = spamKeywords.filter((kw) => content.includes(kw)).length;
  if (keywordHits > 0) {
    score += Math.min(keywordHits * 0.25, 0.5);
    reasons.push(`스팸 키워드 감지 (${keywordHits}개)`);
  }

  return { score: Math.min(score, 1.0), reasons };
}

export function isJunk(title: string, content: string): boolean {
  const threshold = parseFloat(
    process.env.JUNK_AUTO_DELETE_THRESHOLD ?? "0.7"
  );
  return detectJunk(title, content).score >= threshold;
}
