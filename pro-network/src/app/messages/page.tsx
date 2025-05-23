"use client";

import { useState, useEffect } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Search, Phone, Video, MoreHorizontal, Send, Paperclip, Plus, Image, Smile } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatDistanceToNow } from "date-fns";

interface Message {
  id: number;
  sender: {
    id: number;
    username: string;
    first_name: string;
    last_name: string;
  };
  content: string;
  created_at: string;
  is_read: boolean;
  attachments: Array<{
    id: number;
    file: string;
    file_name: string;
    file_type: string;
  }>;
}

interface Conversation {
  id: number;
  participants: Array<{
    id: number;
    username: string;
    first_name: string;
    last_name: string;
  }>;
  last_message: Message | null;
  unread_count: number;
  updated_at: string;
}

export default function MessagesPage() {
  const { toast } = useToast();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isMobile, setIsMobile] = useState(false);
  const [showNewConversation, setShowNewConversation] = useState(false);
  const [newConversationUser, setNewConversationUser] = useState("");

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation.id);
    }
  }, [selectedConversation]);

  const fetchConversations = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('http://127.0.0.1:8000/api/messaging/conversations/', {
        headers: {
          'Authorization': `Token ${token}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch conversations');
      const data = await response.json();
      setConversations(data);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load conversations",
        variant: "destructive",
      });
    }
  };

  const fetchMessages = async (conversationId: number) => {
    try {
      const token = localStorage.getItem('access_token');
      if (!token) {
        console.error('No token found');
        return;
      }

      const response = await fetch(`http://127.0.0.1:8000/api/messaging/conversations/${conversationId}/messages/`, {
        headers: {
          'Authorization': `Token ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch messages');
      }

      const data = await response.json();
      setMessages(data);
      
      // Only mark messages as read if there are unread messages
      if (data.some((message: Message) => !message.is_read && message.sender.id !== JSON.parse(atob(token.split('.')[1])).user_id)) {
        await markMessagesAsRead(conversationId);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load messages",
        variant: "destructive",
      });
    }
  };

  const markMessagesAsRead = async (conversationId: number) => {
    try {
      const token = localStorage.getItem('access_token');
      if (!token) {
        console.error('No token found');
        return;
      }

      const response = await fetch(`http://127.0.0.1:8000/api/messaging/conversations/${conversationId}/mark_messages_as_read/`, {
        method: 'POST',
        headers: {
          'Authorization': `Token ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to mark messages as read');
      }

      fetchConversations(); // Refresh conversation list to update unread counts
    } catch (error) {
      console.error('Failed to mark messages as read:', error);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    try {
      const token = localStorage.getItem('access_token');
      if (!token) {
        toast({
          title: "Error",
          description: "You must be logged in to send messages",
          variant: "destructive",
        });
        return;
      }

      const response = await fetch(
        `http://127.0.0.1:8000/api/messaging/conversations/${selectedConversation.id}/messages/`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Token ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            content: newMessage.trim(),
            conversation: selectedConversation.id,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          typeof errorData === 'string' 
            ? errorData 
            : errorData.detail || JSON.stringify(errorData)
        );
      }

      const data = await response.json();
      setMessages(prev => [...prev, data]);
      setNewMessage('');
      
      // Refresh conversations to update last message
      fetchConversations();
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to send message",
        variant: "destructive",
      });
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedConversation || !e.target.files?.length) return;

    const file = e.target.files[0];
    const formData = new FormData();
    formData.append('file', file);

    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://127.0.0.1:8000/api/messaging/messages/${selectedConversation.id}/attachments/`, {
        method: 'POST',
        headers: {
          'Authorization': `Token ${token}`,
        },
        body: formData,
      });

      if (!response.ok) throw new Error('Failed to upload attachment');
      
      fetchMessages(selectedConversation.id);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to upload attachment",
        variant: "destructive",
      });
    }
  };

  const getOtherParticipant = (conversation: Conversation) => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      console.error('No token found');
      return null;
    }

    try {
      // Get the current user's username from localStorage
      const currentUsername = localStorage.getItem('username');
      if (!currentUsername) {
        console.error('No username found in localStorage');
        return null;
      }

      // Find the other participant by comparing with current user
      const otherParticipant = conversation.participants.find(
        participant => participant.username !== currentUsername
      );

      if (!otherParticipant) {
        console.error('Other participant not found in conversation');
        return null;
      }

      return otherParticipant;
    } catch (error) {
      console.error('Error getting other participant:', error);
      return null;
    }
  };

  const startNewConversation = async () => {
    if (!newConversationUser.trim()) {
      toast({
        title: "Error",
        description: "Please enter a username",
        variant: "destructive",
      });
      return;
    }

    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('http://127.0.0.1:8000/api/messaging/conversations/', {
        method: 'POST',
        headers: {
          'Authorization': `Token ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ participant_username: newConversationUser }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to start conversation');
      }

      const conversation = await response.json();
      setSelectedConversation(conversation);
      setShowNewConversation(false);
      setNewConversationUser("");
      fetchConversations();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to start conversation",
        variant: "destructive",
      });
    }
  };

  const handleConversationSelect = async (conversation: Conversation) => {
    setSelectedConversation(conversation);
    await fetchMessages(conversation.id);
    
    // Mark messages as read
    try {
      const token = localStorage.getItem('access_token');
      if (!token) return;

      const response = await fetch(
        `http://127.0.0.1:8000/api/messaging/conversations/${conversation.id}/mark_messages_as_read/`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Token ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        // Update the conversation in the list to show no unread messages
        setConversations(prev => prev.map(conv => 
          conv.id === conversation.id 
            ? { ...conv, unread_count: 0 }
            : conv
        ));
      }
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  };

  return (
    <MainLayout>
      <div className="flex h-[calc(100vh-4rem)]">
        {/* Conversations List */}
        <div className={`w-full md:w-1/3 border-r ${isMobile && selectedConversation ? 'hidden' : 'block'}`}>
          <div className="p-4 border-b">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Messages</h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowNewConversation(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                New Conversation
              </Button>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <Input
                placeholder="Search conversations..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          <ScrollArea className="h-[calc(100%-8rem)]">
            {conversations.map((conversation) => {
              const otherParticipant = getOtherParticipant(conversation);
              if (!otherParticipant) return null;
              
              return (
                <div
                  key={conversation.id}
                  className={`p-4 border-b cursor-pointer hover:bg-gray-50 ${
                    selectedConversation?.id === conversation.id ? 'bg-gray-50' : ''
                  }`}
                  onClick={() => handleConversationSelect(conversation)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Avatar>
                        <AvatarFallback>
                          {otherParticipant.first_name?.[0]}{otherParticipant.last_name?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">
                          {otherParticipant.first_name} {otherParticipant.last_name}
                        </p>
                        <p className="text-sm text-gray-500">
                          {conversation.last_message?.content || 'No messages yet'}
                        </p>
                        <p className="text-xs text-gray-400">
                          Chatting with: {otherParticipant.username}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-500">
                        {formatDistanceToNow(new Date(conversation.updated_at), { addSuffix: true })}
                      </p>
                      {conversation.unread_count > 0 && (
                        <span className="inline-block mt-1 px-2 py-1 text-xs font-medium text-white bg-primary rounded-full">
                          {conversation.unread_count}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </ScrollArea>
        </div>

        {/* Chat Area */}
        <div className={`w-full md:w-2/3 ${isMobile && !selectedConversation ? 'hidden' : 'block'}`}>
          {selectedConversation ? (
            <>
              <div className="p-4 border-b flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="md:hidden"
                    onClick={() => setSelectedConversation(null)}
                  >
                    <MoreHorizontal />
                  </Button>
                  <Avatar>
                    <AvatarFallback>
                      {getOtherParticipant(selectedConversation)?.first_name?.[0]}
                      {getOtherParticipant(selectedConversation)?.last_name?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">
                      {getOtherParticipant(selectedConversation)?.first_name}{' '}
                      {getOtherParticipant(selectedConversation)?.last_name}
                    </p>
                    <p className="text-sm text-gray-500">Online</p>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <Button variant="ghost" size="icon">
                    <Phone />
                  </Button>
                  <Button variant="ghost" size="icon">
                    <Video />
                  </Button>
                </div>
              </div>

              <ScrollArea className="h-[calc(100%-8rem)] p-4">
                {messages.map((message) => {
                  const isCurrentUser = message.sender.username === localStorage.getItem('username');
                  return (
                    <div
                      key={message.id}
                      className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} mb-4`}
                    >
                      <div
                        className={`max-w-[70%] rounded-lg p-3 ${
                          isCurrentUser ? 'bg-primary text-white' : 'bg-gray-100'
                        }`}
                      >
                        <p>{message.content}</p>
                        {message.attachments?.map((attachment) => (
                          <div key={attachment.id} className="mt-2">
                            <a
                              href={attachment.file}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm underline"
                            >
                              {attachment.file_name}
                            </a>
                          </div>
                        ))}
                        <p className="text-xs mt-1 opacity-70">
                          {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </ScrollArea>

              <div className="p-4 border-t">
                <div className="flex items-center space-x-2">
                  <Button variant="ghost" size="icon">
                    <label htmlFor="file-upload" className="cursor-pointer">
                      <Paperclip />
                    </label>
                    <input
                      id="file-upload"
                      type="file"
                      className="hidden"
                      onChange={handleFileUpload}
                    />
                  </Button>
                  <Textarea
                    placeholder="Type a message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage();
                      }
                    }}
                    className="flex-1"
                    rows={1}
                  />
                  <Button onClick={sendMessage}>
                    <Send />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <p className="text-gray-500 mb-4">Select a conversation or start a new one</p>
                <Button
                  variant="outline"
                  onClick={() => setShowNewConversation(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  New Conversation
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* New Conversation Modal */}
        {showNewConversation && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <h3 className="text-lg font-semibold mb-4">Start New Conversation</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Username</label>
                  <Input
                    placeholder="Enter username"
                    value={newConversationUser}
                    onChange={(e) => setNewConversationUser(e.target.value)}
                  />
                </div>
                <div className="flex justify-end space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowNewConversation(false)}
                  >
                    Cancel
                  </Button>
                  <Button onClick={startNewConversation}>
                    Start Conversation
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
