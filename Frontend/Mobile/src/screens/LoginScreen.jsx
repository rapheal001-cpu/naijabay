import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Screen } from '../components/Screen';
import { colors } from '../theme';
import { clearError, signIn } from '../store/authSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';

export default function LoginScreen({ navigation }) {
  const dispatch = useAppDispatch();
  const { status, error } = useAppSelector((state) => state.auth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const onSubmit = () => {
    dispatch(clearError());
    dispatch(signIn({ email: email.trim(), password }));
  };

  return (
    <Screen scroll className="bg-white">
      <View className="flex-1 justify-center px-6 py-16">
        <Text className="text-3xl font-black text-slate-900">Welcome back</Text>
        <Text className="mt-2 text-sm text-slate-500">Sign in to buy and sell on NaijaBay.</Text>

        {error ? (
          <View className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <Text className="text-sm text-red-600">{error}</Text>
          </View>
        ) : null}

        <View className="mt-8 gap-4">
          <View>
            <Text className="mb-2 text-sm font-semibold text-slate-700">Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="name@example.com"
              className="rounded-xl border border-slate-200 px-4 py-3 text-slate-900"
            />
          </View>
          <View>
            <Text className="mb-2 text-sm font-semibold text-slate-700">Password</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="Enter your password"
              className="rounded-xl border border-slate-200 px-4 py-3 text-slate-900"
            />
          </View>
          <Pressable
            onPress={onSubmit}
            disabled={status === 'loading'}
            className="mt-2 items-center rounded-xl bg-brand py-3.5"
            style={{ opacity: status === 'loading' ? 0.6 : 1 }}
          >
            <Text className="font-bold text-white">{status === 'loading' ? 'Signing in...' : 'Sign in'}</Text>
          </Pressable>
        </View>

        <Pressable onPress={() => navigation.navigate('Register')} className="mt-8 items-center">
          <Text className="text-sm text-slate-500">
            New here? <Text style={{ color: colors.brand, fontWeight: '700' }}>Create account</Text>
          </Text>
        </Pressable>
      </View>
    </Screen>
  );
}
