'use client';

import { useAuthStore } from '../../lib/store';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function ProfilePage() {
  const { user, clearAuth } = useAuthStore();
  const router = useRouter();

  if (!user) {
    router.push('/login');
    return null;
  }

  const handleLogout = () => {
    clearAuth();
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">👤 Мой профиль</h1>
            <p className="text-gray-600">Управление информацией аккаунта</p>
          </div>
          <Link href="/" className="px-4 py-2 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-semibold transition-colors">
            ← Назад
          </Link>
        </div>

        <div className="max-w-2xl">
          <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-200">
            <div className="mb-8">
              <div className="w-24 h-24 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center text-4xl font-bold text-white mb-4 mx-auto">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <h2 className="text-2xl font-bold text-gray-900 text-center">{user.name}</h2>
            </div>

            <div className="space-y-6">
              <div className="border-b border-gray-200 pb-6">
                <label className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Полное имя</label>
                <p className="mt-2 text-xl text-gray-900">{user.name}</p>
              </div>

              <div className="border-b border-gray-200 pb-6">
                <label className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Email</label>
                <p className="mt-2 text-xl text-gray-900">{user.email}</p>
              </div>

              <div className="pb-6">
                <label className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Тип аккаунта</label>
                <div className="mt-2">
                  <span className={`inline-block px-4 py-2 rounded-full text-sm font-semibold ${
                    user.role === 'ADMIN' 
                      ? 'bg-purple-100 text-purple-800' 
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {user.role === 'ADMIN' ? '👑 Администратор' : '🛒 Клиент'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-gray-200 flex gap-4">
              <Link
                href="/"
                className="flex-1 text-center border-2 border-gray-300 rounded-lg py-3 font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                ← В магазин
              </Link>
              <button
                onClick={handleLogout}
                className="flex-1 bg-gradient-to-r from-red-600 to-red-700 text-white py-3 rounded-lg font-semibold hover:from-red-700 hover:to-red-800 transition-all transform hover:scale-105 active:scale-95"
              >
                🚪 Выйти
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
