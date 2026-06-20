'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { io, Socket } from 'socket.io-client';
import { MessageSquare, Send, Search, Circle, Loader2, WifiOff, Plus, X } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { cn, matchesSearchText } from '@/lib/utils';

interface ChatUser {
  id: string;
  email: string;
  role?: string;
  firstName?: string;
  lastName?: string;
  avatarUrl?: string;
  displayName?: string;
  organizationName?: string;
}

interface Participant {
  userId: string;
  user: ChatUser;
}

interface ChatMsg {
  id: string;
  chatId: string;
  senderId: string;
  content: string;
  type: string;
  createdAt: string;
  clientMessageId?: string;
  pending?: boolean;
  failed?: boolean;
}

interface Conversation {
  id: string;
  participants: Participant[];
  messages: ChatMsg[];
  updatedAt: string;
  lastMessage?: string;
  unreadCount?: number;
}

function getWsBaseUrl() {
  if (process.env.NEXT_PUBLIC_WS_URL) {
    return process.env.NEXT_PUBLIC_WS_URL.replace(/\/$/, '');
  }

  const apiBase = process.env.NEXT_PUBLIC_API_URL;
  if (apiBase) {
    return apiBase.replace(/\/api\/v1\/?$/, '').replace(/\/$/, '');
  }

  if (typeof window !== 'undefined') {
    return window.location.origin;
  }

  return 'http://localhost:4000';
}

function getConversationStorageKey(userId: string) {
  return `ia-active-conversation:${userId}`;
}

function getOtherUser(conv: Conversation, myId: string): ChatUser | undefined {
  return conv.participants.find((p) => p.userId !== myId)?.user;
}

function displayName(user?: ChatUser) {
  if (!user) return 'User';
  if (user.displayName) return user.displayName;
  const full = [user.firstName, user.lastName].filter(Boolean).join(' ');
  return full || user.email?.split('@')[0] || 'User';
}

function initials(name: string) {
  return name.split(' ').map((part) => part[0] ?? '').join('').toUpperCase().slice(0, 2);
}

function fmtConvTime(iso?: string) {
  if (!iso) return '';
  const date = new Date(iso);
  const diff = Date.now() - date.getTime();
  if (diff < 3600000) return `${Math.max(1, Math.floor(diff / 60000))}m ago`;
  if (diff < 86400000) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function fmtMsgTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function normalizeConversation(res: any): Conversation {
  return {
    ...res,
    lastMessage: res?.lastMessage ?? res?.messages?.[0]?.content ?? '',
    unreadCount: Number(res?.unreadCount ?? 0),
  };
}

function getResponseArray<T>(payload: any): T[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
}

export function MessagesClient() {
  const searchParams = useSearchParams();
  const participantId = searchParams.get('participantId');
  const { user, accessToken, hasHydrated } = useAuthStore();
  const localAccessToken =
    typeof window !== 'undefined' ? window.localStorage.getItem('access_token') : null;
  const resolvedAccessToken = accessToken || localAccessToken;

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [msgLoading, setMsgLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);
  const [peopleOpen, setPeopleOpen] = useState(false);
  const [peopleQuery, setPeopleQuery] = useState('');
  const [creatingConversation, setCreatingConversation] = useState(false);
  const [unreadTotal, setUnreadTotal] = useState(0);
  const [targetUser, setTargetUser] = useState<ChatUser | null>(null);
  const [conversationsError, setConversationsError] = useState('');
  const [messagesError, setMessagesError] = useState('');

  const socketRef = useRef<Socket | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeIdRef = useRef<string | null>(null);
  const messagesRef = useRef<ChatMsg[]>([]);
  const participantIdHandledRef = useRef<string | null>(null);
  const messageRequestRef = useRef(0);
  const lastJoinedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const { data: meResponse } = useQuery({
    queryKey: ['chat-current-user'],
    queryFn: () => apiClient.get('/auth/me'),
    enabled: hasHydrated && !!resolvedAccessToken && !user,
    staleTime: 60 * 1000,
  });

  const currentUser = (meResponse as any)?.data ?? meResponse ?? user ?? null;
  const myId = currentUser?.id ?? '';

  const { data: peopleResults = [], isFetching: peopleLoading, isError: peopleError, refetch: refetchPeople } = useQuery({
    queryKey: ['chat-user-search', peopleQuery],
    queryFn: async () => {
      const res: any = await apiClient.get(`/chat/users?q=${encodeURIComponent(peopleQuery)}`);
      return getResponseArray<ChatUser>(res);
    },
    enabled: hasHydrated && !!resolvedAccessToken && peopleOpen,
    staleTime: 30 * 1000,
  });

  const { data: preselectedUser } = useQuery({
    queryKey: ['chat-target-user', participantId],
    queryFn: async () => {
      if (!participantId) return null;
      const res: any = await apiClient.get(`/chat/users/${participantId}`);
      return (res?.data ?? res) as ChatUser;
    },
    enabled: hasHydrated && !!resolvedAccessToken && !!participantId,
    staleTime: 30 * 1000,
  });

  const upsertConversation = useCallback((conversation: Conversation) => {
    setConversations((prev) => {
      const next = prev.some((item) => item.id === conversation.id)
        ? prev.map((item) => item.id === conversation.id ? conversation : item)
        : [conversation, ...prev];

      return [...next].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    });
  }, []);

  const loadConversationMessages = useCallback(async (conversationId: string, preserveExisting = false) => {
    setMsgLoading(true);
    if (!preserveExisting) {
      setMessages([]);
      setOtherTyping(false);
      setMessagesError('');
    }
    const requestId = ++messageRequestRef.current;

    try {
      const res: any = await apiClient.get(`/chat/conversations/${conversationId}/messages?limit=50`);
      if (messageRequestRef.current !== requestId) return;
      const data = res?.data ?? res ?? {};
      setMessages(data.messages ?? []);
    } catch (error: any) {
      if (messageRequestRef.current !== requestId) return;
      if (!preserveExisting) {
        setMessages([]);
      }
      setMessagesError(error?.response?.data?.message ?? 'Unable to load messages right now.');
    } finally {
      if (messageRequestRef.current === requestId) {
        setMsgLoading(false);
      }
    }
  }, []);

  const replacePendingMessage = useCallback((clientMessageId: string, nextMessage: Partial<ChatMsg>) => {
    setMessages((prev) =>
      prev.map((message) =>
        message.clientMessageId === clientMessageId
          ? { ...message, ...nextMessage, pending: false, failed: false }
          : message
      )
    );
  }, []);

  const markMessageFailed = useCallback((clientMessageId: string) => {
    setMessages((prev) =>
      prev.map((message) =>
        message.clientMessageId === clientMessageId
          ? { ...message, pending: false, failed: true }
          : message
      )
    );
  }, []);

  const sendMessageViaApi = useCallback(async (
    conversationId: string,
    content: string,
    clientMessageId: string
  ) => {
    const res: any = await apiClient.post(`/chat/conversations/${conversationId}/messages`, {
      content,
      type: 'TEXT',
    });
    const message = res?.data ?? res;
    replacePendingMessage(clientMessageId, {
      ...message,
      clientMessageId,
    });
  }, [replacePendingMessage]);

  const emitJoinConversation = useCallback((conversationId: string | null) => {
    const socket = socketRef.current;
    if (!socket?.connected || !conversationId) return;

    const joinKey = `${socket.id ?? 'unknown'}:${conversationId}`;
    if (lastJoinedKeyRef.current === joinKey) return;

    socket.emit('join_conversation', { conversationId });
    lastJoinedKeyRef.current = joinKey;
  }, []);

  const startConversation = useCallback(async (targetUserId: string) => {
    if (!targetUserId) return;
    setCreatingConversation(true);
    try {
      const res: any = await apiClient.post('/chat/conversations', { participantId: targetUserId });
      const conversation = normalizeConversation(res?.data ?? res);
      upsertConversation(conversation);
      setActiveId(conversation.id);
      setPeopleOpen(false);
      setPeopleQuery('');
      setTargetUser(null);
    } finally {
      setCreatingConversation(false);
    }
  }, [upsertConversation]);

  useEffect(() => {
    if (!hasHydrated || !resolvedAccessToken) return;
    setLoading(true);
    setConversationsError('');
    apiClient.get('/chat/conversations')
      .then((res: any) => {
        const list: Conversation[] = getResponseArray<any>(res)
          .map(normalizeConversation);
        setConversations(list);
        const storedConversationId =
          typeof window !== 'undefined' && myId
            ? localStorage.getItem(getConversationStorageKey(myId))
            : null;
        const preferredConversation = storedConversationId
          ? list.find((conversation) => conversation.id === storedConversationId)
          : null;

        if (preferredConversation) {
          setActiveId(preferredConversation.id);
        } else if (list.length > 0) {
          setActiveId((current) => current ?? list[0].id);
        }
      })
      .catch((error: any) => {
        setConversations([]);
        setConversationsError(error?.response?.data?.message ?? 'Unable to load conversations right now.');
      })
      .finally(() => setLoading(false));
  }, [hasHydrated, resolvedAccessToken, myId]);

  useEffect(() => {
    if (!participantId || !resolvedAccessToken || loading || participantIdHandledRef.current === participantId) return;

    const existingConversation = conversations.find((conversation) =>
      conversation.participants.some((participant) => participant.userId === participantId)
    );

    participantIdHandledRef.current = participantId;

    if (existingConversation) {
      setActiveId(existingConversation.id);
      setPeopleOpen(false);
      setTargetUser(null);
      return;
    }

    setPeopleOpen(true);
    if (preselectedUser) {
      setTargetUser(preselectedUser);
      setPeopleQuery(displayName(preselectedUser));
    }
  }, [participantId, resolvedAccessToken, loading, conversations, preselectedUser]);

  useEffect(() => {
    if (participantId && preselectedUser && peopleOpen) {
      setTargetUser(preselectedUser);
      setPeopleQuery((current) => current || displayName(preselectedUser));
    }
  }, [participantId, preselectedUser, peopleOpen]);

  useEffect(() => {
    if (peopleOpen) {
      refetchPeople();
    }
  }, [peopleOpen, refetchPeople]);

  useEffect(() => {
    if (!resolvedAccessToken) return;
    const socket = io(`${getWsBaseUrl()}/chat`, {
      auth: { token: resolvedAccessToken },
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      lastJoinedKeyRef.current = null;
      setConnected(true);
      emitJoinConversation(activeIdRef.current);
      if (activeIdRef.current) {
        void loadConversationMessages(activeIdRef.current, true);
      }
    });
    socket.on('disconnect', () => {
      lastJoinedKeyRef.current = null;
      setConnected(false);
    });
    socket.on('connect_error', () => {
      lastJoinedKeyRef.current = null;
      setConnected(false);
    });

    socket.on('new_message', (msg: ChatMsg) => {
      if (msg.chatId === activeIdRef.current) {
        setMessages((prev) => {
          const existingIndex = prev.findIndex(
            (item) =>
              item.id === msg.id ||
              (!!msg.clientMessageId && item.clientMessageId === msg.clientMessageId)
          );

          if (existingIndex === -1) {
            return [...prev, msg];
          }

          const next = [...prev];
          next[existingIndex] = {
            ...next[existingIndex],
            ...msg,
            pending: false,
            failed: false,
          };
          return next;
        });
      }

      setConversations((prev) =>
        prev
          .map((conv) => conv.id === msg.chatId
            ? { ...conv, lastMessage: msg.content, updatedAt: msg.createdAt }
            : conv)
          .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      );
    });

    socket.on('conversation_updated', (conversation: Conversation) => {
      const normalized = normalizeConversation(conversation);
      upsertConversation(normalized);
      setActiveId((current) => current ?? normalized.id);
    });

    socket.on('chat_unread_count', ({ count }: { count: number }) => {
      setUnreadTotal(count ?? 0);
    });

    socket.on('user_typing', ({ isTyping }: { userId: string; isTyping: boolean }) => {
      setOtherTyping(isTyping);
    });

    socketRef.current = socket;
    return () => {
      socket.disconnect();
      socketRef.current = null;
      lastJoinedKeyRef.current = null;
    };
  }, [emitJoinConversation, loadConversationMessages, resolvedAccessToken, upsertConversation]);

  useEffect(() => {
    if (!activeId) return;
    if (typeof window !== 'undefined' && myId) {
      localStorage.setItem(getConversationStorageKey(myId), activeId);
    }
    emitJoinConversation(activeId);
    void loadConversationMessages(activeId);
    setConversations((prev) =>
      prev.map((conversation) =>
        conversation.id === activeId ? { ...conversation, unreadCount: 0 } : conversation
      )
    );
  }, [activeId, emitJoinConversation, loadConversationMessages, myId]);

  useEffect(() => {
    if (!resolvedAccessToken) return;

    const interval = setInterval(() => {
      apiClient.get('/chat/conversations')
        .then((res: any) => {
          const list: Conversation[] = getResponseArray<any>(res).map(normalizeConversation);
          setConversations((prev) => {
            const activeConversationId = activeIdRef.current;
            const previousMap = new Map(prev.map((conversation) => [conversation.id, conversation]));
            return list.map((conversation) => {
              if (conversation.id !== activeConversationId) return conversation;
              const previousConversation = previousMap.get(conversation.id);
              if (!previousConversation) return conversation;
              return {
                ...conversation,
                unreadCount: 0,
              };
            });
          });
        })
        .catch(() => undefined);

      if (activeIdRef.current) {
        void loadConversationMessages(activeIdRef.current, true);
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [loadConversationMessages, resolvedAccessToken]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, otherTyping]);

  const handleSend = useCallback(() => {
    if (!draft.trim() || !activeId) return;
    const socket = socketRef.current;
    const trimmedDraft = draft.trim();
    const clientMessageId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const optimisticMessage: ChatMsg = {
      id: clientMessageId,
      chatId: activeId,
      senderId: myId,
      content: trimmedDraft,
      type: 'TEXT',
      createdAt: new Date().toISOString(),
      clientMessageId,
      pending: true,
      failed: false,
    };

    setMessages((prev) => [...prev, optimisticMessage]);
    setConversations((prev) =>
      prev
        .map((conversation) =>
          conversation.id === activeId
            ? {
                ...conversation,
                lastMessage: trimmedDraft,
                updatedAt: optimisticMessage.createdAt,
              }
            : conversation
        )
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    );

    setDraft('');

    if (!socket?.connected) {
      void sendMessageViaApi(activeId, trimmedDraft, clientMessageId).catch(() => {
        markMessageFailed(clientMessageId);
      });
      return;
    }

    socket.timeout(8000).emit(
      'send_message',
      { conversationId: activeId, content: trimmedDraft, type: 'TEXT', clientMessageId },
      (error: Error | null, response?: ChatMsg) => {
        if (error) {
          const currentPending = messagesRef.current.find(
            (message) => message.clientMessageId === clientMessageId && message.pending
          );
          if (!currentPending) return;

          void sendMessageViaApi(activeId, trimmedDraft, clientMessageId).catch(() => {
            markMessageFailed(clientMessageId);
          });
          return;
        }

        if (!response) return;

        replacePendingMessage(clientMessageId, response);
      }
    );

    socket.emit('typing', { conversationId: activeId, isTyping: false });
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
  }, [activeId, draft, markMessageFailed, myId, replacePendingMessage, sendMessageViaApi]);

  const handleTypingChange = useCallback((value: string) => {
    setDraft(value);
    if (!activeId || !socketRef.current?.connected) return;
    socketRef.current.emit('typing', { conversationId: activeId, isTyping: value.length > 0 });
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    if (value.length > 0) {
      typingTimerRef.current = setTimeout(() => {
        socketRef.current?.emit('typing', { conversationId: activeId, isTyping: false });
      }, 2000);
    }
  }, [activeId]);

  const activeConversation = conversations.find((conv) => conv.id === activeId);
  const otherUser = activeConversation ? getOtherUser(activeConversation, myId) : undefined;
  const otherName = displayName(otherUser);

  const filteredConversations = useMemo(() => {
    return conversations.filter((conv) => {
      const other = getOtherUser(conv, myId);
      return matchesSearchText(
        [
          displayName(other),
          other?.email,
          other?.organizationName,
          conv.lastMessage,
        ].filter(Boolean).join(' '),
        search
      );
    });
  }, [conversations, myId, search]);

  useEffect(() => {
    setUnreadTotal(conversations.reduce((sum, conversation) => sum + (conversation.unreadCount ?? 0), 0));
  }, [conversations]);

  return (
    <div className="h-[calc(100vh-120px)] flex gap-4">
      <AnimatePresence>
        {peopleOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
            onClick={() => setPeopleOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.96, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 12 }}
              className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-surface-100">
                <div>
                  <div className="text-sm font-bold text-navy-800">New Conversation</div>
                  <div className="text-xs text-surface-500 mt-0.5">Search by name or email</div>
                </div>
                <button onClick={() => setPeopleOpen(false)} className="p-1.5 rounded-lg hover:bg-surface-100">
                  <X className="w-4 h-4 text-surface-400" />
                </button>
              </div>
              <div className="p-4 border-b border-surface-100">
                <div className="flex items-center gap-2 bg-surface-50 border border-surface-200 rounded-lg px-3 py-2">
                  <Search className="w-4 h-4 text-surface-400" />
                  <input
                    className="flex-1 bg-transparent text-sm outline-none placeholder:text-surface-400"
                    placeholder="Search users..."
                    value={peopleQuery}
                    onChange={(e) => setPeopleQuery(e.target.value)}
                  />
                </div>
              </div>
              <div className="max-h-[420px] overflow-y-auto divide-y divide-surface-50">
                {targetUser && (
                  <button
                    onClick={() => startConversation(targetUser.id)}
                    disabled={creatingConversation}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left bg-navy-50 hover:bg-navy-100 transition-colors disabled:opacity-50"
                  >
                    {targetUser.avatarUrl ? (
                      <img src={targetUser.avatarUrl} alt={displayName(targetUser)} className="w-10 h-10 rounded-full object-cover shrink-0" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-navy-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {initials(displayName(targetUser))}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-navy-800 truncate">{displayName(targetUser)}</div>
                      <div className="text-xs text-surface-500 truncate">{targetUser.email}</div>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-navy-700 border border-navy-200">
                      Start chat
                    </span>
                  </button>
                )}
                {peopleLoading ? (
                  <div className="p-6 flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin text-surface-400" /></div>
                ) : peopleError ? (
                  <div className="p-6 text-center text-sm text-red-500">Unable to load users right now.</div>
                ) : peopleResults.length === 0 ? (
                  <div className="p-6 text-center text-sm text-surface-400">No active users available.</div>
                ) : (
                  peopleResults.map((person: ChatUser) => {
                    const name = displayName(person);
                    return (
                      <button
                        key={person.id}
                        onClick={() => startConversation(person.id)}
                        disabled={creatingConversation}
                        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-surface-50 transition-colors disabled:opacity-50"
                      >
                        {person.avatarUrl ? (
                          <img src={person.avatarUrl} alt={name} className="w-10 h-10 rounded-full object-cover shrink-0" />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-navy-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                            {initials(name)}
                          </div>
                        )}
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-navy-800 truncate">{name}</div>
                            <div className="text-xs text-surface-500 truncate">
                              {person.organizationName ? `${person.organizationName} - ${person.email}` : person.email}
                            </div>
                          </div>
                        {person.role && (
                          <span className="ml-auto text-[10px] font-semibold px-2 py-0.5 rounded-full bg-surface-100 text-surface-600">
                            {person.role}
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-72 shrink-0 ia-card flex flex-col overflow-hidden">
        <div className="p-3 border-b border-surface-100 space-y-3">
          <button onClick={() => setPeopleOpen(true)} className="btn-primary w-full flex items-center justify-center gap-2 text-sm py-2">
            <Plus className="w-4 h-4" />
            New Chat
          </button>
          <div className="flex items-center justify-between text-xs text-surface-500 px-1">
            <span>Total conversations: {conversations.length}</span>
            <span>Unread: {unreadTotal}</span>
          </div>
          <div className="flex items-center gap-2 bg-surface-50 border border-surface-200 rounded-lg px-3 py-2">
            <Search className="w-3.5 h-3.5 text-surface-400" />
            <input
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-surface-400"
              placeholder="Search conversations..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-surface-50">
          {loading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="w-5 h-5 animate-spin text-surface-400" />
            </div>
          ) : conversationsError ? (
            <div className="flex flex-col items-center justify-center p-8 text-center">
              <MessageSquare className="w-8 h-8 text-surface-300 mb-2" />
              <p className="text-xs text-red-500">{conversationsError}</p>
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 text-center">
              <MessageSquare className="w-8 h-8 text-surface-300 mb-2" />
              <p className="text-xs text-surface-500">No conversations yet</p>
            </div>
          ) : (
            filteredConversations.map((conversation) => {
              const other = getOtherUser(conversation, myId);
              const name = displayName(other);
              const lastMessage = conversation.lastMessage ?? conversation.messages?.[0]?.content ?? '';
              return (
                <button
                  key={conversation.id}
                  onClick={() => setActiveId(conversation.id)}
                  className={cn(
                    'w-full flex items-start gap-3 p-3 hover:bg-surface-50 transition-colors text-left',
                    activeId === conversation.id && 'bg-surface-100'
                  )}
                >
                  {other?.avatarUrl ? (
                    <img src={other.avatarUrl} className="w-9 h-9 rounded-full object-cover shrink-0" alt={name} />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-navy-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {initials(name)}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-sm font-semibold text-navy-800 truncate">{name}</span>
                      <span className="text-xs text-surface-400 shrink-0">{fmtConvTime(conversation.updatedAt)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-xs text-surface-500 truncate flex-1">{lastMessage || 'Start a conversation'}</div>
                      {(conversation.unreadCount ?? 0) > 0 && (
                        <span className="shrink-0 min-w-[18px] h-[18px] rounded-full bg-crimson-500 text-white text-[10px] font-bold flex items-center justify-center px-1">
                          {conversation.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="flex-1 ia-card flex flex-col overflow-hidden">
        {!activeConversation ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <MessageSquare className="w-12 h-12 text-surface-300 mb-3" />
            <p className="text-sm font-medium text-navy-800">Select a conversation</p>
            <p className="text-xs text-surface-500 mt-1">Choose from the left or start a new chat.</p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 p-4 border-b border-surface-100">
              <div className="relative">
                {otherUser?.avatarUrl ? (
                  <img src={otherUser.avatarUrl} className="w-9 h-9 rounded-full object-cover" alt={otherName} />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-navy-700 text-white text-xs font-bold flex items-center justify-center">
                    {initials(otherName)}
                  </div>
                )}
                {connected && <Circle className="w-2.5 h-2.5 fill-green-500 text-green-500 absolute -bottom-0 -right-0" />}
              </div>
              <div className="flex-1">
                <div className="text-sm font-bold text-navy-800">{otherName}</div>
                <div className="text-xs text-surface-500">
                  {otherTyping ? <span className="text-green-600 animate-pulse">typing...</span> : connected ? 'Online' : 'Offline'}
                </div>
              </div>
              {!connected && <WifiOff className="w-4 h-4 text-surface-400" />}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {msgLoading ? (
                <div className="flex items-center justify-center h-full">
                  <Loader2 className="w-5 h-5 animate-spin text-surface-400" />
                </div>
              ) : messagesError ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <MessageSquare className="w-10 h-10 text-surface-300 mb-3" />
                  <p className="text-sm text-red-500">{messagesError}</p>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <MessageSquare className="w-10 h-10 text-surface-300 mb-3" />
                  <p className="text-sm text-surface-500">No messages yet. Start the conversation!</p>
                </div>
              ) : (
                messages.map((message) => {
                  const isMine = message.senderId === myId;
                  return (
                    <div key={message.id} className={cn('flex', isMine ? 'justify-end' : 'justify-start')}>
                      <div className={cn(
                        'max-w-[70%] rounded-2xl px-4 py-2.5 text-sm',
                        isMine ? 'bg-navy-800 text-white rounded-br-sm' : 'bg-surface-100 text-navy-800 rounded-bl-sm'
                      )}>
                        <p>{message.content}</p>
                        <p className={cn('text-[10px] mt-1 flex items-center gap-2', isMine ? 'text-white/50' : 'text-surface-400')}>
                          <span>{fmtMsgTime(message.createdAt)}</span>
                          {message.pending && <span>Sending...</span>}
                          {message.failed && <span className={isMine ? 'text-red-200' : 'text-red-500'}>Failed</span>}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              {otherTyping && (
                <div className="flex justify-start">
                  <div className="bg-surface-100 rounded-2xl rounded-bl-sm px-4 py-3">
                    <div className="flex gap-1 items-center">
                      <span className="w-1.5 h-1.5 rounded-full bg-surface-400 animate-bounce [animation-delay:0ms]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-surface-400 animate-bounce [animation-delay:150ms]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-surface-400 animate-bounce [animation-delay:300ms]" />
                    </div>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            <div className="p-3 border-t border-surface-100">
              <div className="flex items-center gap-2">
                <input
                  className="flex-1 bg-surface-50 border border-surface-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-navy-400 transition-colors placeholder:text-surface-400 disabled:opacity-50"
                  placeholder={connected ? 'Type a message...' : 'Type a message... Sending will continue while chat reconnects.'}
                  value={draft}
                  onChange={(e) => handleTypingChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && draft.trim()) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  disabled={!activeId}
                />
                <button
                  onClick={handleSend}
                  disabled={!draft.trim() || !activeId}
                  className={cn(
                    'w-9 h-9 rounded-xl flex items-center justify-center transition-colors',
                    draft.trim() && activeId ? 'bg-navy-800 text-white hover:bg-navy-700' : 'bg-surface-100 text-surface-400 cursor-not-allowed'
                  )}
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
