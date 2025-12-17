'use client';

import { useQuery, useMutation } from '@apollo/client';
import { gql } from '@apollo/client';
import { useAuthStore } from '../../lib/store';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Link from 'next/link';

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

const CREATE_PRODUCT_MUTATION = gql`
  mutation CreateProduct($input: ProductInput!) {
    createProduct(input: $input) {
      id
      title
    }
  }
`;

const UPDATE_PRODUCT_MUTATION = gql`
  mutation UpdateProduct($id: ID!, $input: ProductInput!) {
    updateProduct(id: $id, input: $input) {
      id
      title
    }
  }
`;

const DELETE_PRODUCT_MUTATION = gql`
  mutation DeleteProduct($id: ID!) {
    softDeleteProduct(id: $id)
  }
`;

const schema = z.object({
  title: z.string().min(2, 'Название должно быть не менее 2 символов'),
  description: z.string().min(10, 'Описание должно быть не менее 10 символов'),
  price: z.number().nonnegative('Цена должна быть неотрицательной'),
  stock: z.number().int().nonnegative('Количество должно быть неотрицательным целым числом'),
});

type FormData = z.infer<typeof schema>;

export default function AdminPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { data, loading, refetch } = useQuery(PRODUCTS_QUERY);
  const [createProduct, { loading: creating }] = useMutation(CREATE_PRODUCT_MUTATION, {
    onCompleted: () => {
      refetch();
      reset();
      setShowForm(false);
    },
  });
  const [updateProduct, { loading: updating }] = useMutation(UPDATE_PRODUCT_MUTATION, {
    onCompleted: () => refetch(),
  });
  const [deleteProduct, { loading: deleting }] = useMutation(DELETE_PRODUCT_MUTATION, {
    onCompleted: () => refetch(),
  });
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  if (!user || user.role !== 'ADMIN') {
    router.push('/');
    return null;
  }

  const onSubmit = async (data: FormData) => {
    try {
      if (editingProduct) {
        await updateProduct({
          variables: { id: editingProduct.id, input: data },
        });
        setEditingProduct(null);
      } else {
        await createProduct({
          variables: { input: data },
        });
      }
    } catch (error) {
      console.error('Error saving product:', error);
    }
  };

  const startEdit = (product: any) => {
    setEditingProduct(product);
    reset({
      title: product.title,
      description: product.description,
      price: product.price,
      stock: product.stock,
    });
    setShowForm(true);
  };

  const cancelEdit = () => {
    setEditingProduct(null);
    setShowForm(false);
    reset();
  };

  const handleDelete = async (productId: string, productTitle: string) => {
    if (!confirm(`Вы уверены, что хотите удалить "${productTitle}"? Это действие нельзя отменить.`)) {
      return;
    }
    try {
      await deleteProduct({
        variables: { id: productId },
      });
    } catch (error) {
      console.error('Error deleting product:', error);
      alert('Не удалось удалить товар. Попробуйте еще раз.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">⚙️ Панель администратора</h1>
            <p className="text-gray-600">Управление товарами и складом</p>
          </div>
          <Link href="/" className="px-4 py-2 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-semibold transition-colors">
            ← Назад
          </Link>
        </div>

        {!showForm ? (
          <button
            onClick={() => setShowForm(true)}
            className="mb-6 bg-gradient-to-r from-purple-600 to-blue-600 text-white px-6 py-3 rounded-lg hover:from-purple-700 hover:to-blue-700 font-semibold transition-all transform hover:scale-105"
          >
            ➕ Добавить товар
          </button>
        ) : (
          <div className="mb-8 bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              {editingProduct ? '✏️ Редактировать товар' : '➕ Создать новый товар'}
            </h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Название товара</label>
                <input
                  {...register('title')}
                  className="w-full rounded-lg border-2 border-gray-200 px-4 py-3 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200"
                  placeholder="Введите название товара"
                />
                {errors.title && <p className="mt-2 text-sm text-red-600">{errors.title.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Описание</label>
                <textarea
                  {...register('description')}
                  rows={4}
                  className="w-full rounded-lg border-2 border-gray-200 px-4 py-3 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200"
                  placeholder="Введите описание товара"
                />
                {errors.description && (
                  <p className="mt-2 text-sm text-red-600">{errors.description.message}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Цена ($)</label>
                  <input
                    {...register('price', { valueAsNumber: true })}
                    type="number"
                    step="0.01"
                    className="w-full rounded-lg border-2 border-gray-200 px-4 py-3 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200"
                    placeholder="0.00"
                  />
                  {errors.price && <p className="mt-2 text-sm text-red-600">{errors.price.message}</p>}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Количество на складе</label>
                  <input
                    {...register('stock', { valueAsNumber: true })}
                    type="number"
                    className="w-full rounded-lg border-2 border-gray-200 px-4 py-3 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200"
                    placeholder="0"
                  />
                  {errors.stock && <p className="mt-2 text-sm text-red-600">{errors.stock.message}</p>}
                </div>
              </div>
              <div className="flex gap-4">
                <button
                  type="submit"
                  disabled={creating || updating}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 text-white py-3 rounded-lg font-semibold hover:from-purple-700 hover:to-blue-700 disabled:bg-gray-400 transition-all"
                >
                  {creating || updating ? 'Сохранение...' : editingProduct ? 'Обновить товар' : 'Создать товар'}
                </button>
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="px-6 py-3 border-2 border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Отмена
                </button>
              </div>
            </form>
          </div>
        )}

        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-6">📦 Все товары ({data?.products?.length || 0})</h2>
          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mb-4"></div>
              <p className="text-gray-600">Загрузка товаров...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {data?.products?.map((product: any) => (
                <div key={product.id} className="bg-white rounded-xl shadow-md p-6 border border-gray-200 hover:shadow-lg transition-shadow">
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{product.title}</h3>
                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">{product.description}</p>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-2xl font-bold text-blue-600">${product.price.toFixed(2)}</span>
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                      product.stock > 10 
                        ? 'bg-green-100 text-green-800' 
                        : product.stock > 0 
                        ? 'bg-yellow-100 text-yellow-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      В наличии: {product.stock}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => startEdit(product)}
                      className="flex-1 bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 font-semibold transition-colors"
                    >
                      ✏️ Редактировать
                    </button>
                    <button
                      onClick={() => handleDelete(product.id, product.title)}
                      disabled={deleting}
                      className="flex-1 bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 font-semibold transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                    >
                      {deleting ? '...' : '🗑️ Удалить'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
