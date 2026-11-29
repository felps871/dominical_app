import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Svg, { Path, Circle } from 'react-native-svg';

// Importa o cliente do Supabase e o Contexto de Tema
import { supabase } from '../supabase';
import { useTheme } from '../context/ThemeContext';

const CLASSES_OFERTA = ['ADULTOS', 'JOVENS', 'JUNIORES', 'CRIANÇA'];

// ---------------------------------------------------------------
// Componente de Gráfico de Pizza (Presentes x Ausentes)
// ---------------------------------------------------------------
const GraficoPizza = ({ presentes, ausentes, size = 100, isDarkMode }) => {
  const total = presentes + ausentes;
  const raio = size / 2;
  const cx = raio;
  const cy = raio;

  const corPresentes = '#22C55E';
  const corAusentes = '#EF4444';
  const corVazio = isDarkMode ? '#334155' : '#E2E8F0';

  if (total === 0) {
    return (
      <Svg width={size} height={size}>
        <Circle cx={cx} cy={cy} r={raio} fill={corVazio} />
      </Svg>
    );
  }

  if (ausentes === 0) {
    return (
      <Svg width={size} height={size}>
        <Circle cx={cx} cy={cy} r={raio} fill={corPresentes} />
      </Svg>
    );
  }
  if (presentes === 0) {
    return (
      <Svg width={size} height={size}>
        <Circle cx={cx} cy={cy} r={raio} fill={corAusentes} />
      </Svg>
    );
  }

  const anguloPresentes = (presentes / total) * 360;
  const anguloRad = ((anguloPresentes - 90) * Math.PI) / 180;

  const x1 = cx;
  const y1 = cy - raio;
  const x2 = cx + raio * Math.cos(anguloRad);
  const y2 = cy + raio * Math.sin(anguloRad);
  const arcoGrande = anguloPresentes > 180 ? 1 : 0;

  const caminhoPresentes = `M ${cx} ${cy} L ${x1} ${y1} A ${raio} ${raio} 0 ${arcoGrande} 1 ${x2} ${y2} Z`;

  return (
    <Svg width={size} height={size}>
      <Circle cx={cx} cy={cy} r={raio} fill={corAusentes} />
      <Path d={caminhoPresentes} fill={corPresentes} />
    </Svg>
  );
};

const formatarMoeda = (valor) => {
  const num = Number(valor) || 0;
  return `R$ ${num.toFixed(2).replace('.', ',')}`;
};

export default function SuperintendenteScreen() {
  const router = useRouter();
  const { theme, isDarkMode, toggleTheme } = useTheme();

  const [relatorioLicoes, setRelatorioLicoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // KPIs Gerais Consolidados
  const [kpisGerais, setKpisGerais] = useState({
    totalMatriculados: 0,
    mediaPresenca: 0,
    totalBiblias: 0,
    totalRevistas: 0,
    totalAulas: 0,
    totalOfertas: 0,
    ofertasPorClasse: {
      ADULTOS: 0,
      JOVENS: 0,
      JUNIORES: 0,
      CRIANÇA: 0,
    },
  });

  useEffect(() => {
    carregarRelatorioLicoes();
  }, []);

  const carregarRelatorioLicoes = async () => {
    try {
      setLoading(true);

      // 1. Buscar lista de alunos para saber o total de matriculados na EBD
      const { data: alunosData, error: errorAlunos } = await supabase
        .from('alunos')
        .select('id');

      if (errorAlunos) throw errorAlunos;

      // 2. Buscar todas as presenças da tabela original
      const { data: presencasData, error: errorPresencas } = await supabase
        .from('presenca')
        .select('aluno_id, presente, qtd_biblias, qtd_revistas, data, classe')
        .order('data', { ascending: false });

      if (errorPresencas) throw errorPresencas;

      // 3. Buscar ofertas por lição/domingo e classe
      const { data: ofertasData, error: errorOfertas } = await supabase
        .from('ofertas_licao')
        .select('data_domingo, classe, valor');

      if (errorOfertas) throw errorOfertas;

      const totalMatriculados = alunosData?.length || 0;
      const presencas = presencasData || [];
      const ofertas = ofertasData || [];

      // Consolidar ofertas gerais, por classe e por data
      const ofertasPorData = {};
      const ofertasPorClasse = {
        ADULTOS: 0,
        JOVENS: 0,
        JUNIORES: 0,
        CRIANÇA: 0,
      };
      let somaOfertasGeral = 0;

      ofertas.forEach((o) => {
        const dataKey = o.data_domingo;
        const val = Number(o.valor) || 0;
        somaOfertasGeral += val;

        if (dataKey) {
          ofertasPorData[dataKey] = (ofertasPorData[dataKey] || 0) + val;
        }

        if (o.classe && ofertasPorClasse[o.classe] !== undefined) {
          ofertasPorClasse[o.classe] += val;
        }
      });

      // Agrupar os registros por Data (Lição)
      const licoesMap = {};

      presencas.forEach((p) => {
        const dataAula = p.data;

        if (!licoesMap[dataAula]) {
          licoesMap[dataAula] = {
            data: dataAula,
            totalPresentes: 0,
            totalAusentes: 0,
            turmasEnvolvidas: new Set(),
            materiaisPorTurma: {},
          };
        }

        const licaoAtual = licoesMap[dataAula];
        const chaveClasse = p.classe || 'geral';

        if (!licaoAtual.materiaisPorTurma[chaveClasse]) {
          licaoAtual.materiaisPorTurma[chaveClasse] = {
            biblias: 0,
            revistas: 0,
          };
        }

        if ((p.qtd_biblias || 0) > licaoAtual.materiaisPorTurma[chaveClasse].biblias) {
          licaoAtual.materiaisPorTurma[chaveClasse].biblias = p.qtd_biblias || 0;
        }

        if ((p.qtd_revistas || 0) > licaoAtual.materiaisPorTurma[chaveClasse].revistas) {
          licaoAtual.materiaisPorTurma[chaveClasse].revistas = p.qtd_revistas || 0;
        }

        if (p.classe) licaoAtual.turmasEnvolvidas.add(p.classe);

        if (p.presente === true) {
          licaoAtual.totalPresentes += 1;
        } else {
          licaoAtual.totalAusentes += 1;
        }
      });

      // Transformar o Mapa em Lista Ordenada
      const listaLicoes = Object.values(licoesMap).map((licao) => {
        const qtdBiblias = Object.values(licao.materiaisPorTurma).reduce(
          (acc, curr) => acc + curr.biblias,
          0
        );
        const qtdRevistas = Object.values(licao.materiaisPorTurma).reduce(
          (acc, curr) => acc + curr.revistas,
          0
        );

        const totalRegistrados = licao.totalPresentes + licao.totalAusentes;
        const baseAlunos = totalRegistrados > 0 ? totalRegistrados : totalMatriculados;
        const pctFrequencia =
          baseAlunos > 0 ? Math.round((licao.totalPresentes / baseAlunos) * 100) : 0;

        return {
          data: licao.data,
          totalPresentes: licao.totalPresentes,
          totalAusentes: licao.totalAusentes,
          qtdBiblias,
          qtdRevistas,
          pctFrequencia,
          qtdTurmas: licao.turmasEnvolvidas.size,
          totalOfertaDia: ofertasPorData[licao.data] || 0,
        };
      });

      // Ordenar do domingo mais recente para o mais antigo
      listaLicoes.sort((a, b) => new Date(b.data) - new Date(a.data));

      // Calcular KPIs do Topo da Tela
      const totalAulas = listaLicoes.length;
      const somaPresentes = listaLicoes.reduce((acc, l) => acc + l.totalPresentes, 0);
      const totalBiblias = listaLicoes.reduce((acc, l) => acc + l.qtdBiblias, 0);
      const totalRevistas = listaLicoes.reduce((acc, l) => acc + l.qtdRevistas, 0);
      const mediaPresenca = totalAulas > 0 ? Math.round(somaPresentes / totalAulas) : 0;

      setKpisGerais({
        totalMatriculados,
        mediaPresenca,
        totalBiblias,
        totalRevistas,
        totalAulas,
        totalOfertas: somaOfertasGeral,
        ofertasPorClasse,
      });

      setRelatorioLicoes(listaLicoes);
    } catch (error) {
      console.log('Erro ao carregar relatório de lições:', error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    carregarRelatorioLicoes();
  };

  const handleVoltar = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/superintendente');
    }
  };

  const formatarData = (dataString) => {
    if (!dataString) return 'Data N/A';
    const partes = dataString.split('-');
    if (partes.length === 3) {
      return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }
    return dataString;
  };

  const renderHeaderComponent = () => (
    <View style={styles.dashboardContainer}>
      <Text style={[styles.sectionTitle, { color: theme.text || (isDarkMode ? '#F1F5F9' : '#0F172A') }]}>
        Visão Geral das Lições
      </Text>

      <View style={styles.gridKpi}>
        {/* Card Média de Presença */}
        <View
          style={[
            styles.cardKpi,
            styles.cardKpiDestaque,
            {
              backgroundColor: isDarkMode ? '#1E3A8A20' : '#EFF6FF',
              borderColor: isDarkMode ? '#3B82F6' : '#93C5FD',
            },
          ]}
        >
          <Text style={[styles.labelKpi, { color: isDarkMode ? '#94A3B8' : '#475569' }]}>
            Média de Presentes / Aula
          </Text>
          <Text style={[styles.valorKpi, { color: theme.text || (isDarkMode ? '#F8FAFC' : '#0F172A') }]}>
            {kpisGerais.mediaPresenca}{' '}
            <Text style={[styles.subValorKpi, { color: isDarkMode ? '#64748B' : '#64748B' }]}>
              / {kpisGerais.totalMatriculados} alunos
            </Text>
          </Text>
          <Text style={[styles.badgeKpi, { color: isDarkMode ? '#60A5FA' : '#2563EB' }]}>
            {kpisGerais.totalAulas} aula(s)/lição(ões) registrada(s)
          </Text>
        </View>

        {/* Card Destaque: Total Geral de Ofertas de Todas as Classes */}
        <View
          style={[
            styles.cardKpi,
            styles.cardKpiDestaque,
            {
              backgroundColor: isDarkMode ? '#14532D30' : '#F0FDF4',
              borderColor: isDarkMode ? '#22C55E' : '#86EFAC',
            },
          ]}
        >
          <Text style={[styles.labelKpi, { color: isDarkMode ? '#86EFAC' : '#166534' }]}>
            Total de Ofertas (Todas as Classes)
          </Text>
          <Text style={[styles.valorKpi, { color: '#16A34A' }]}>
            {formatarMoeda(kpisGerais.totalOfertas)}
          </Text>
          <Text style={[styles.subTextKpi, { color: isDarkMode ? '#94A3B8' : '#475569' }]}>
            Adultos, Jovens, Juniores e Criança
          </Text>

          <View style={[styles.divisorClasses, { borderTopColor: isDarkMode ? '#16653460' : '#BBF7D0' }]}>
            {CLASSES_OFERTA.map((classe) => (
              <View key={classe} style={styles.linhaClasseOferta}>
                <Text style={[styles.nomeClasseOferta, { color: isDarkMode ? '#E2E8F0' : '#1E293B' }]}>
                  {classe}
                </Text>
                <Text style={[styles.valorClasseOferta, { color: '#16A34A' }]}>
                  {formatarMoeda(kpisGerais.ofertasPorClasse?.[classe] || 0)}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Card Bíblias */}
        <View
          style={[
            styles.cardKpi,
            {
              backgroundColor: theme.card || (isDarkMode ? '#1E293B' : '#FFFFFF'),
              borderColor: theme.border || (isDarkMode ? '#334155' : '#E2E8F0'),
            },
          ]}
        >
          <Text style={[styles.labelKpi, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>Total Bíblias</Text>
          <Text style={[styles.valorKpi, { color: '#F59E0B' }]}>{kpisGerais.totalBiblias}</Text>
          <Text style={[styles.subTextKpi, { color: isDarkMode ? '#64748B' : '#94A3B8' }]}>Acumulado total</Text>
        </View>

        {/* Card Revistas */}
        <View
          style={[
            styles.cardKpi,
            {
              backgroundColor: theme.card || (isDarkMode ? '#1E293B' : '#FFFFFF'),
              borderColor: theme.border || (isDarkMode ? '#334155' : '#E2E8F0'),
            },
          ]}
        >
          <Text style={[styles.labelKpi, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>Total Revistas</Text>
          <Text style={[styles.valorKpi, { color: '#A855F7' }]}>{kpisGerais.totalRevistas}</Text>
          <Text style={[styles.subTextKpi, { color: isDarkMode ? '#64748B' : '#94A3B8' }]}>Acumulado total</Text>
        </View>
      </View>

      <Text
        style={[
          styles.sectionTitle,
          {
            marginTop: 16,
            marginBottom: 8,
            color: theme.text || (isDarkMode ? '#F1F5F9' : '#0F172A'),
          },
        ]}
      >
        📅 Relatório Detalhado por Lição/Data
      </Text>
    </View>
  );

  return (
    <SafeAreaView
      style={[
        styles.container,
        { backgroundColor: theme.background || (isDarkMode ? '#0F172A' : '#F8FAFC') },
      ]}
    >
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

      {/* Cabeçalho da Tela com Botão de Voltar */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={handleVoltar}
          style={[
            styles.backBtn,
            {
              backgroundColor: isDarkMode ? '#1E293B' : '#E2E8F0',
              borderColor: theme.border || (isDarkMode ? '#334155' : '#CBD5E1'),
            },
          ]}
        >
          <Ionicons
            name="arrow-back"
            size={20}
            color={isDarkMode ? '#F8FAFC' : '#0F172A'}
          />
        </TouchableOpacity>

        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={[styles.title, { color: theme.text || (isDarkMode ? '#F8FAFC' : '#0F172A') }]}>
            Relatório de Lições
          </Text>
          <Text style={[styles.sub, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
            Acompanhamento por data de aula na EBD
          </Text>
        </View>

        <TouchableOpacity
          onPress={toggleTheme}
          style={[
            styles.themeBtn,
            {
              backgroundColor: isDarkMode ? '#1E293B' : '#E2E8F0',
              borderColor: theme.border || (isDarkMode ? '#334155' : '#CBD5E1'),
            },
          ]}
        >
          <Ionicons
            name={isDarkMode ? 'sunny' : 'moon'}
            size={20}
            color={isDarkMode ? '#F59E0B' : '#6366F1'}
          />
        </TouchableOpacity>
      </View>

      {loading && !refreshing ? (
        <ActivityIndicator size="large" color="#2563EB" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={relatorioLicoes}
          keyExtractor={(item) => String(item.data)}
          ListHeaderComponent={renderHeaderComponent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={isDarkMode ? '#60A5FA' : '#2563EB'}
              colors={[isDarkMode ? '#60A5FA' : '#2563EB']}
            />
          }
          contentContainerStyle={{ paddingBottom: 20 }}
          renderItem={({ item }) => {
            const totalAlunos = item.totalPresentes + item.totalAusentes;
            const pctAusentes = totalAlunos > 0 ? 100 - item.pctFrequencia : 0;

            return (
              <View
                style={[
                  styles.cardLicao,
                  {
                    backgroundColor: theme.card || (isDarkMode ? '#1E293B' : '#FFFFFF'),
                    borderColor: theme.border || (isDarkMode ? '#334155' : '#E2E8F0'),
                  },
                ]}
              >
                <View
                  style={[
                    styles.headerLicao,
                    { borderBottomColor: isDarkMode ? '#334155' : '#F1F5F9' },
                  ]}
                >
                  <View
                    style={[
                      styles.badgeData,
                      { backgroundColor: isDarkMode ? '#1E3A8A' : '#DBEAFE' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.textoData,
                        { color: isDarkMode ? '#93C5FD' : '#1E40AF' },
                      ]}
                    >
                      📅 Aula: {formatarData(item.data)}
                    </Text>
                  </View>
                  <Text style={styles.pctFrequencia}>{item.pctFrequencia}% Presença</Text>
                </View>

                <View style={styles.areaGrafico}>
                  <GraficoPizza
                    presentes={item.totalPresentes}
                    ausentes={item.totalAusentes}
                    size={100}
                    isDarkMode={isDarkMode}
                  />

                  <View style={styles.legendaContainer}>
                    <View style={styles.legendaItem}>
                      <View style={[styles.legendaCor, { backgroundColor: '#22C55E' }]} />
                      <Text
                        style={[
                          styles.legendaTexto,
                          { color: theme.text || (isDarkMode ? '#E2E8F0' : '#0F172A') },
                        ]}
                      >
                        Presentes: {item.totalPresentes} ({item.pctFrequencia}%)
                      </Text>
                    </View>

                    <View style={styles.legendaItem}>
                      <View style={[styles.legendaCor, { backgroundColor: '#EF4444' }]} />
                      <Text
                        style={[
                          styles.legendaTexto,
                          { color: theme.text || (isDarkMode ? '#E2E8F0' : '#0F172A') },
                        ]}
                      >
                        Ausentes: {item.totalAusentes} ({pctAusentes}%)
                      </Text>
                    </View>

                    <Text
                      style={[
                        styles.legendaTotal,
                        { color: isDarkMode ? '#94A3B8' : '#64748B' },
                      ]}
                    >
                      Total registrado: {totalAlunos}
                    </Text>

                    <Text style={styles.ofertaDiaTexto}>
                      Ofertas da lição: {formatarMoeda(item.totalOfertaDia)}
                    </Text>
                  </View>
                </View>

                <View style={styles.detalhesLicaoGrid}>
                  <View style={styles.colunaMetrica}>
                    <Text style={[styles.labelMetrica, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
                      Presentes
                    </Text>
                    <Text style={[styles.valorMetrica, { color: '#22C55E' }]}>
                      {item.totalPresentes}
                    </Text>
                  </View>

                  <View style={styles.colunaMetrica}>
                    <Text style={[styles.labelMetrica, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
                      Ausentes
                    </Text>
                    <Text style={[styles.valorMetrica, { color: '#EF4444' }]}>
                      {item.totalAusentes}
                    </Text>
                  </View>

                  <View style={styles.colunaMetrica}>
                    <Text style={[styles.labelMetrica, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
                      Bíblias
                    </Text>
                    <Text style={[styles.valorMetrica, { color: '#F59E0B' }]}>
                      {item.qtdBiblias}
                    </Text>
                  </View>

                  <View style={styles.colunaMetrica}>
                    <Text style={[styles.labelMetrica, { color: isDarkMode ? '#94A3B8' : '#64748B' }]}>
                      Revistas
                    </Text>
                    <Text style={[styles.valorMetrica, { color: '#A855F7' }]}>
                      {item.qtdRevistas}
                    </Text>
                  </View>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <Text style={[styles.emptyText, { color: isDarkMode ? '#64748B' : '#94A3B8' }]}>
              Nenhuma lição registrada até o momento.
            </Text>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 10 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: { fontSize: 20, fontWeight: 'bold' },
  sub: { marginTop: 2, fontSize: 12 },
  backBtn: {
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  themeBtn: {
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  dashboardContainer: { marginBottom: 10 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 10 },
  gridKpi: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  cardKpi: {
    width: '48%',
    padding: 12,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    elevation: 1,
  },
  cardKpiDestaque: { width: '100%' },
  labelKpi: { fontSize: 12, fontWeight: '500' },
  valorKpi: { fontSize: 22, fontWeight: 'bold', marginVertical: 2 },
  subValorKpi: { fontSize: 13, fontWeight: 'normal' },
  badgeKpi: { fontSize: 11, fontWeight: 'bold', marginTop: 2 },
  subTextKpi: { fontSize: 11, marginTop: 2 },

  divisorClasses: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 4,
  },
  linhaClasseOferta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nomeClasseOferta: {
    fontSize: 12,
    fontWeight: '600',
  },
  valorClasseOferta: {
    fontSize: 12,
    fontWeight: '700',
  },

  cardLicao: {
    padding: 14,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    elevation: 1,
  },
  headerLicao: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
  },
  badgeData: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  textoData: { fontWeight: 'bold', fontSize: 13 },
  pctFrequencia: { fontSize: 14, fontWeight: 'bold', color: '#22C55E' },

  areaGrafico: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    marginBottom: 14,
  },
  legendaContainer: { flexShrink: 1, gap: 6 },
  legendaItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendaCor: { width: 12, height: 12, borderRadius: 6 },
  legendaTexto: { fontSize: 13, fontWeight: '500' },
  legendaTotal: { fontSize: 11, marginTop: 2 },
  ofertaDiaTexto: { fontSize: 12, fontWeight: '700', color: '#16A34A', marginTop: 2 },

  detalhesLicaoGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  colunaMetrica: {
    alignItems: 'center',
    flex: 1,
  },
  labelMetrica: { fontSize: 11, marginBottom: 2 },
  valorMetrica: { fontSize: 16, fontWeight: 'bold' },

  emptyText: { textAlign: 'center', marginTop: 30 },
});