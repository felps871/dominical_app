import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../supabase';

export default function RedefinirSenha() {
  const router = useRouter();
  const { theme, isDarkMode } = useTheme();

  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [sessaoPronta, setSessaoPronta] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState(false);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    // O Supabase lê automaticamente o #access_token da URL e dispara PASSWORD_RECOVERY
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || session) {
        setSessaoPronta(true);
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      if (data?.session) setSessaoPronta(true);
    });

    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const gradientColors = isDarkMode
    ? ['#0f172a', '#1e3a8a']
    : ['#f8fafc', '#e2e8f0'];

  const corErro = isDarkMode ? '#F87171' : '#DC2626';
  const corSucesso = isDarkMode ? '#4ADE80' : '#15803D';
  const corPlaceholder = isDarkMode ? '#94A3B8' : '#64748B';

  const handleSalvarSenha = async () => {
    if (salvando) return;
    Keyboard.dismiss();
    setErro('');

    if (novaSenha.length < 6) {
      setErro('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (novaSenha !== confirmarSenha) {
      setErro('As senhas não coincidem.');
      return;
    }

    setSalvando(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: novaSenha,
      });

      if (error) {
        setErro(error.message || 'Não foi possível atualizar a senha. Solicite um novo link.');
        return;
      }

      await supabase.auth.signOut();
      setSucesso(true);
    } catch (e) {
      setErro('Erro inesperado ao salvar a nova senha.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <LinearGradient colors={gradientColors} style={styles.background}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle={theme.statusBar} backgroundColor="transparent" translucent />

      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContainer}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.containerCentro}>
              <Text style={[styles.h1, { color: theme.text }]}>Criar nova senha</Text>
              <Text style={[styles.p, { color: theme.subtext }]}>
                Digite e confirme a sua nova senha de acesso ao Dominical App.
              </Text>

              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                {sucesso ? (
                  <>
                    <View
                      style={[
                        styles.aviso,
                        { backgroundColor: theme.inputBackground, borderColor: corSucesso },
                      ]}
                    >
                      <Ionicons name="checkmark-circle" size={20} color={corSucesso} />
                      <Text style={[styles.avisoTexto, { color: theme.text }]}>
                        Senha alterada com sucesso! Já pode entrar no app com a nova senha.
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={styles.botao}
                      onPress={() => router.replace('/login')}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.botaoTexto}>Ir para o login</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    {!sessaoPronta && (
                      <View
                        style={[
                          styles.aviso,
                          {
                            backgroundColor: theme.inputBackground,
                            borderColor: theme.border,
                            marginBottom: 16,
                            marginTop: 0,
                          },
                        ]}
                      >
                        <ActivityIndicator size="small" color="#2563EB" />
                        <Text style={[styles.avisoTexto, { color: theme.subtext }]}>
                          Validando link de recuperação...
                        </Text>
                      </View>
                    )}

                    <Text style={[styles.label, { color: theme.text }]}>NOVA SENHA</Text>
                    <View
                      style={[
                        styles.campo,
                        {
                          backgroundColor: theme.inputBackground,
                          borderColor: theme.border,
                        },
                      ]}
                    >
                      <Ionicons name="lock-closed-outline" size={20} color={corPlaceholder} />
                      <TextInput
                        style={[styles.input, { color: theme.text }]}
                        placeholder="Mínimo 6 caracteres"
                        placeholderTextColor={corPlaceholder}
                        value={novaSenha}
                        onChangeText={(v) => {
                          setNovaSenha(v);
                          setErro('');
                        }}
                        secureTextEntry={!mostrarSenha}
                        autoCapitalize="none"
                      />
                      <TouchableOpacity onPress={() => setMostrarSenha((v) => !v)}>
                        <Ionicons
                          name={mostrarSenha ? 'eye-off-outline' : 'eye-outline'}
                          size={22}
                          color={corPlaceholder}
                        />
                      </TouchableOpacity>
                    </View>

                    <Text style={[styles.label, { color: theme.text, marginTop: 16 }]}>
                      CONFIRMAR NOVA SENHA
                    </Text>
                    <View
                      style={[
                        styles.campo,
                        {
                          backgroundColor: theme.inputBackground,
                          borderColor: theme.border,
                        },
                      ]}
                    >
                      <Ionicons name="lock-closed-outline" size={20} color={corPlaceholder} />
                      <TextInput
                        style={[styles.input, { color: theme.text }]}
                        placeholder="Repita a nova senha"
                        placeholderTextColor={corPlaceholder}
                        value={confirmarSenha}
                        onChangeText={(v) => {
                          setConfirmarSenha(v);
                          setErro('');
                        }}
                        secureTextEntry={!mostrarSenha}
                        autoCapitalize="none"
                      />
                    </View>

                    {!!erro && (
                      <View style={styles.erroLinha}>
                        <Ionicons name="alert-circle" size={14} color={corErro} />
                        <Text style={[styles.erroTexto, { color: corErro }]}>{erro}</Text>
                      </View>
                    )}

                    <TouchableOpacity
                      style={[styles.botao, salvando && styles.botaoDesativado]}
                      onPress={handleSalvarSenha}
                      disabled={salvando}
                      activeOpacity={0.8}
                    >
                      {salvando && <ActivityIndicator color="#FFF" />}
                      <Text style={styles.botaoTexto}>
                        {salvando ? 'Salvando...' : 'Salvar nova senha'}
                      </Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  background: { flex: 1 },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 20,
  },
  containerCentro: {
    width: '100%',
    maxWidth: 420,
  },
  h1: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  p: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 24,
  },
  card: {
    width: '100%',
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  campo: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 12,
    marginLeft: 10,
  },
  erroLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 6,
  },
  erroTexto: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginTop: 8,
  },
  avisoTexto: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  botao: {
    backgroundColor: '#2563EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 50,
    borderRadius: 12,
    marginTop: 22,
  },
  botaoTexto: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  botaoDesativado: {
    opacity: 0.7,
  },
});