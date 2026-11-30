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
  const [messages, setMessages] = useState<{role: 'user' | 'ai', content: string}[]>([
    { role: 'ai', content: 'Hi! I am the HomeHero Assistant. How can I help you today?' }
  ]);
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
        className="fixed bottom-6 right-6 rounded-full w-14 h-14 shadow-xl z-50 text-2xl"
      >
        💬
      </Button>
    );
  }

  return (
    <Card className="fixed bottom-6 right-6 w-80 shadow-2xl z-50 flex flex-col h-[500px]">
      <CardHeader className="bg-blue-600 text-white rounded-t-lg flex flex-row justify-between items-center py-3">
        <CardTitle className="text-sm font-bold">HomeHero Assistant</CardTitle>
        <button onClick={() => setIsOpen(false)} className="text-white hover:text-gray-200 font-bold">✕</button>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, index) => (
          <div 
            key={index} 
            className={`p-3 rounded-lg text-sm max-w-[85%] ${msg.role === 'user' ? 'bg-blue-100 text-blue-900 ml-auto' : 'bg-slate-100 text-slate-800 mr-auto'}`}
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
            placeholder="Ask a question..." 
            className="flex-1 text-sm h-9"
          />
          <Button type="submit" size="sm" className="h-9">Send</Button>
        </form>
      </CardFooter>
    </Card>
  );
}
