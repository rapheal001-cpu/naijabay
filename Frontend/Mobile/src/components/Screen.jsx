import { SafeAreaView } from 'react-native-safe-area-context';
import { ScrollView, View } from 'react-native';

export function Screen({ children, scroll = false, className = '' }) {
  const Wrapper = scroll ? ScrollView : View;
  return (
    <SafeAreaView className={`flex-1 bg-slate-50 ${className}`}>
      <Wrapper className="flex-1" contentContainerStyle={scroll ? { padding: 16, paddingBottom: 32 } : undefined}>
        {children}
      </Wrapper>
    </SafeAreaView>
  );
}
