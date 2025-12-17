'use client';

import { useQuery } from '@apollo/client';
import { gql } from '@apollo/client';
import { useAuthStore } from '../../lib/store';
import Link from 'next/link';

const ORDERS_QUERY = gql`
  query Orders {
    orders {
      id
      total
      status
      createdAt
      items {
        quantity
        price
        product {
          id
          title
        }
      }
    }
  }
`;

export default function OrdersPage() {
  const { user } = useAuthStore();
  const { data, loading, error } = useQuery(ORDERS_QUERY, {
    skip: !user,
  });

  if (!user) {
    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-xl p-8 text-center max-w-md">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Требуется вход</h2>
            <p className="text-gray-600 mb-6">Войдите, чтобы просмотреть заказы.</p>
            <div className="flex gap-4 justify-center">
              <Link href="/login" className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-semibold transition-colors">
                Войти
              </Link>
              <Link href="/" className="inline-block border-2 border-gray-300 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-50 font-semibold transition-colors">
                ← Назад
              </Link>
            </div>
          </div>
        </div>
    );
  }

  if (user.role === 'ADMIN') {
    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-xl p-8 text-center max-w-md">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Доступ запрещен</h2>
            <p className="text-gray-600 mb-6">Администраторы не могут просматривать заказы.</p>
            <div className="flex gap-4 justify-center">
              <Link href="/admin" className="inline-block bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 font-semibold transition-colors">
                Админ-панель
              </Link>
              <Link href="/" className="inline-block border-2 border-gray-300 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-50 font-semibold transition-colors">
                ← На главную
              </Link>
            </div>
          </div>
        </div>
    );
  }

  if (loading) {
    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
            <p className="text-gray-600 text-lg">Загрузка заказов...</p>
          </div>
        </div>
    );
  }

  if (error) {
    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
          <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center max-w-md">
            <h2 className="text-2xl font-bold text-red-800 mb-4">Ошибка</h2>
            <p className="text-red-600">{error.message}</p>
          </div>
        </div>
    );
  }

  return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="container mx-auto px-4 py-8">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2">📦 Мои заказы</h1>
              <p className="text-gray-600">История ваших заказов</p>
            </div>
            <Link href="/" className="px-4 py-2 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-semibold transition-colors">
              ← Назад
            </Link>
          </div>

          {data?.orders?.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
                <div className="text-6xl mb-4">📦</div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Заказов пока нет</h2>
                <p className="text-gray-600 mb-6">Начните покупки, чтобы увидеть заказы здесь!</p>
                <Link href="/" className="inline-block bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-lg hover:from-blue-700 hover:to-purple-700 font-semibold transition-all">
                  Начать покупки
                </Link>
              </div>
          ) : (
              <div className="space-y-6">
                {data?.orders?.map((order: any) => (
                    <div key={order.id} className="bg-white rounded-xl shadow-lg p-6 border border-gray-200 hover:shadow-xl transition-shadow">
                      <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-200">
                        <div>
                          <h3 className="text-lg font-semibold text-gray-700">Номер заказа</h3>
                          <p className="text-2xl font-bold text-gray-900">#{order.id.slice(-8).toUpperCase()}</p>
                        </div>
                        <div className="text-right">
                    <span className={`inline-block px-4 py-2 rounded-full text-sm font-semibold ${
                        order.status === 'PAID'
                            ? 'bg-green-100 text-green-800'
                            : order.status === 'PENDING'
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-gray-100 text-gray-800'
                    }`}>
                      {order.status === 'PAID' ? 'ОПЛАЧЕН' : order.status === 'PENDING' ? 'ОЖИДАНИЕ' : order.status === 'SHIPPED' ? 'ОТПРАВЛЕН' : 'ОТМЕНЕН'}
                    </span>
                          <p className="text-sm text-gray-500 mt-2">
                            {new Date(order.createdAt).toLocaleDateString('ru-RU', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-3 mb-6">
                        {order.items.map((item: any, idx: number) => (
                            <div key={idx} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                              <div className="flex-1">
                                <p className="font-semibold text-gray-900">{item.product.title}</p>
                                <p className="text-sm text-gray-600">Количество: {item.quantity} × ${item.price.toFixed(2)}</p>
                              </div>
                              <p className="text-lg font-bold text-gray-900">
                                ${(item.price * item.quantity).toFixed(2)}
                              </p>
                            </div>
                        ))}
                      </div>

                      <div className="pt-4 border-t-2 border-gray-200">
                        <div className="flex justify-between items-center">
                          <span className="text-xl font-semibold text-gray-700">Итого</span>
                          <span className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                      ${order.total.toFixed(2)}
                    </span>
                        </div>
                      </div>
                    </div>
                ))}
              </div>
          )}
        </div>
      </div>
  );
}
