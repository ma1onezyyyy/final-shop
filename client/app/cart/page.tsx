'use client';

import { useMutation } from '@apollo/client';
import { gql } from '@apollo/client';
import { useRouter } from 'next/navigation';
import { useCartStore, useAuthStore } from '../../lib/store';
import Link from 'next/link';

const CREATE_ORDER_MUTATION = gql`
  mutation CreateOrder($input: CreateOrderInput!) {
    createOrder(input: $input) {
      id
      total
    }
  }
`;

export default function CartPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { items, removeItem, updateQuantity, getTotal, clearCart } = useCartStore();
  const [createOrder, { loading }] = useMutation(CREATE_ORDER_MUTATION);

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-8 text-center max-w-md">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Требуется вход</h2>
          <p className="text-gray-600 mb-6">Войдите, чтобы просмотреть корзину.</p>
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

  const handleCheckout = async () => {
    try {
      // Validate quantities before checkout
      for (const item of items) {
        if (item.quantity > item.stock) {
          alert(`Недостаточно товара "${item.title}". В наличии только ${item.stock} шт.`);
          return;
        }
      }
      await createOrder({
        variables: {
          input: {
            items: items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
            })),
          },
        },
      });
      clearCart();
      router.push('/orders');
      } catch (error: any) {
      console.error('Checkout error:', error);
      alert(error.message || 'Не удалось создать заказ. Попробуйте еще раз.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">🛒 Корзина</h1>
            <p className="text-gray-600">Проверьте товары перед оформлением</p>
          </div>
          <Link href="/" className="px-4 py-2 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-semibold transition-colors">
            ← Назад
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <div className="text-6xl mb-4">🛒</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Корзина пуста</h2>
            <p className="text-gray-600 mb-6">Начните добавлять товары в корзину!</p>
            <Link href="/" className="inline-block bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-lg hover:from-blue-700 hover:to-purple-700 font-semibold transition-all">
              Продолжить покупки
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              {items.map((item) => (
                <div key={item.productId} className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-gray-900 mb-2">{item.title}</h3>
                      <p className="text-gray-600 mb-4">${item.price.toFixed(2)} за шт.</p>
                      <div className="flex items-center gap-4">
                        <label className="text-sm font-semibold text-gray-700">Количество:</label>
                        <input
                          type="number"
                          min="1"
                          max={item.stock}
                          value={item.quantity}
                          onChange={(e) => updateQuantity(item.productId, parseInt(e.target.value) || 1)}
                          className="w-20 rounded-lg border-2 border-gray-200 px-3 py-2 focus:border-blue-500 focus:outline-none"
                        />
                        <span className="text-sm text-gray-500">
                          (Макс: {item.stock})
                        </span>
                        <span className="text-lg font-bold text-blue-600">
                          ${(item.price * item.quantity).toFixed(2)}
                        </span>
                      </div>
                      {item.quantity > item.stock && (
                        <p className="text-red-600 text-sm mt-2">
                          ⚠️ В наличии только {item.stock} шт.
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => removeItem(item.productId)}
                      className="ml-4 text-red-600 hover:text-red-700 font-semibold px-4 py-2 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      ✕ Удалить
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-1">
              <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200 sticky top-4">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Итого заказа</h2>
                <div className="space-y-4 mb-6">
                  <div className="flex justify-between text-gray-600">
                    <span>Подытог ({items.reduce((sum, item) => sum + item.quantity, 0)} шт.)</span>
                    <span>${getTotal().toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Доставка</span>
                    <span className="text-green-600">Бесплатно</span>
                  </div>
                  <div className="border-t border-gray-200 pt-4">
                    <div className="flex justify-between text-2xl font-bold text-gray-900">
                      <span>Всего</span>
                      <span className="text-blue-600">${getTotal().toFixed(2)}</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleCheckout}
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-4 rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-105 active:scale-95"
                >
                  {loading ? (
                    <span className="flex items-center justify-center">
                      <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></span>
                      Обработка...
                    </span>
                  ) : (
                    'Оформить заказ'
                  )}
                </button>
                <Link href="/" className="block text-center mt-4 text-blue-600 hover:text-blue-700 font-medium">
                  Продолжить покупки
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
