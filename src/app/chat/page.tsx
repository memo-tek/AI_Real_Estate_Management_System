"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

type ChatProperty = {
  id?: string;
  title: string;
  googleMapsUrl: string | null;
  images: string[];
};

type Message = {
  role: "user" | "assistant";
  content: string;
  properties?: ChatProperty[];
};

function sanitizeMessageText(text: string): string {
  return text
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    .replace(/\[[^\]]*\]\([^)]+\)/g, "")
    .replace(/https?:\/\/[^\s)]+\/storage\/v1\/object\/[^\s)]+/gi, "")
    .replace(
      /https?:\/\/(?:www\.)?(?:maps\.google\.[^\s)]+|google\.com\/maps[^\s)]*|goo\.gl\/maps[^\s)]*|maps\.app\.goo\.gl[^\s)]*)/gi,
      ""
    )
    .replace(
      /(?:^|[\s(`"'])\/?(?:property-images\/)?properties\/[a-zA-Z0-9_-]+\/[^\s)`"']+/gm,
      ""
    )
    .split("\n")
    .filter((line) => {
      const trimmed = line.trim();
      if (/^[-*•]\s*$/.test(trimmed)) return false;
      if (
        /^[-*•]?\s*(?:الصورة(?:\s+الرئيسية)?|صور(?:ة)?(?:\s+العقار)?|رابط\s+الصورة|رابط\s+الموقع(?:\s+على\s+(?:Google\s+Maps|خرائط\s+جوجل))?|الموقع\s+على\s+(?:Google\s+Maps|خرائط\s+جوجل)|Google\s+Maps|Image|Photo|Location|Map)\s*:?\s*$/i.test(
          trimmed
        )
      ) {
        return false;
      }
      return true;
    })
    .join("\n")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "أهلاً بيك! أنا المساعد العقاري الذكي. أقدر أساعدك تلاقي العقار المناسب ليك. تحب تدور على شقة ولا فيلا ولا أرض؟",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let id = localStorage.getItem("real-estate-chat-session");

    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("real-estate-chat-session", id);
    }

    setSessionId(id);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();

    const message = input.trim();

    if (!message || loading || !sessionId) return;

    setInput("");

    setMessages((prev) => [...prev, { role: "user", content: message }]);
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          sessionId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "حدث خطأ أثناء الاتصال بالمساعد");
      }

      const rawReply =
        typeof data === "string"
          ? data
          : data.reply ||
            data.output ||
            data.text ||
            data.response ||
            data.message;

      const reply =
        typeof rawReply === "string" ? sanitizeMessageText(rawReply) : "";

      const properties: ChatProperty[] = Array.isArray(data?.properties)
        ? data.properties
            .filter(
              (item: unknown): item is ChatProperty =>
                Boolean(item) &&
                typeof item === "object" &&
                typeof (item as ChatProperty).title === "string" &&
                Array.isArray((item as ChatProperty).images)
            )
            .map((item: ChatProperty) => ({
              ...item,
              images: item.images.filter(
                (url) =>
                  typeof url === "string" &&
                  (url.startsWith("https://") || url.startsWith("http://"))
              ),
            }))
        : [];

      if (!reply && properties.length === 0) {
        throw new Error("لم يصل رد واضح من المساعد");
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: reply || "إليك العقارات المقترحة:",
          ...(properties.length > 0 ? { properties } : {}),
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            error instanceof Error
              ? error.message
              : "حصل خطأ في الاتصال. حاول مرة تانية.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      dir="rtl"
      className="flex min-h-screen items-center justify-center bg-slate-100 p-3 sm:p-6"
    >
      <section className="flex h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <header className="flex items-center gap-4 bg-slate-900 px-5 py-5 text-white sm:px-7">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-2xl">
            🏠
          </div>

          <div>
            <h1 className="text-lg font-bold sm:text-xl">
              المساعد العقاري الذكي
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              جاهز لمساعدتك في اختيار عقارك
            </p>
          </div>

          <div className="mr-auto flex items-center gap-2 text-xs text-green-400">
            <span className="h-2 w-2 rounded-full bg-green-400" />
            متصل
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 space-y-5 overflow-y-auto bg-slate-50 p-4 sm:p-7">
          <div className="text-center">
            <span className="rounded-full bg-slate-200 px-4 py-2 text-xs text-slate-600">
              المحادثة مع المساعد العقاري
            </span>
          </div>

          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${
                message.role === "user" ? "justify-start" : "justify-end"
              }`}
            >
              <div
                className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-7 shadow-sm sm:max-w-[75%] ${
                  message.role === "user"
                    ? "rounded-tr-none bg-blue-600 text-white"
                    : "rounded-tl-none border border-slate-200 bg-white text-slate-800"
                }`}
              >
                <div>{message.content}</div>

                {message.role === "assistant" &&
                  message.properties &&
                  message.properties.length > 0 && (
                    <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
                      {message.properties.map((property, propIdx) => (
                        <div
                          key={property.id ?? `${index}-${propIdx}`}
                          className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                        >
                          <div className="font-semibold text-slate-900">
                            {property.title}
                          </div>

                          {property.images.length > 0 && (
                            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                              {property.images.map((imgUrl, imgIdx) => (
                                <a
                                  key={`${imgIdx}-${imgUrl.slice(-16)}`}
                                  href={imgUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`block overflow-hidden rounded-lg border border-slate-200 bg-white ${
                                    imgIdx === 0 && property.images.length > 1
                                      ? "col-span-2 sm:col-span-3"
                                      : ""
                                  }`}
                                >
                                  <Image
                                    src={imgUrl}
                                    alt={property.title}
                                    width={imgIdx === 0 ? 480 : 240}
                                    height={imgIdx === 0 ? 280 : 160}
                                    unoptimized
                                    className={`w-full object-cover transition hover:scale-105 ${
                                      imgIdx === 0 ? "h-40 sm:h-48" : "h-24"
                                    }`}
                                  />
                                </a>
                              ))}
                            </div>
                          )}

                          {property.googleMapsUrl && (
                            <a
                              href={property.googleMapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-100"
                            >
                              📍 عرض الموقع على Google Maps
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-end">
              <div className="rounded-2xl rounded-tl-none border border-slate-200 bg-white px-5 py-4 text-sm text-slate-500">
                المساعد بيفكر...
                <span className="mr-2 inline-block animate-pulse">● ● ●</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={sendMessage}
          className="border-t border-slate-200 bg-white p-4 sm:p-5"
        >
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-2 focus-within:border-blue-500">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اكتب رسالتك هنا..."
              disabled={loading}
              className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400"
            />

            <button
              type="submit"
              disabled={loading || !input.trim() || !sessionId}
              className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              إرسال ↑
            </button>
          </div>

          <p className="mt-3 text-center text-xs text-slate-400">
            المساعد العقاري الذكي • مدعوم بالذكاء الاصطناعي
          </p>
        </form>
      </section>
    </main>
  );
}