import { Image, Pressable, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Screen } from '../components/Screen';
import { EmptyView, ErrorView, LoadingView } from '../components/StateViews';
import { api } from '../lib/api';

const fmt = (v) => `₦${Number(v || 0).toLocaleString()}`;

export default function CartScreen({ navigation }) {
  const qc = useQueryClient();
  const cartQ = useQuery({
    queryKey: ['cart'],
    queryFn: async () => (await api.get('/orders/cart/')).data,
  });

  const updateItem = useMutation({
    mutationFn: async ({ productId, quantity }) => (await api.patch(`/orders/cart/items/${productId}/`, { quantity })).data,
    onSuccess: (data) => qc.setQueryData(['cart'], data),
  });
  const removeItem = useMutation({
    mutationFn: async (productId) => (await api.delete(`/orders/cart/items/${productId}/`)).data,
    onSuccess: (data) => qc.setQueryData(['cart'], data),
  });

  if (cartQ.isLoading) return <LoadingView label="Loading cart..." />;
  if (cartQ.error) return <ErrorView message={cartQ.error.message} onRetry={cartQ.refetch} />;

  const cart = cartQ.data || { items: [] };
  const items = cart.items || [];

  return (
    <Screen scroll>
      <View className="flex-row items-center justify-between">
        <Pressable onPress={() => navigation.goBack()} className="rounded-full bg-slate-100 px-3 py-2"><Text className="font-semibold text-slate-700">Back</Text></Pressable>
        <Text className="text-xl font-black text-slate-900">Cart</Text>
        <View style={{ width: 56 }} />
      </View>

      {!items.length ? <EmptyView title="Your cart is empty" message="Add items to start checkout." /> : null}

      {items.map((item) => (
        <View key={item.product_id} className="mt-4 flex-row rounded-2xl border border-slate-200 bg-white p-3">
          {item.image ? <Image source={{ uri: item.image }} className="h-20 w-20 rounded-xl bg-slate-100" /> : <View className="h-20 w-20 rounded-xl bg-slate-100" />}
          <View className="ml-3 flex-1">
            <Text className="font-bold text-slate-900" numberOfLines={2}>{item.name}</Text>
            <Text className="text-xs text-slate-500">{item.seller}</Text>
            {!item.available ? <Text className="mt-1 text-xs font-semibold text-amber-600">{item.issue || 'Unavailable'}</Text> : null}
            <View className="mt-2 flex-row items-center justify-between">
              <View className="flex-row items-center rounded-lg border border-slate-200">
                <Pressable disabled={item.quantity <= 1} onPress={() => updateItem.mutate({ productId: item.product_id, quantity: item.quantity - 1 })} className="px-3 py-1"><Text>-</Text></Pressable>
                <Text className="w-8 text-center font-semibold">{item.quantity}</Text>
                <Pressable disabled={item.quantity >= item.stock} onPress={() => updateItem.mutate({ productId: item.product_id, quantity: item.quantity + 1 })} className="px-3 py-1"><Text>+</Text></Pressable>
              </View>
              <Pressable onPress={() => removeItem.mutate(item.product_id)}><Text className="text-xs font-semibold text-red-600">Remove</Text></Pressable>
            </View>
            <Text className="mt-1 text-right font-bold text-slate-900">{fmt(item.line_total)}</Text>
          </View>
        </View>
      ))}

      {items.length ? (
        <View className="mt-6 rounded-2xl border border-slate-200 bg-white p-4">
          <Row label="Subtotal" value={fmt(cart.subtotal)} />
          <Row label="Delivery" value={fmt(cart.delivery_fee)} />
          <Row label="Total" value={fmt(cart.total)} bold />
          {cart.has_issues ? <Text className="mt-2 text-xs text-amber-600">Resolve unavailable items before checkout.</Text> : null}
          <Pressable disabled={cart.has_issues} onPress={() => navigation.navigate('Checkout')} className={`mt-4 items-center rounded-xl py-3.5 ${cart.has_issues ? 'bg-slate-300' : 'bg-brand'}`}>
            <Text className="font-bold text-white">Proceed to checkout</Text>
          </Pressable>
        </View>
      ) : null}
    </Screen>
  );
}

function Row({ label, value, bold }) {
  return (
    <View className="mb-2 flex-row justify-between">
      <Text className={bold ? 'font-bold text-slate-900' : 'text-slate-500'}>{label}</Text>
      <Text className={bold ? 'font-bold text-slate-900' : 'text-slate-700'}>{value}</Text>
    </View>
  );
}
