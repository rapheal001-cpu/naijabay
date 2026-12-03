import { useState } from 'react';
import { Linking, Pressable, Text, TextInput, View } from 'react-native';
import { useMutation, useQuery } from '@tanstack/react-query';

import { Screen } from '../components/Screen';
import { ErrorView, LoadingView } from '../components/StateViews';
import { api } from '../lib/api';

const STATES = ['abia','adamawa','akwa_ibom','anambra','bauchi','bayelsa','benue','borno','cross_river','delta','ebonyi','edo','ekiti','enugu','gombe','imo','jigawa','kaduna','kano','katsina','kebbi','kogi','kwara','lagos','nasarawa','niger','ogun','ondo','osun','oyo','plateau','rivers','sokoto','taraba','yobe','zamfara','fct'];
const fmt = (v) => `₦${Number(v || 0).toLocaleString()}`;

export default function CheckoutScreen({ navigation }) {
  const [form, setForm] = useState({ recipient_name: '', phone: '', address: '', state: 'lagos', note: '' });
  const [error, setError] = useState('');
  const cartQ = useQuery({ queryKey: ['cart'], queryFn: async () => (await api.get('/orders/cart/')).data });

  const checkout = useMutation({
    mutationFn: async (payload) => (await api.post('/orders/checkout/', payload)).data,
  });
  const initPayment = useMutation({
    mutationFn: async (reference) => (await api.post(`/payments/orders/${reference}/initialize/`)).data,
  });

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const submit = async () => {
    setError('');
    try {
      const order = await checkout.mutateAsync(form);
      const payment = await initPayment.mutateAsync(order.reference);
      const url = payment?.authorization_url;
      if (typeof url === 'string' && /^https:\/\//i.test(url)) {
        await Linking.openURL(url);
        navigation.navigate('OrderDetail', { reference: order.reference });
        return;
      }
      navigation.navigate('OrderDetail', { reference: order.reference });
    } catch (err) {
      const data = err?.details || err?.response?.data;
      const first = data && typeof data === 'object' ? Object.values(data).flat().find(Boolean) : null;
      setError(String(first || err.message || 'Could not start checkout.'));
    }
  };

  if (cartQ.isLoading) return <LoadingView label="Loading checkout..." />;
  if (cartQ.error) return <ErrorView message={cartQ.error.message} onRetry={cartQ.refetch} />;

  const cart = cartQ.data || { items: [] };
  const items = cart.items || [];
  if (!items.length) {
    return <Screen scroll><Text className="text-slate-600">Your cart is empty.</Text></Screen>;
  }

  const busy = checkout.isPending || initPayment.isPending;

  return (
    <Screen scroll>
      <View className="flex-row items-center justify-between mb-4">
        <Pressable onPress={() => navigation.goBack()} className="rounded-full bg-slate-100 px-3 py-2"><Text className="font-semibold text-slate-700">Back</Text></Pressable>
        <Text className="text-xl font-black text-slate-900">Checkout</Text>
        <View style={{ width: 56 }} />
      </View>

      {error ? <View className="mb-4 rounded-xl bg-red-50 p-3"><Text className="text-sm text-red-600">{error}</Text></View> : null}

      <Field label="Recipient name" value={form.recipient_name} onChange={(v) => set('recipient_name', v)} />
      <Field label="Phone" value={form.phone} onChange={(v) => set('phone', v)} placeholder="+2348012345678" />
      <Field label="Address" value={form.address} onChange={(v) => set('address', v)} multiline />
      <Field label="State (e.g. lagos)" value={form.state} onChange={(v) => set('state', v.toLowerCase().replace(/\s+/g, '_'))} />
      <Field label="Note (optional)" value={form.note} onChange={(v) => set('note', v)} multiline />

      <View className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
        <Text className="font-bold text-slate-900">Total: {fmt(cart.total)}</Text>
        <Text className="mt-1 text-xs text-slate-500">You will be redirected to Paystack to complete payment.</Text>
      </View>

      <Pressable disabled={busy} onPress={submit} className={`mt-4 items-center rounded-xl py-3.5 ${busy ? 'bg-slate-300' : 'bg-brand'}`}>
        <Text className="font-bold text-white">{busy ? 'Starting payment...' : 'Pay with Paystack'}</Text>
      </Pressable>
    </Screen>
  );
}

function Field({ label, value, onChange, placeholder, multiline }) {
  return (
    <View className="mb-3">
      <Text className="mb-1 text-sm font-semibold text-slate-700">{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        multiline={multiline}
        className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900"
        style={multiline ? { minHeight: 80, textAlignVertical: 'top' } : undefined}
      />
    </View>
  );
}
