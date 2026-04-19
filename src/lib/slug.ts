export function toSlug(title: string): string {
  return title
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[^\w가-힣ㄱ-ㅎㅏ-ㅣ-]/g, "")
    .slice(0, 200);
}
