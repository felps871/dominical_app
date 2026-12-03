import { useEffect } from 'react';
import { Platform } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useFonts } from 'expo-font';
import { Ionicons } from '@expo/vector-icons';
import * as SplashScreen from 'expo-splash-screen';
import { ThemeProvider } from '../context/ThemeContext';
import { supabase } from '../supabase';
import * as Linking from 'expo-linking';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const router = useRouter();

  const [fontsLoaded, fontError] = useFonts({
    ...Ionicons.font,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  // Registra o Service Worker para o PWA funcionar na Web
  useEffect(() => {
    if (Platform.OS === 'web' && 'serviceWorker' in navigator) {
      const registerSW = () => {
        navigator.serviceWorker
          .register('/sw.js')
          .then((reg) => console.log('SW registrado:', reg.scope))
          .catch((err) => console.log('Erro no SW:', err));
      };

      if (document.readyState === 'complete') {
        registerSW();
      } else {
        window.addEventListener('load', registerSW);
        return () => window.removeEventListener('load', registerSW);
      }
    }
  }, []);

  useEffect(() => {
    Linking.getInitialURL().then(async (url) => {
      if (url) {
        handleDeepLink(url);
      }
    });

    const subscription = Linking.addEventListener('url', (event) => {
      handleDeepLink(event.url);
    });

    return () => {
      subscription.remove();
    };
  }, []);

  const handleDeepLink = async (url) => {
    if (url.includes('access_token') || url.includes('refresh_token')) {
      try {
        const hashIndex = url.indexOf('#');
        const queryStringIndex = url.indexOf('?');

        let queryParams = {};
        if (hashIndex !== -1) {
          const hashStr = url.substring(hashIndex + 1);
          queryParams = Object.fromEntries(new URLSearchParams(hashStr));
        } else if (queryStringIndex !== -1) {
          const queryStr = url.substring(queryStringIndex + 1);
          queryParams = Object.fromEntries(new URLSearchParams(queryStr));
        }

        const { access_token, refresh_token, type } = queryParams;

        if (access_token && refresh_token) {
          const { error } = await supabase.auth.setSession({
            access_token,
            refresh_token,
          });

          if (!error) {
            if (type === 'recovery' || url.includes('redefinir-senha')) {
              router.replace('/redefinir-senha');
            } else {
              router.replace('/screens/superintendente');
            }
          }
        }
      } catch (error) {
        console.error('Erro ao processar o deep link de autenticação:', error);
      }
    }
  };

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <ThemeProvider>
      {/* O Expo Router mapeia automaticamente todos os ficheiros e pastas dentro de src/app/ */}
      <Stack screenOptions={{ headerShown: false }} />
    </ThemeProvider>
  );
}