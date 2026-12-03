import { Pressable, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { Screen } from '../components/Screen';
import { EmptyView, ErrorView, LoadingView } from '../components/StateViews';
import { api, unwrapList } from '../lib/api';

const fmt = (v) => `₦${Number(v || 0).toLocaleString()}`;

export default function OrdersScreen({ navigation }) {
  const q = useQuery({
    queryKey: ['orders'],
    queryFn: async () => (await api.get('/orders/')).data,
  });

  if (q.isLoading) return <LoadingView label="Loading orders..." />;
  if (q.error) return <ErrorView message={q.error.message} onRetry={q.refetch} />;

  const orders = unwrapList(q.data);

  return (
    <Screen scroll>
      <View className="flex-row items-center justify-between mb-4">
        <Pressable onPress={() => navigation.goBack()} className="rounded-full bg-slate-100 px-3 py-2"><Text className="font-semibold text-slate-700">Back</Text></Pressable>
        <Text className="text-xl font-black text-slate-900">My Orders</Text>
        <View style={{ width: 56 }} />
      </View>

      {!orders.length ? <EmptyView title="No orders yet" message="Your purchases will appear here." /> : null}

      {orders.map((order) => (
        <Pressable key={order.reference} onPress={() => navigation.navigate('OrderDetail', { reference: order.reference })} className="mb-3 rounded-2xl border border-slate-200 bg-white p-4">
          <View className="flex-row justify-between">
            <Text className="font-bold text-slate-900" numberOfLines={1}>{order.reference}</Text>
            <Text className="font-bold text-slate-900">{fmt(order.total)}</Text>
          </View>
          <Text className="mt-1 text-xs text-slate-500 capitalize">{order.payment_status} · {order.status}</Text>
        </Pressable>
      ))}
    </Screen>
  );
}
