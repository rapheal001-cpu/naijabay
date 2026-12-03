import { useCallback } from 'react';
import { FlatList, Image, Pressable, RefreshControl, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { Screen } from '../components/Screen';
import { EmptyView, ErrorView, LoadingView } from '../components/StateViews';
import { api, unwrapList } from '../lib/api';

function ProductCard({ item, onPress }) {
  const image = item.images?.[0]?.image || item.image || null;
  return (
    <Pressable onPress={onPress} className="mb-4 overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {image ? (
        <Image source={{ uri: image }} className="h-44 w-full bg-slate-100" resizeMode="cover" />
      ) : (
        <View className="h-44 w-full items-center justify-center bg-slate-100">
          <Text className="text-slate-400">No image</Text>
        </View>
      )}
      <View className="p-4">
        <Text className="text-base font-bold text-slate-900" numberOfLines={1}>{item.product_name || item.title}</Text>
        <Text className="mt-1 text-lg font-black text-brand">₦{Number(item.price || 0).toLocaleString()}</Text>
        <Text className="mt-1 text-xs text-slate-500" numberOfLines={1}>{item.city || item.state || 'Nigeria'}</Text>
      </View>
    </Pressable>
  );
}

export default function HomeScreen({ navigation }) {
  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['products', 'home'],
    queryFn: async () => {
      const res = await api.get('/products/?page_size=20');
      return unwrapList(res.data);
    },
  });

  const renderItem = useCallback(
    ({ item }) => (
      <ProductCard
        item={item}
        onPress={() => navigation.navigate('ProductDetail', { slug: item.product_slug || item.slug, id: item.id })}
      />
    ),
    [navigation],
  );

  if (isLoading) return <LoadingView label="Loading listings..." />;
  if (error) return <ErrorView message={error.message} onRetry={refetch} />;

  return (
    <Screen>
      <View className="px-4 pt-4">
        <Text className="text-2xl font-black text-slate-900">NaijaBay</Text>
        <Text className="mt-1 text-sm text-slate-500">Fresh listings near you</Text>
      </View>
      <FlatList
        data={data || []}
        keyExtractor={(item) => String(item.id || item.product_slug)}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
        ListEmptyComponent={<EmptyView title="No listings yet" message="Check back soon for new ads." />}
      />
    </Screen>
  );
}
