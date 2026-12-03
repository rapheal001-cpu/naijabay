import { useState } from 'react';
import { FlatList, Image, Pressable, Text, TextInput, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { Screen } from '../components/Screen';
import { EmptyView, ErrorView, LoadingView } from '../components/StateViews';
import { api, unwrapList } from '../lib/api';

export default function SearchScreen({ navigation }) {
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['products', 'search', submitted],
    queryFn: async () => {
      const res = await api.get('/products/', { params: { search: submitted, page_size: 20 } });
      return unwrapList(res.data);
    },
    enabled: true,
  });

  return (
    <Screen>
      <View className="px-4 pt-4">
        <Text className="text-2xl font-black text-slate-900">Search</Text>
        <View className="mt-3 flex-row gap-2">
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search products..."
            className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900"
            returnKeyType="search"
            onSubmitEditing={() => setSubmitted(query.trim())}
          />
          <Pressable onPress={() => setSubmitted(query.trim())} className="justify-center rounded-xl bg-brand px-4">
            <Text className="font-semibold text-white">Go</Text>
          </Pressable>
        </View>
      </View>
      {isLoading ? <LoadingView label="Searching..." /> : error ? <ErrorView message={error.message} onRetry={refetch} /> : (
        <FlatList
          data={data || []}
          keyExtractor={(item) => String(item.id || item.product_slug)}
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
          ListEmptyComponent={<EmptyView title="No results" message="Try a different search." />}
          renderItem={({ item }) => {
            const image = item.images?.[0]?.image || null;
            return (
              <Pressable
                onPress={() => navigation.navigate('ProductDetail', { slug: item.product_slug || item.slug, id: item.id })}
                className="mb-3 flex-row overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                {image ? <Image source={{ uri: image }} className="h-24 w-24 bg-slate-100" /> : <View className="h-24 w-24 bg-slate-100" />}
                <View className="flex-1 p-3">
                  <Text className="font-semibold text-slate-900" numberOfLines={1}>{item.product_name || item.title}</Text>
                  <Text className="mt-1 font-bold text-brand">₦{Number(item.price || 0).toLocaleString()}</Text>
                  <Text className="mt-1 text-xs text-slate-500" numberOfLines={1}>{item.city || item.state || 'Nigeria'}</Text>
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </Screen>
  );
}
