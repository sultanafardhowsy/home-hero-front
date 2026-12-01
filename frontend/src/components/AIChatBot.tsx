"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { aiErrorMessage, apiFetch } from "@/lib/api";
import { useLanguage } from "@/components/language-provider";

export default function AIChatBot() {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  // The greeting is rendered from translations, so it follows the selected language.
  const [messages, setMessages] = useState<{role: 'user' | 'ai', content: string}[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage = input;
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setInput("");
    setLoading(true);

    try {
      const data = await apiFetch<{ reply: string }>("/api/ai/chat", {
        method: "POST",
        body: { message: userMessage },
        auth: false,
      });
      setMessages(prev => [...prev, { role: 'ai', content: data.reply || t.aiEstimator.failed }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'ai', content: aiErrorMessage(error, t.aiEstimator) }]);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) {
    return (
      <Button 
        onClick={() => setIsOpen(true)}
        className="print:hidden fixed bottom-6 right-6 rounded-full w-14 h-14 shadow-xl z-50 text-2xl"
      >
        💬
      </Button>
    );
  }

  return (
    <Card className="print:hidden fixed bottom-6 right-6 w-80 shadow-2xl z-50 flex flex-col h-[500px]">
      <CardHeader className="bg-teal-600 text-white rounded-t-lg flex flex-row justify-between items-center py-3">
        <CardTitle className="text-sm font-bold">{t.ui.assistantTitle}</CardTitle>
        <button onClick={() => setIsOpen(false)} className="text-white hover:text-gray-200 font-bold">✕</button>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
        {[{ role: 'ai' as const, content: t.ui.assistantHello }, ...messages].map((msg, index) => (
          <div 
            key={index} 
            className={`p-3 rounded-lg text-sm max-w-[85%] ${msg.role === 'user' ? 'bg-teal-100 text-teal-900 ml-auto' : 'bg-slate-100 text-slate-800 mr-auto'}`}
          >
            {msg.content}
          </div>
        ))}
        {loading && (
          <div className="p-3 rounded-lg text-sm bg-slate-100 text-slate-800 mr-auto max-w-[85%] animate-pulse">
            Thinking...
          </div>
        )}
      </CardContent>
      <CardFooter className="p-3 border-t">
        <form onSubmit={sendMessage} className="flex w-full space-x-2">
          <Input 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.ui.askQuestion} 
            className="flex-1 text-sm h-9"
          />
          <Button type="submit" size="sm" className="h-9">{t.ui.send}</Button>
        </form>
      </CardFooter>
    </Card>
  );
}
