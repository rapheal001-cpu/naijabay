import { useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Screen } from '../components/Screen';
import { ErrorView, LoadingView } from '../components/StateViews';
import { api } from '../lib/api';

export default function ProductDetailScreen({ route, navigation }) {
  const { slug } = route.params || {};
  const qc = useQueryClient();
  const [cartMsg, setCartMsg] = useState('');
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['product', slug],
    queryFn: async () => {
      const res = await api.get(`/products/detail/${slug}/`);
      return res.data;
    },
    enabled: Boolean(slug),
  });
  const addToCart = useMutation({
    mutationFn: async (productId) => (await api.post('/orders/cart/items/', { product_id: productId, quantity: 1 })).data,
    onSuccess: () => { setCartMsg('Added to cart'); qc.invalidateQueries({ queryKey: ['cart'] }); setTimeout(() => setCartMsg(''), 2000); },
    onError: (err) => { setCartMsg(err?.message || 'Could not add to cart'); setTimeout(() => setCartMsg(''), 2500); },
  });

  if (isLoading) return <LoadingView label="Loading listing..." />;
  if (error) return <ErrorView message={error.message} onRetry={refetch} />;

  const item = data || {};
  const image = item.images?.[0]?.image || item.image || null;

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View className="flex-row items-center px-4 pt-4">
          <Pressable onPress={() => navigation.goBack()} className="mr-3 rounded-full bg-slate-100 px-3 py-2">
            <Text className="font-semibold text-slate-700">Back</Text>
          </Pressable>
          <Text className="flex-1 text-lg font-bold text-slate-900" numberOfLines={1}>Listing</Text>
        </View>
        {image ? <Image source={{ uri: image }} className="mt-4 h-72 w-full bg-slate-100" resizeMode="cover" /> : <View className="mt-4 h-72 w-full bg-slate-100" />}
        <View className="px-4 pt-4">
          <Text className="text-2xl font-black text-slate-900">{item.product_name || item.title}</Text>
          <Text className="mt-2 text-2xl font-black text-brand">₦{Number(item.price || 0).toLocaleString()}</Text>
          <Text className="mt-2 text-sm text-slate-500">{item.city || ''}{item.city && item.state ? ', ' : ''}{item.state || ''}</Text>
          <View className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
            <Text className="text-sm font-bold text-slate-900">Description</Text>
            <Text className="mt-2 text-sm leading-6 text-slate-600">{item.description || 'No description provided.'}</Text>
          </View>

          {item.is_purchasable && !item.sold ? (
            <View className="mt-4">
              <Pressable disabled={addToCart.isPending} onPress={() => addToCart.mutate(item.id)} className={`items-center rounded-xl py-3.5 ${addToCart.isPending ? 'bg-slate-300' : 'bg-brand'}`}>
                <Text className="font-bold text-white">{addToCart.isPending ? 'Adding...' : 'Add to Cart'}</Text>
              </Pressable>
              {cartMsg ? <Text className="mt-2 text-center text-xs font-semibold text-slate-600">{cartMsg}</Text> : null}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
}
