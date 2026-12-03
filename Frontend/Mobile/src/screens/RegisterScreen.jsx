import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Screen } from '../components/Screen';
import { api } from '../lib/api';
import { colors } from '../theme';

export default function RegisterScreen({ navigation }) {
  const [form, setForm] = useState({ email: '', username: '', password1: '', password2: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const onSubmit = async () => {
    setLoading(true);
    setError('');
    try {
      await api.post('/accounts/auth/registration/', form);
      setSuccess(true);
    } catch (err) {
      const data = err.fieldErrors || {};
      const first = Object.values(data).flat().find(Boolean);
      setError(first || err.message || 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <Screen scroll className="bg-white">
        <View className="flex-1 justify-center px-6 py-16">
          <Text className="text-3xl font-black text-slate-900">Check your email</Text>
          <Text className="mt-3 text-sm text-slate-500">We sent a verification link to {form.email}.</Text>
          <Pressable onPress={() => navigation.navigate('Login')} className="mt-8 items-center rounded-xl bg-brand py-3.5">
            <Text className="font-bold text-white">Back to sign in</Text>
          </Pressable>
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll className="bg-white">
      <View className="px-6 py-12">
        <Text className="text-3xl font-black text-slate-900">Create account</Text>
        <Text className="mt-2 text-sm text-slate-500">Join NaijaBay to buy and sell locally.</Text>

        {error ? (
          <View className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <Text className="text-sm text-red-600">{String(error)}</Text>
          </View>
        ) : null}

        <View className="mt-8 gap-4">
          {[
            ['email', 'Email', { keyboardType: 'email-address', autoCapitalize: 'none' }],
            ['username', 'Username', { autoCapitalize: 'none' }],
            ['password1', 'Password', { secureTextEntry: true }],
            ['password2', 'Confirm password', { secureTextEntry: true }],
          ].map(([key, label, props]) => (
            <View key={key}>
              <Text className="mb-2 text-sm font-semibold text-slate-700">{label}</Text>
              <TextInput
                value={form[key]}
                onChangeText={(v) => set(key, v)}
                placeholder={label}
                className="rounded-xl border border-slate-200 px-4 py-3 text-slate-900"
                {...props}
              />
            </View>
          ))}
          <Pressable
            onPress={onSubmit}
            disabled={loading}
            className="mt-2 items-center rounded-xl bg-brand py-3.5"
            style={{ opacity: loading ? 0.6 : 1 }}
          >
            <Text className="font-bold text-white">{loading ? 'Creating account...' : 'Create account'}</Text>
          </Pressable>
        </View>

        <Pressable onPress={() => navigation.navigate('Login')} className="mt-8 items-center">
          <Text className="text-sm text-slate-500">
            Already have an account? <Text style={{ color: colors.brand, fontWeight: '700' }}>Sign in</Text>
          </Text>
        </Pressable>
      </View>
    </Screen>
  );
}
