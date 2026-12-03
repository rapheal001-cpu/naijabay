import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Screen } from '../components/Screen';
import { api } from '../lib/api';

export default function PostAdScreen() {
  const [form, setForm] = useState({ product_name: '', price: '', description: '' });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const submit = async () => {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      await api.post('/products/create/', {
        ...form,
        price: String(form.price || '').replace(/,/g, ''),
      });
      setMessage('Ad posted successfully.');
      setForm({ product_name: '', price: '', description: '' });
    } catch (err) {
      const data = err.fieldErrors || {};
      const first = Object.values(data).flat().find(Boolean);
      setError(first || err.message || 'Unable to post ad.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen scroll>
      <View className="px-4 pt-4">
        <Text className="text-2xl font-black text-slate-900">Post an ad</Text>
        <Text className="mt-1 text-sm text-slate-500">Create a basic listing. You can complete details on web.</Text>

        {message ? <View className="mt-4 rounded-xl bg-green-50 px-4 py-3"><Text className="text-sm text-green-700">{message}</Text></View> : null}
        {error ? <View className="mt-4 rounded-xl bg-red-50 px-4 py-3"><Text className="text-sm text-red-600">{String(error)}</Text></View> : null}

        <View className="mt-6 gap-4">
          <View>
            <Text className="mb-2 text-sm font-semibold text-slate-700">Title</Text>
            <TextInput value={form.product_name} onChangeText={(v) => set('product_name', v)} placeholder="What are you selling?" className="rounded-xl border border-slate-200 bg-white px-4 py-3" />
          </View>
          <View>
            <Text className="mb-2 text-sm font-semibold text-slate-700">Price (NGN)</Text>
            <TextInput value={form.price} onChangeText={(v) => set('price', v)} keyboardType="numeric" placeholder="0" className="rounded-xl border border-slate-200 bg-white px-4 py-3" />
          </View>
          <View>
            <Text className="mb-2 text-sm font-semibold text-slate-700">Description</Text>
            <TextInput value={form.description} onChangeText={(v) => set('description', v)} placeholder="Describe your item" multiline className="min-h-[120px] rounded-xl border border-slate-200 bg-white px-4 py-3" textAlignVertical="top" />
          </View>
          <Pressable onPress={submit} disabled={loading} className="items-center rounded-xl bg-brand py-3.5" style={{ opacity: loading ? 0.6 : 1 }}>
            <Text className="font-bold text-white">{loading ? 'Posting...' : 'Post ad'}</Text>
          </Pressable>
        </View>
      </View>
    </Screen>
  );
}
