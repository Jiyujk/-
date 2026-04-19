import { renderMarkdown } from "@/lib/markdown";

interface Props {
  content: string;
}

export default async function WikiRenderer({ content }: Props) {
  const html = await renderMarkdown(content);
  return (
    <div
      className="wiki-content prose max-w-none"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
