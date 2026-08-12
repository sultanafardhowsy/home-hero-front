"use client";

import { useState, useEffect } from "react";
import io, { Socket } from "socket.io-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useSearchParams } from "next/navigation";

export default function ChatPage() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const searchParams = useSearchParams();
  const bookingId = searchParams.get("bookingId") || "default_room";
  const [userId, setUserId] = useState<string>("guest");

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      setUserId(JSON.parse(storedUser)._id);
    }
    // Initialize socket connection
    const newSocket = io("http://localhost:5000"); // Adjust URL based on backend config
    setSocket(newSocket);

    // Join room
    newSocket.emit("join_booking_room", bookingId);

    // Listen for messages
    newSocket.on("receive_message", (message: any) => {
      setMessages((prev) => [...prev, message]);
    });

    return () => {
      newSocket.close();
    };
  }, []);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || !socket) return;

    const messageData = {
      sender: userId,
      receiver: "unknown", // Normally derived from booking details
      bookingId: bookingId,
      content: inputMessage,
    };

    // Emit message to server
    socket.emit("send_message", messageData);

    // Optimistically add to UI
    setMessages((prev) => [...prev, { ...messageData, _id: Date.now().toString() }]);
    setInputMessage("");
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 flex items-center justify-center">
      <Card className="w-full max-w-lg h-[600px] flex flex-col">
        <CardHeader>
          <CardTitle>Chat with Provider</CardTitle>
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto space-y-4 p-4">
          {messages.length === 0 ? (
            <p className="text-center text-muted-foreground mt-10">No messages yet. Say hello!</p>
          ) : (
            messages.map((msg, index) => (
              <div 
                key={index} 
                className={`p-3 rounded-lg max-w-[80%] ${msg.sender === userId ? 'bg-blue-600 text-white ml-auto' : 'bg-slate-200 text-slate-900 mr-auto'}`}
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
              placeholder="Type a message..." 
              className="flex-1"
            />
            <Button type="submit">Send</Button>
          </form>
        </CardFooter>
      </Card>
    </div>
  );
}
