import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { useTheme } from '../context/ThemeContext';

const SLIDES = [
  {
    id: '1',
    icon: 'sparkles',
    titulo: 'Bem-vindo ao Dominical App',
    descricao:
      'A gestão completa da Escola Bíblica Dominical na palma da sua mão, para superintendentes, professores e alunos.',
  },
  {
    id: '2',
    icon: 'school',
    titulo: 'Aulas e presença num toque',
    descricao:
      'Registre frequência, lições, ofertas e acompanhe o trimestre e a assiduidade de forma simples e organizada.',
  },
  {
    id: '3',
    icon: 'book',
    titulo: 'Leitura semanal e revista',
    descricao:
      'Acompanhe a leitura bíblica da semana, marque seu progresso diário e acesse o material da lição.',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { theme, isDarkMode, toggleTheme } = useTheme();
  const { width } = useWindowDimensions();
  const scrollRef = useRef(null);
  const [indiceAtual, setIndiceAtual] = useState(0);

  const gradientColors = isDarkMode
    ? ['#0F172A', '#1E293B']
    : ['#F8FAFC', '#EFF6FF'];

  const corTexto = theme.text || (isDarkMode ? '#F8FAFC' : '#0F172A');
  const corSub = theme.subtext || (isDarkMode ? '#94A3B8' : '#64748B');
  const corPill = theme.card || (isDarkMode ? 'rgba(30, 41, 59, 0.85)' : 'rgba(255, 255, 255, 0.9)');
  const corBorda = theme.border || (isDarkMode ? '#334155' : '#E2E8F0');

  const irParaLogin = () => {
    router.replace('/login');
  };

  const handleProximo = () => {
    if (indiceAtual < SLIDES.length - 1) {
      const proximoIndice = indiceAtual + 1;
      scrollRef.current?.scrollTo({ x: width * proximoIndice, animated: true });
      setIndiceAtual(proximoIndice);
    } else {
      irParaLogin();
    }
  };

  const handleScrollEnd = (event) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const novoIndice = Math.round(offsetX / width);
    setIndiceAtual(novoIndice);
  };

  const ehUltimoSlide = indiceAtual === SLIDES.length - 1;

  return (
    <LinearGradient colors={gradientColors} style={styles.background}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle={theme.statusBar} backgroundColor="transparent" translucent />
      <SafeAreaView style={styles.container}>
        {/* Topo com botão de tema e botão Pular */}
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={toggleTheme}
            activeOpacity={0.75}
            style={[styles.themeBtn, { backgroundColor: corPill, borderColor: corBorda }]}
          >
            <Ionicons
              name={isDarkMode ? 'sunny' : 'moon'}
              size={20}
              color={isDarkMode ? '#F59E0B' : '#2563EB'}
            />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={irParaLogin}
            activeOpacity={0.8}
            style={[styles.pularBtn, { backgroundColor: corPill, borderColor: corBorda }]}
          >
            <Text style={[styles.pularText, { color: corTexto }]}>Pular</Text>
          </TouchableOpacity>
        </View>

        {/* Slides horizontais */}
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleScrollEnd}
          scrollEventThrottle={16}
        >
          {SLIDES.map((slide) => (
            <View key={slide.id} style={[styles.slide, { width }]}>
              <View style={styles.visualArea}>
                <View
                  style={[
                    styles.haloCircle,
                    {
                      backgroundColor: isDarkMode
                        ? 'rgba(37, 99, 235, 0.14)'
                        : 'rgba(37, 99, 235, 0.08)',
                    },
                  ]}
                />
                <View style={styles.iconCircle}>
                  <Ionicons name={slide.icon} size={42} color="#FFF" />
                </View>
              </View>

              <View style={styles.textArea}>
                <Text style={[styles.titulo, { color: corTexto }]}>{slide.titulo}</Text>
                <Text style={[styles.descricao, { color: corSub }]}>{slide.descricao}</Text>
              </View>
            </View>
          ))}
        </ScrollView>

        {/* Indicadores + Botão Próximo / Começar */}
        <View style={styles.footer}>
          <View style={styles.dotsRow}>
            {SLIDES.map((slide, idx) => {
              const ativo = idx === indiceAtual;
              return (
                <View
                  key={slide.id}
                  style={[
                    styles.dot,
                    ativo
                      ? styles.dotAtivo
                      : {
                          backgroundColor: isDarkMode ? '#334155' : '#CBD5E1',
                        },
                  ]}
                />
              );
            })}
          </View>

          <TouchableOpacity
            onPress={handleProximo}
            activeOpacity={0.85}
            style={styles.primaryBtn}
          >
            <Text style={styles.primaryBtnText}>
              {ehUltimoSlide ? 'Começar' : 'Próximo'}
            </Text>
            <Ionicons
              name={ehUltimoSlide ? 'checkmark' : 'arrow-forward'}
              size={18}
              color="#FFF"
            />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1 },
  container: { flex: 1, justifyContent: 'space-between' },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  themeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pularBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  pularText: { fontSize: 13, fontWeight: '700' },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  visualArea: {
    width: 240,
    height: 240,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  haloCircle: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 6,
  },
  textArea: { alignItems: 'center', gap: 10 },
  titulo: {
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  descricao: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 28,
    gap: 20,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  dotAtivo: {
    width: 24,
    backgroundColor: '#2563EB',
  },
  primaryBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
});