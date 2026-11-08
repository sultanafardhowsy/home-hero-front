"use client";

import { useState, useEffect } from "react";
import io, { Socket } from "socket.io-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useSearchParams } from "next/navigation";
import { useLanguage } from "@/components/language-provider";
import { API_BASE } from "@/lib/api";

export default function ChatPage() {
  const { t } = useLanguage();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const searchParams = useSearchParams();
  const bookingId = searchParams.get("bookingId") || "default_room";
  const [userId, setUserId] = useState<string>("guest");

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        setUserId(JSON.parse(storedUser)._id || "guest");
      } catch {
        localStorage.removeItem("user");
      }
    }
    const newSocket = io(API_BASE);
    setSocket(newSocket);
    newSocket.emit("join_booking_room", bookingId);
    newSocket.on("receive_message", (message: any) => {
      setMessages((prev) => [...prev, message]);
    });
    return () => { newSocket.close(); };
  }, []);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || !socket) return;
    const messageData = {
      sender: userId,
      receiver: "unknown",
      bookingId,
      content: inputMessage,
    };
    socket.emit("send_message", messageData);
    setMessages((prev) => [...prev, { ...messageData, _id: Date.now().toString() }]);
    setInputMessage("");
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 flex items-center justify-center">
      <Card className="w-full max-w-lg h-[600px] flex flex-col">
        <CardHeader>
          <CardTitle>{t.chat.title}</CardTitle>
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto space-y-4 p-4">
          {messages.length === 0 ? (
            <p className="text-center text-muted-foreground mt-10">{t.chat.noMessages}</p>
          ) : (
            messages.map((msg, index) => (
              <div
                key={index}
                className={`p-3 rounded-lg max-w-[80%] ${msg.sender === userId
                  ? "bg-blue-600 text-white ml-auto"
                  : "bg-slate-200 text-slate-900 mr-auto"
                }`}
              >
                {msg.content}
              </div>
            ))
          )}
        </CardContent>
        <CardFooter className="p-4 border-t">
          <form onSubmit={sendMessage} className="flex w-full space-x-2">
            <Input
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder={t.chat.placeholder}
              className="flex-1"
            />
            <Button type="submit">{t.chat.send}</Button>
          </form>
        </CardFooter>
      </Card>
    </div>
  );
}
