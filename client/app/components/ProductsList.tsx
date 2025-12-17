'use client';

import { useQuery } from '@apollo/client';
import { gql } from '@apollo/client';
import Link from 'next/link';
import { useAuthStore, useCartStore } from '../../lib/store';
import { useEffect } from 'react';

const PRODUCTS_QUERY = gql`
  query Products {
    products {
      id
      title
      description
      price
      stock
    }
  }
`;

export function ProductsList() {
  const { data, loading, error } = useQuery(PRODUCTS_QUERY);
  const { user } = useAuthStore();
  const { addItem, updateStock } = useCartStore();

  // Update stock in cart when products change
  useEffect(() => {
    if (data?.products) {
      data.products.forEach((product: any) => {
        updateStock(product.id, product.stock);
      });
    }
  }, [data?.products, updateStock]);

  return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        {/* Header */}
        <header className="bg-white shadow-sm border-b">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <Link href="/" className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                🛍️ Final Shop
              </Link>
              <nav className="flex items-center gap-4">
                {user ? (
                    <>
                      <Link href="/cart" className="px-4 py-2 text-gray-700 hover:text-blue-600 font-medium transition-colors">
                        🛒 Корзина
                      </Link>
                      {user.role !== 'ADMIN' && (
                          <Link href="/orders" className="px-4 py-2 text-gray-700 hover:text-blue-600 font-medium transition-colors">
                            📦 Заказы
                          </Link>
                      )}
                      {user.role === 'ADMIN' && (
                          <Link href="/admin" className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-medium transition-colors">
                            ⚙️ Админ
                          </Link>
                      )}
                      <Link href="/support" className="px-4 py-2 text-gray-700 hover:text-blue-600 font-medium transition-colors">
                        💬 Поддержка
                      </Link>
                      <Link href="/profile" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors">
                        👤 {user.name}
                      </Link>
                    </>
                ) : (
                    <>
                      <Link href="/login" className="px-4 py-2 text-gray-700 hover:text-blue-600 font-medium transition-colors">
                        Вход
                      </Link>
                      <Link href="/register" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors">
                        Регистрация
                      </Link>
                    </>
                )}
              </nav>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="container mx-auto px-4 py-8">
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Добро пожаловать в Final Shop</h1>
            <p className="text-gray-600 text-lg">Откройте для себя удивительные товары по отличным ценам</p>
          </div>

          {loading && (
              <div className="flex items-center justify-center py-20">
                <div className="text-center">
                  <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
                  <p className="text-gray-600 text-lg">Загрузка товаров...</p>
                </div>
              </div>
          )}

          {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-8">
                <h3 className="text-red-800 font-bold text-lg mb-2">Ошибка загрузки товаров</h3>
                <p className="text-red-600">{error.message}</p>
                <p className="mt-2 text-sm text-gray-600">
                  Убедитесь, что сервер запущен и база данных заполнена.
                </p>
              </div>
          )}

          {!loading && !error && (!data?.products || data.products.length === 0) && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-8 text-center">
                <p className="text-yellow-800 font-semibold text-lg mb-2">Товары отсутствуют</p>
                <p className="text-yellow-700 mb-4">Пожалуйста, заполните базу данных товарами.</p>
                <code className="bg-gray-800 text-white px-4 py-2 rounded text-sm">
                  docker-compose exec server npm run seed
                </code>
              </div>
          )}

          {!loading && !error && data?.products && data.products.length > 0 && (
              <>
                <div className="mb-6 flex items-center justify-between">
                  <p className="text-gray-600">
                    Показано <span className="font-semibold text-gray-900">{data.products.length}</span> товаров
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {data.products.map((product: any) => (
                      <div
                          key={product.id}
                          className="bg-white rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 overflow-hidden border border-gray-200 group"
                      >
                        <div className="p-6">
                          <div className="h-12 mb-4 flex items-center">
                            <h3 className="text-xl font-bold text-gray-900 line-clamp-2 group-hover:text-blue-600 transition-colors">
                              {product.title}
                            </h3>
                          </div>
                          <p className="text-gray-600 text-sm mb-4 line-clamp-3 min-h-[60px]">
                            {product.description}
                          </p>
                          <div className="flex items-center justify-between mb-4">
                      <span className="text-3xl font-bold text-blue-600">
                        ${product.price.toFixed(2)}
                      </span>
                            <span className={`text-sm px-3 py-1 rounded-full ${
                                product.stock > 10
                                    ? 'bg-green-100 text-green-800'
                                    : product.stock > 0
                                        ? 'bg-yellow-100 text-yellow-800'
                                        : 'bg-red-100 text-red-800'
                            }`}>
                        {product.stock > 0 ? `В наличии: ${product.stock}` : 'Нет в наличии'}
                      </span>
                          </div>
                          <button
                              onClick={() => {
                                addItem({
                                  productId: product.id,
                                  title: product.title,
                                  price: product.price,
                                  stock: product.stock,
                                });
                              }}
                              disabled={product.stock === 0 || !user}
                              className={`w-full py-3 px-4 rounded-lg font-semibold transition-all duration-200 ${
                                  product.stock === 0 || !user
                                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                      : 'bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700 transform hover:scale-105 active:scale-95'
                              }`}
                          >
                            {!user ? 'Войдите, чтобы добавить' : product.stock === 0 ? 'Нет в наличии' : '🛒 В корзину'}
                          </button>
                        </div>
                      </div>
                  ))}
                </div>
              </>
          )}
        </main>
      </div>
  );
}
