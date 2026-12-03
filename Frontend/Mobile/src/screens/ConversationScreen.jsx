import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { useMutation, useQueries, useQueryClient } from '@tanstack/react-query';

import { Screen } from '../components/Screen';
import { ErrorView, LoadingView } from '../components/StateViews';
import { api } from '../lib/api';

export default function ConversationScreen({ route, navigation }) {
  const { conversationId, title } = route.params || {};
  const qc = useQueryClient();
  const [pages, setPages] = useState([1]);
  const [draft, setDraft] = useState('');
  const listRef = useRef(null);

  const pageQueries = useQueries({
    queries: pages.map((page) => ({
      queryKey: ['messages', conversationId, page],
      queryFn: async () => (await api.get(`/messaging/${conversationId}/messages/`, { params: { page, page_size: 50 } })).data,
      enabled: Boolean(conversationId),
    })),
  });

  const isLoading = pageQueries.some((q) => q.isLoading && !q.data);
  const error = pageQueries.find((q) => q.error)?.error;
  const messages = useMemo(() => {
    const all = pageQueries.flatMap((q) => q.data?.results || []);
    const seen = new Set();
    return all.filter((m) => (seen.has(m.id) ? false : (seen.add(m.id), true))).sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  }, [pageQueries]);

  const lastPage = pageQueries[pageQueries.length - 1]?.data;
  const hasMore = Boolean(lastPage?.next);

  const send = useMutation({
    mutationFn: async (body) => (await api.post(`/messaging/${conversationId}/messages/`, { body })).data,
    onSuccess: () => {
      setDraft('');
      qc.invalidateQueries({ queryKey: ['messages', conversationId] });
      qc.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  useEffect(() => {
    if (messages.length) setTimeout(() => listRef.current?.scrollToEnd?.({ animated: false }), 50);
  }, [messages.length, conversationId]);

  if (isLoading) return <LoadingView label="Loading messages..." />;
  if (error) return <ErrorView message={error.message} onRetry={() => pageQueries.forEach((q) => q.refetch())} />;

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View className="flex-row items-center px-4 pt-3 pb-2 border-b border-slate-200 bg-white">
          <Pressable onPress={() => navigation.goBack()} className="mr-3 rounded-full bg-slate-100 px-3 py-2"><Text className="font-semibold text-slate-700">Back</Text></Pressable>
          <Text className="flex-1 text-base font-bold text-slate-900" numberOfLines={1}>{title || 'Conversation'}</Text>
        </View>

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16, paddingBottom: 8 }}
          ListHeaderComponent={hasMore ? (
            <Pressable onPress={() => setPages((p) => [...p, p.length + 1])} className="mb-3 items-center rounded-full border border-slate-200 bg-white px-3 py-2">
              <Text className="text-xs font-semibold text-slate-600">Load more messages</Text>
            </Pressable>
          ) : null}
          renderItem={({ item }) => {
            const mine = Boolean(item.is_mine);
            return (
              <View className={`mb-2 max-w-[80%] rounded-2xl px-3 py-2 ${mine ? 'self-end bg-brand' : 'self-start bg-white border border-slate-200'}`}>
                <Text className={mine ? 'text-white' : 'text-slate-800'}>{item.body || item.content || ''}</Text>
              </View>
            );
          }}
        />

        <View className="flex-row items-center gap-2 border-t border-slate-200 bg-white px-3 py-3">
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Type a message"
            className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-slate-900"
          />
          <Pressable disabled={!draft.trim() || send.isPending} onPress={() => send.mutate(draft.trim())} className={`rounded-xl px-4 py-2.5 ${!draft.trim() || send.isPending ? 'bg-slate-300' : 'bg-brand'}`}>
            <Text className="font-semibold text-white">Send</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
