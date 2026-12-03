import { Pressable, Text, View } from 'react-native';

import { Screen } from '../components/Screen';
import { signOut } from '../store/authSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';

export default function ProfileScreen({ navigation }) {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);

  return (
    <Screen scroll>
      <View className="px-4 pt-4">
        <Text className="text-2xl font-black text-slate-900">Profile</Text>
        <View className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
          <Text className="text-lg font-bold text-slate-900">{user?.username || user?.email || 'User'}</Text>
          <Text className="mt-1 text-sm text-slate-500">{user?.email || ''}</Text>
        </View>

        <Pressable onPress={() => navigation.navigate('Cart')} className="mt-6 items-center rounded-xl border border-slate-200 bg-white py-3.5">
          <Text className="font-semibold text-slate-800">Cart</Text>
        </Pressable>
        <Pressable onPress={() => navigation.navigate('Orders')} className="mt-3 items-center rounded-xl border border-slate-200 bg-white py-3.5">
          <Text className="font-semibold text-slate-800">My Orders</Text>
        </Pressable>

        <Pressable
          onPress={() => dispatch(signOut())}
          className="mt-6 items-center rounded-xl border border-red-200 bg-red-50 py-3.5"
        >
          <Text className="font-bold text-red-600">Sign out</Text>
        </Pressable>
      </View>
    </Screen>
  );
}
