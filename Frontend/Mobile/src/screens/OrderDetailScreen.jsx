import { Linking, Pressable, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Screen } from '../components/Screen';
import { ErrorView, LoadingView } from '../components/StateViews';
import { api } from '../lib/api';

const fmt = (v) => `₦${Number(v || 0).toLocaleString()}`;

export default function OrderDetailScreen({ route, navigation }) {
  const { reference } = route.params || {};
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['order', reference],
    queryFn: async () => (await api.get(`/orders/${reference}/`)).data,
    enabled: Boolean(reference),
  });
  const cancel = useMutation({
    mutationFn: async () => (await api.post(`/orders/${reference}/cancel/`)).data,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['order', reference] }); qc.invalidateQueries({ queryKey: ['orders'] }); },
  });
  const pay = useMutation({
    mutationFn: async () => (await api.post(`/payments/orders/${reference}/initialize/`)).data,
    onSuccess: async (payment) => {
      const url = payment?.authorization_url;
      if (typeof url === 'string' && /^https:\/\//i.test(url)) await Linking.openURL(url);
    },
  });

  if (q.isLoading) return <LoadingView label="Loading order..." />;
  if (q.error) return <ErrorView message={q.error.message} onRetry={q.refetch} />;
  const order = q.data || {};

  return (
    <Screen scroll>
      <View className="flex-row items-center justify-between mb-4">
        <Pressable onPress={() => navigation.goBack()} className="rounded-full bg-slate-100 px-3 py-2"><Text className="font-semibold text-slate-700">Back</Text></Pressable>
        <Text className="text-lg font-black text-slate-900" numberOfLines={1}>Order</Text>
        <View style={{ width: 56 }} />
      </View>

      <View className="rounded-2xl border border-slate-200 bg-white p-4">
        <Text className="font-bold text-slate-900">{order.reference}</Text>
        <Text className="mt-1 text-sm text-slate-500 capitalize">{order.payment_status} · {order.status}</Text>
        <Text className="mt-2 text-xl font-black text-slate-900">{fmt(order.total)}</Text>
        <View className="mt-3 flex-row gap-2">
          {order.can_pay ? <Pressable disabled={pay.isPending} onPress={() => pay.mutate()} className="rounded-xl bg-brand px-4 py-2"><Text className="font-semibold text-white">Pay now</Text></Pressable> : null}
          {order.can_cancel ? <Pressable disabled={cancel.isPending} onPress={() => cancel.mutate()} className="rounded-xl border border-red-200 px-4 py-2"><Text className="font-semibold text-red-600">Cancel</Text></Pressable> : null}
        </View>
      </View>

      <View className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
        <Text className="mb-2 font-bold text-slate-900">Items</Text>
        {(order.items || []).map((item) => (
          <View key={item.id} className="border-t border-slate-100 py-2 flex-row justify-between">
            <View className="flex-1 pr-3"><Text className="text-sm font-medium text-slate-900">{item.product_name}</Text><Text className="text-xs text-slate-500">Qty {item.quantity} · {item.status}</Text></View>
            <Text className="text-sm font-semibold">{fmt(item.line_total)}</Text>
          </View>
        ))}
      </View>

      <View className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
        <Text className="font-bold text-slate-900">Delivery</Text>
        <Text className="mt-2 text-sm text-slate-600">{order.recipient_name}</Text>
        <Text className="text-sm text-slate-600">{order.phone}</Text>
        <Text className="text-sm text-slate-600">{order.address}</Text>
        <Text className="text-sm text-slate-600 capitalize">{String(order.state || '').replace(/_/g, ' ')}</Text>
      </View>
    </Screen>
  );
}
