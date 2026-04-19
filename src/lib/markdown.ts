import { marked, type MarkedExtension } from "marked";

marked.setOptions({ gfm: true, breaks: true });

// [[위키링크]] 지원
const wikiLinkExtension: MarkedExtension = {
  extensions: [
    {
      name: "wikiLink",
      level: "inline" as const,
      start: (src: string) => src.indexOf("[["),
      tokenizer(src: string) {
        const match = /^\[\[([^\]]+)\]\]/.exec(src);
        if (match) {
          return { type: "wikiLink", raw: match[0], title: match[1].trim() };
        }
      },
      renderer(token: Record<string, unknown>) {
        const title = token.title as string;
        const slug = encodeURIComponent(title);
        return `<a href="/wiki/${slug}" class="wiki-link">${title}</a>`;
      },
    },
  ],
};

marked.use(wikiLinkExtension);

export async function renderMarkdown(content: string): Promise<string> {
  return await marked.parse(content);
}

export function renderMarkdownSync(content: string): string {
  return marked.parse(content) as unknown as string;
}
