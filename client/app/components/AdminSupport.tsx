'use client';

import { useQuery, useMutation, useSubscription } from '@apollo/client';
import { gql } from '@apollo/client';
import { useAuthStore } from '../../lib/store';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';

const USERS_QUERY = gql`
  query Users {
    users {
      id
      name
      email
      role
    }
  }
`;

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

const MESSAGE_ADDED_SUBSCRIPTION = gql`
  subscription MessageAdded($withUserId: ID!) {
    messageAdded(withUserId: $withUserId) {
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

export function AdminSupport() {
  const { user } = useAuthStore();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [messageContent, setMessageContent] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: usersData } = useQuery(USERS_QUERY, {
    skip: !user || user.role !== 'ADMIN',
  });

  const { data, loading, refetch } = useQuery(MESSAGES_QUERY, {
    variables: { withUserId: selectedUserId || '' },
    skip: !selectedUserId || !user,
  });

  const { data: subscriptionData } = useSubscription(MESSAGE_ADDED_SUBSCRIPTION, {
    variables: { withUserId: selectedUserId || '' },
    skip: !selectedUserId || !user,
  });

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

  const customers = usersData?.users?.filter((u: any) => u.role === 'CUSTOMER') || [];

  // Combine messages from query and subscription, avoiding duplicates
  const allMessages = data?.messages || [];
  const subscriptionMessage = subscriptionData?.messageAdded;
  const messages = subscriptionMessage && !allMessages.find((m: any) => m.id === subscriptionMessage.id)
    ? [...allMessages, subscriptionMessage]
    : allMessages;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!messageContent.trim() || !selectedUserId) return;
    try {
      await sendMessage({
        variables: {
          input: {
            toUserId: selectedUserId,
            content: messageContent.trim(),
          },
        },
      });
    } catch (error) {
      // Error is handled by onError in useMutation
    }
  };

  const selectedCustomer = customers.find((c: any) => c.id === selectedUserId);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">💬 Чат поддержки (Админ)</h1>
            <p className="text-gray-600">Общайтесь с клиентами и оказывайте поддержку</p>
          </div>
          <Link href="/" className="px-4 py-2 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-semibold transition-colors">
            ← Назад
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">👥 Клиенты</h2>
            <div className="space-y-2">
              {customers.length === 0 ? (
                <p className="text-gray-500 text-sm">Клиентов пока нет</p>
              ) : (
                customers.map((customer: any) => (
                  <button
                    key={customer.id}
                    onClick={() => setSelectedUserId(customer.id)}
                    className={`w-full rounded-lg p-3 text-left transition-all ${
                      selectedUserId === customer.id
                        ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-md'
                        : 'bg-gray-50 hover:bg-gray-100 text-gray-900'
                    }`}
                  >
                    <p className="font-semibold">{customer.name}</p>
                    <p className={`text-xs ${selectedUserId === customer.id ? 'text-blue-100' : 'text-gray-500'}`}>
                      {customer.email}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-3">
            {selectedUserId ? (
              <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden flex flex-col" style={{ height: '600px' }}>
                <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-4">
                  <h2 className="text-xl font-bold">{selectedCustomer?.name || 'Клиент'}</h2>
                  <p className="text-sm opacity-90">{selectedCustomer?.email}</p>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
                  {loading ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mb-2"></div>
                        <p className="text-gray-600">Загрузка сообщений...</p>
                      </div>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center text-gray-500">
                        <p className="text-2xl mb-2">💬</p>
                        <p className="font-semibold">Сообщений пока нет</p>
                        <p className="text-sm">Начните разговор!</p>
                      </div>
                    </div>
                  ) : (
                    messages.map((msg: any) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.from.id === user?.id ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-md rounded-2xl px-4 py-3 shadow-md ${
                            msg.from.id === user?.id
                              ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                              : 'bg-white text-gray-900 border border-gray-200'
                          }`}
                        >
                          <p className={`text-xs font-semibold mb-1 ${
                            msg.from.id === user?.id ? 'text-blue-100' : 'text-gray-500'
                          }`}>
                            {msg.from.name} {msg.from.role === 'ADMIN' && '👑'}
                          </p>
                          <p className="text-sm">{msg.content}</p>
                          <p className={`text-xs mt-1 ${
                            msg.from.id === user?.id ? 'text-blue-100' : 'text-gray-400'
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
                  {sendError && (
                    <div className="mb-2 p-2 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
                      ❌ Ошибка отправки сообщения
                    </div>
                  )}
                  <div className="flex gap-3">
                    <input
                      type="text"
                      value={messageContent}
                      onChange={(e) => setMessageContent(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                      placeholder="Введите сообщение..."
                      className="flex-1 rounded-lg border-2 border-gray-200 px-4 py-3 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200"
                    />
                    <button
                      onClick={handleSend}
                      disabled={!messageContent.trim()}
                      className="bg-gradient-to-r from-purple-600 to-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:from-purple-700 hover:to-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all transform hover:scale-105 active:scale-95"
                    >
                      Отправить
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-lg p-12 text-center border border-gray-200">
                <div className="text-6xl mb-4">💬</div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Выберите клиента</h2>
                <p className="text-gray-600">Выберите клиента из списка, чтобы начать общение</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
