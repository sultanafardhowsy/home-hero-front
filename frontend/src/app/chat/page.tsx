"use client";

import { Suspense, useState, useEffect } from "react";
import io, { Socket } from "socket.io-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useRouter, useSearchParams } from "next/navigation";
import { useLanguage } from "@/components/language-provider";
import { API_BASE, REALTIME_ENABLED, getStoredUser } from "@/lib/api";

interface ChatMessage {
  _id: string;
  sender: string;
  content: string;
}

function ChatContent() {
  const { t } = useLanguage();
  const router = useRouter();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const bookingId = searchParams.get("bookingId");
  const [userId, setUserId] = useState<string>("");

  useEffect(() => {
    const user = getStoredUser();
    if (!user) {
      router.push("/login");
      return;
    }
    if (!REALTIME_ENABLED) {
      setError("Live chat isn't available yet. Please contact the other person by phone or email for now.");
      return;
    }
    if (!bookingId) {
      setError("Open the chat from one of your bookings.");
      return;
    }
    setUserId(user._id);

    // The server checks this token and only lets the booking's customer and provider in.
    const newSocket = io(API_BASE, { auth: { token: user.token } });
    setSocket(newSocket);
    newSocket.on("connect", () => newSocket.emit("join_booking_room", bookingId));
    newSocket.on("connect_error", () => setError("Could not connect to chat. Please log in again."));
    newSocket.on("error_message", (msg: string) => setError(msg));
    newSocket.on("receive_message", (message: ChatMessage) => {
      setMessages((prev) => [...prev, message]);
    });
    return () => { newSocket.close(); };
  }, [bookingId, router]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || !socket || !bookingId) return;
    // The server sets the sender and receiver from the login token.
    socket.emit("send_message", { bookingId, content: inputMessage });
    setMessages((prev) => [...prev, { _id: Date.now().toString(), sender: userId, content: inputMessage }]);
    setInputMessage("");
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 flex items-center justify-center">
      <Card className="w-full max-w-lg h-[600px] flex flex-col">
        <CardHeader>
          <CardTitle>{t.chat.title}</CardTitle>
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto space-y-4 p-4">
          {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md p-3">{error}</p>}
          {messages.length === 0 ? (
            <p className="text-center text-muted-foreground mt-10">{t.chat.noMessages}</p>
          ) : (
            messages.map((msg) => (
              <div
                key={msg._id}
                className={`p-3 rounded-lg max-w-[80%] ${String(msg.sender) === userId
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
              disabled={!socket || !!error}
            />
            <Button type="submit" disabled={!socket || !!error}>{t.chat.send}</Button>
          </form>
        </CardFooter>
      </Card>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="p-8">Loading...</div>}>
      <ChatContent />
    </Suspense>
  );
}
