"use client";

import { useState, useEffect, useRef } from "react";
import DOMPurify from "dompurify";
import { renderMarkdownSync } from "@/lib/markdown";

interface Props {
  initialContent?: string;
  onChange?: (content: string) => void;
  placeholder?: string;
}

export default function WikiEditor({ initialContent = "", onChange, placeholder }: Props) {
  const [content, setContent] = useState(initialContent);
  const [preview, setPreview] = useState("");
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const raw = renderMarkdownSync(content);
      setPreview(DOMPurify.sanitize(raw));
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [content]);

  const handleChange = (val: string) => {
    setContent(val);
    onChange?.(val);
  };

  return (
    <div className="border border-gray-300 rounded-lg overflow-hidden">
      <div className="flex border-b border-gray-300 bg-gray-50">
        <button
          type="button"
          onClick={() => setTab("edit")}
          className={`px-4 py-2 text-sm font-medium ${
            tab === "edit"
              ? "bg-white border-b-2 border-blue-500 text-blue-600"
              : "text-gray-600 hover:text-gray-800"
          }`}
        >
          편집
        </button>
        <button
          type="button"
          onClick={() => setTab("preview")}
          className={`px-4 py-2 text-sm font-medium ${
            tab === "preview"
              ? "bg-white border-b-2 border-blue-500 text-blue-600"
              : "text-gray-600 hover:text-gray-800"
          }`}
        >
          미리보기
        </button>
      </div>

      {tab === "edit" ? (
        <textarea
          value={content}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={placeholder ?? "마크다운으로 작성하세요. [[문서명]]으로 위키 링크를 만들 수 있습니다."}
          className="w-full h-96 p-4 font-mono text-sm resize-y focus:outline-none"
        />
      ) : (
        <div
          className="wiki-content min-h-96 p-4 prose max-w-none"
          dangerouslySetInnerHTML={{ __html: preview || "<p class='text-gray-400'>내용을 입력하면 미리보기가 표시됩니다.</p>" }}
        />
      )}
    </div>
  );
}
