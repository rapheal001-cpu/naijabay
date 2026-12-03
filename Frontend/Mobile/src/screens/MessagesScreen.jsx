import { FlatList, Pressable, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { Screen } from '../components/Screen';
import { EmptyView, ErrorView, LoadingView } from '../components/StateViews';
import { api, unwrapList } from '../lib/api';

export default function MessagesScreen({ navigation }) {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['conversations'],
    queryFn: async () => {
      const res = await api.get('/messaging/conversations/');
      return unwrapList(res.data);
    },
  });

  if (isLoading) return <LoadingView label="Loading messages..." />;
  if (error) return <ErrorView message={error.message} onRetry={refetch} />;

  return (
    <Screen>
      <View className="px-4 pt-4">
        <Text className="text-2xl font-black text-slate-900">Messages</Text>
      </View>
      <FlatList
        data={data || []}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        ListEmptyComponent={<EmptyView title="No conversations" message="Your buyer and seller chats will appear here." />}
        renderItem={({ item }) => (
          <Pressable onPress={() => navigation.navigate('Conversation', { conversationId: item.id, title: item.other_user?.username || item.product?.product_name || 'Conversation' })} className="mb-3 rounded-2xl border border-slate-200 bg-white p-4">
            <Text className="font-semibold text-slate-900" numberOfLines={1}>{item.other_user?.username || item.product?.product_name || 'Conversation'}</Text>
            <Text className="mt-1 text-sm text-slate-500" numberOfLines={1}>{item.last_message?.content || item.last_message?.body || 'Open to view messages'}</Text>
          </Pressable>
        )}
      />
    </Screen>
  );
}
