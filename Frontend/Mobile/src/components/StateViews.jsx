import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { colors } from '../theme';

export function LoadingView({ label = 'Loading...' }) {
  return (
    <View className="flex-1 items-center justify-center bg-slate-50 px-6">
      <ActivityIndicator size="large" color={colors.brand} />
      <Text className="mt-3 text-sm text-slate-500">{label}</Text>
    </View>
  );
}

export function ErrorView({ message = 'Something went wrong.', onRetry }) {
  return (
    <View className="flex-1 items-center justify-center bg-slate-50 px-6">
      <Text className="text-base font-semibold text-slate-900">Could not load</Text>
      <Text className="mt-2 text-center text-sm text-slate-500">{message}</Text>
      {onRetry ? (
        <Pressable onPress={onRetry} className="mt-4 rounded-xl bg-brand px-4 py-3">
          <Text className="font-semibold text-white">Try again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function EmptyView({ title = 'Nothing here yet', message }) {
  return (
    <View className="items-center justify-center px-6 py-16">
      <Text className="text-base font-semibold text-slate-900">{title}</Text>
      {message ? <Text className="mt-2 text-center text-sm text-slate-500">{message}</Text> : null}
    </View>
  );
}
