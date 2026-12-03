import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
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

const emailValidoSimples = (valor) => {
    const email = valor.trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

export default function EsqueciSenha() {
    const router = useRouter();
    const { theme, isDarkMode } = useTheme();
    const { email: emailParam } = useLocalSearchParams();

    const [email, setEmail] = useState('');
    const [campoFocado, setCampoFocado] = useState(false);
    const [erro, setErro] = useState('');
    const [aviso, setAviso] = useState(null);
    const [enviando, setEnviando] = useState(false);

    useEffect(() => {
        if (typeof emailParam === 'string' && emailParam.trim()) {
            setEmail(emailParam.trim());
        }
    }, [emailParam]);

    const gradientColors = isDarkMode
        ? ['#0f172a', '#1e3a8a']
        : ['#f8fafc', '#e2e8f0'];

    const corErro = isDarkMode ? '#F87171' : '#DC2626';
    const corSucesso = isDarkMode ? '#4ADE80' : '#15803D';
    const corPlaceholder = isDarkMode ? '#94A3B8' : '#64748B';
    const avisoCor = aviso?.tipo === 'sucesso' ? corSucesso : corErro;

    const alterarEmail = (valor) => {
        setEmail(valor);
        setAviso(null);
        if (erro) setErro('');
    };

    const handleEnviarInstrucoes = async () => {
        if (enviando) return;
        Keyboard.dismiss();
        setAviso(null);

        const emailLimpo = email.trim().toLowerCase();
        if (!emailLimpo) {
            setErro('Informe o seu e-mail.');
            return;
        }
        if (!emailValidoSimples(emailLimpo)) {
            setErro('Digite um e-mail válido, como nome@exemplo.com');
            return;
        }

        setEnviando(true);
        try {
            const redirectTo =
                Platform.OS === 'web' && typeof window !== 'undefined'
                    ? `${window.location.origin}/redefinir-senha`
                    : 'https://dominical-app.pages.dev/redefinir-senha';

            await supabase.auth.resetPasswordForEmail(emailLimpo, {
                redirectTo,
            });

            if (error) {
                setAviso({
                    tipo: 'erro',
                    texto: 'Não foi possível enviar as instruções. Tente novamente em instantes.',
                });
                return;
            }

            setAviso({
                tipo: 'sucesso',
                texto: 'Enviamos as instruções para o seu e-mail. Confira também a caixa de spam.',
            });
        } catch (e) {
            console.warn('Erro ao solicitar recuperação de senha:', e?.message || e);
            setAviso({
                tipo: 'erro',
                texto: 'Erro inesperado ao enviar o e-mail. Tente novamente.',
            });
        } finally {
            setEnviando(false);
        }
    };

    const voltarParaLogin = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/login');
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
                    {/* Botão voltar no topo esquerdo */}
                    <View style={styles.topBar}>
                        <TouchableOpacity
                            onPress={voltarParaLogin}
                            activeOpacity={0.7}
                            accessibilityRole="button"
                            accessibilityLabel="Voltar"
                            style={[
                                styles.backButton,
                                { backgroundColor: theme.card, borderColor: theme.border },
                            ]}
                        >
                            <Ionicons name="chevron-back" size={22} color={theme.text} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        contentContainerStyle={styles.scrollContainer}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                    >
                        <View style={styles.containerCentro}>
                            <Text style={[styles.h1, { color: theme.text }]}>Esqueceu sua senha?</Text>
                            <Text style={[styles.p, { color: theme.subtext }]}>
                                Digite o e-mail da sua conta. Vamos mandar as instruções para criar uma senha nova.
                            </Text>

                            <View
                                style={[
                                    styles.card,
                                    { backgroundColor: theme.card, borderColor: theme.border },
                                ]}
                            >
                                <Text style={[styles.label, { color: theme.text }]}>E-MAIL</Text>
                                <View
                                    style={[
                                        styles.campo,
                                        {
                                            backgroundColor: theme.inputBackground,
                                            borderColor: erro
                                                ? corErro
                                                : campoFocado
                                                    ? theme.primary
                                                    : theme.border,
                                        },
                                    ]}
                                >
                                    <Ionicons name="mail-outline" size={20} color={corPlaceholder} />
                                    <TextInput
                                        style={[styles.input, { color: theme.text }]}
                                        placeholder="voce@email.com"
                                        placeholderTextColor={corPlaceholder}
                                        value={email}
                                        onChangeText={alterarEmail}
                                        onFocus={() => setCampoFocado(true)}
                                        onBlur={() => setCampoFocado(false)}
                                        keyboardType="email-address"
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                        autoComplete="email"
                                        textContentType="emailAddress"
                                        returnKeyType="done"
                                        onSubmitEditing={handleEnviarInstrucoes}
                                        accessibilityLabel="Campo de e-mail para recuperação de senha"
                                    />
                                </View>

                                {!!erro && (
                                    <View style={styles.erroLinha} accessibilityLiveRegion="polite">
                                        <Ionicons name="alert-circle" size={14} color={corErro} />
                                        <Text style={[styles.erroTexto, { color: corErro }]}>{erro}</Text>
                                    </View>
                                )}

                                {!!aviso && (
                                    <View
                                        style={[
                                            styles.aviso,
                                            { backgroundColor: theme.inputBackground, borderColor: avisoCor },
                                        ]}
                                        accessibilityLiveRegion="polite"
                                    >
                                        <Ionicons
                                            name={aviso.tipo === 'sucesso' ? 'checkmark-circle' : 'alert-circle'}
                                            size={18}
                                            color={avisoCor}
                                        />
                                        <Text style={[styles.avisoTexto, { color: theme.text }]}>{aviso.texto}</Text>
                                    </View>
                                )}

                                <TouchableOpacity
                                    style={[styles.botaoEnviar, enviando && styles.botaoDesativado]}
                                    onPress={handleEnviarInstrucoes}
                                    disabled={enviando}
                                    activeOpacity={0.8}
                                    accessibilityRole="button"
                                    accessibilityLabel="Enviar instruções"
                                >
                                    {enviando && <ActivityIndicator color="#FFF" />}
                                    <Text style={styles.botaoEnviarTexto}>
                                        {enviando ? 'Enviando...' : 'Enviar instruções'}
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    onPress={voltarParaLogin}
                                    activeOpacity={0.6}
                                    hitSlop={{ top: 10, bottom: 10, left: 12, right: 12 }}
                                    accessibilityRole="button"
                                    accessibilityLabel="Voltar para o login"
                                    style={styles.voltarLinha}
                                >
                                    <Text style={[styles.voltarTexto, { color: theme.subtext }]}>
                                        Voltar para o login
                                    </Text>
                                </TouchableOpacity>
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
    topBar: {
        flexDirection: 'row',
        justifyContent: 'flex-start',
        paddingHorizontal: 20,
        paddingTop: 10,
    },
    backButton: {
        width: 42,
        height: 42,
        borderRadius: 12,
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
    },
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
        marginTop: 6,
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
        marginTop: 16,
    },
    avisoTexto: {
        flex: 1,
        fontSize: 13,
        lineHeight: 18,
    },
    botaoEnviar: {
        backgroundColor: '#2563EB',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        minHeight: 50,
        borderRadius: 12,
        marginTop: 22,
    },
    botaoEnviarTexto: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    botaoDesativado: {
        opacity: 0.7,
    },
    voltarLinha: {
        alignItems: 'center',
        marginTop: 18,
    },
    voltarTexto: {
        fontSize: 14,
        fontWeight: '600',
    },
});