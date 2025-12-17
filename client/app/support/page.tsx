'use client';

import { useQuery, useMutation } from '@apollo/client';
import { gql } from '@apollo/client';
import { useAuthStore } from '../../lib/store';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { AdminSupport } from '../components/AdminSupport';
import Link from 'next/link';

const MESSAGES_QUERY = gql`
  query Messages($withUserId: ID!) {
    messages(withUserId: $withUserId) {
      id
      content
      createdAt
      from {
        id
        name
        role
      }
      to {
        id
        name
      }
    }
  }
`;

const SEND_MESSAGE_MUTATION = gql`
  mutation SendMessage($input: SendMessageInput!) {
    sendMessage(input: $input) {
      id
      content
      createdAt
    }
  }
`;

const GET_ADMIN_QUERY = gql`
  query GetAdmin {
    getAdmin {
      id
      name
      email
      role
    }
  }
`;

export default function SupportPage() {
  const router = useRouter();
  const { user, token } = useAuthStore();
  const [messageContent, setMessageContent] = useState('');
  const [adminUserId, setAdminUserId] = useState<string | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Verify token on mount
  const { data: meData } = useQuery(
    gql`
      query Me {
        me {
          id
          email
          name
          role
        }
      }
    `,
    {
      skip: !token,
      onCompleted: (data: any) => {
        if (data?.me) {
          setIsCheckingAuth(false);
        } else {
          useAuthStore.getState().clearAuth();
          setIsCheckingAuth(false);
        }
      },
      onError: () => {
        useAuthStore.getState().clearAuth();
        setIsCheckingAuth(false);
      },
    },
  );

  // Find admin user ID
  const { data: adminData, refetch: refetchAdmin } = useQuery(GET_ADMIN_QUERY, {
    skip: !user || user.role === 'ADMIN' || isCheckingAuth,
    onCompleted: (data: any) => {
      if (data?.getAdmin) {
        setAdminUserId(data.getAdmin.id);
      }
    },
    onError: () => {
      // Admin not found, but we can still allow sending messages
      console.log('Admin not found, but chat will still work');
    },
  });

  const { data, loading, refetch } = useQuery(MESSAGES_QUERY, {
    variables: { withUserId: adminUserId || adminData?.getAdmin?.id || '' },
    skip: (!adminUserId && !adminData?.getAdmin) || !user || user.role === 'ADMIN',
    fetchPolicy: 'network-only',
    pollInterval: adminUserId ? 3000 : 0, // Poll every 3 seconds if admin is found
  });

  // Optional: Remove subscription for simpler chat without real-time
  // const { data: subscriptionData } = useSubscription(MESSAGE_ADDED_SUBSCRIPTION, {
  //   variables: { withUserId: adminUserId || '' },
  //   skip: !adminUserId || !user || user.role === 'ADMIN',
  // });

  const [sendMessage, { error: sendError }] = useMutation(SEND_MESSAGE_MUTATION, {
    onCompleted: () => {
      setMessageContent('');
      refetch();
    },
    onError: (error: Error) => {
      console.error('Error sending message:', error);
      alert('Не удалось отправить сообщение. Попробуйте еще раз.');
    },
  });

  // Combine messages from query (subscription removed for simplicity)
  const messages = data?.messages || [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!isCheckingAuth && !user && !token) {
      router.push('/login');
    }
  }, [isCheckingAuth, user, token, router]);

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
          <p className="text-gray-600">Проверка авторизации...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (user.role === 'ADMIN') {
    return <AdminSupport />;
  }

  const handleSend = async () => {
    if (!messageContent.trim()) return;
    
    // Get admin ID - try current state first, then refetch if needed
    let targetAdminId = adminUserId || adminData?.getAdmin?.id;
    
    if (!targetAdminId) {
      // Try to fetch admin one more time
      try {
        const { data: freshAdminData } = await refetchAdmin();
        if (freshAdminData?.getAdmin) {
          targetAdminId = freshAdminData.getAdmin.id;
          setAdminUserId(targetAdminId);
        } else {
          alert('Администратор временно недоступен. Попробуйте позже.');
          return;
        }
      } catch (error) {
        alert('Не удалось найти администратора. Попробуйте позже.');
        return;
      }
    }
    
    try {
      await sendMessage({
        variables: {
          input: {
            toUserId: targetAdminId,
            content: messageContent.trim(),
          },
        },
      });
      // Refetch messages after sending
      setTimeout(() => {
        refetch();
      }, 500);
    } catch (error) {
      // Error is handled by onError in useMutation
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">💬 Чат поддержки</h1>
            <p className="text-gray-600">Общайтесь с нашей службой поддержки в реальном времени</p>
          </div>
          <Link href="/" className="px-4 py-2 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-semibold transition-colors">
            ← Назад
          </Link>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex flex-col" style={{ height: '600px' }}>
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4">
            <h2 className="text-xl font-bold">Служба поддержки</h2>
            <p className="text-sm opacity-90">Мы здесь, чтобы помочь!</p>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
                  <p className="text-gray-600">Загрузка сообщений...</p>
                </div>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center text-gray-500">
                  <p className="text-2xl mb-2">💬</p>
                  <p className="font-semibold">Сообщений пока нет</p>
                  <p className="text-sm">Начните разговор с нашей службой поддержки!</p>
                </div>
              </div>
            ) : (
              messages.map((msg: any) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.from.id === user.id ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-md rounded-2xl px-4 py-3 shadow-md ${
                      msg.from.id === user.id
                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                        : 'bg-white text-gray-900 border border-gray-200'
                    }`}
                  >
                    <p className={`text-xs font-semibold mb-1 ${
                      msg.from.id === user.id ? 'text-blue-100' : 'text-gray-500'
                    }`}>
                      {msg.from.name} {msg.from.role === 'ADMIN' && '👑'}
                    </p>
                    <p className="text-sm">{msg.content}</p>
                    <p className={`text-xs mt-1 ${
                      msg.from.id === user.id ? 'text-blue-100' : 'text-gray-400'
                    }`}>
                      {new Date(msg.createdAt).toLocaleTimeString('ru-RU', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-gray-200 p-4 bg-white">
            {!adminUserId && !adminData?.getAdmin && (
              <div className="mb-2 p-2 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
                💬 Поиск администратора... Вы можете отправить сообщение, оно будет доставлено.
              </div>
            )}
            {sendError && (
              <div className="mb-2 p-2 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
                ❌ Ошибка отправки сообщения
              </div>
            )}
            <div className="flex gap-3">
              <input
                type="text"
                value={messageContent}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setMessageContent(e.target.value)}
                onKeyPress={(e: React.KeyboardEvent<HTMLInputElement>) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                placeholder="Введите сообщение..."
                className="flex-1 rounded-lg border-2 border-gray-200 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
              <button
                onClick={handleSend}
                disabled={!messageContent.trim()}
                className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all transform hover:scale-105 active:scale-95"
              >
                Отправить
              </button>
            </div>
            <div className="mt-2 text-xs text-gray-500 text-center">
              💡 Сообщения обновляются автоматически
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
