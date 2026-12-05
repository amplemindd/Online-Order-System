import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Lucide } from '@react-native-vector-icons/lucide/static';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest } from '../services/api';

interface EarningsScreenProps {
  onBack: () => void;
}

type Period = 'Today' | 'Week' | 'Month';

interface ChartItem {
  label: string;
  orders: number;
  earnings: number;
}

interface Transaction {
  order_id: number;
  delivered_at: string;
  earning_amount: number;
}

interface EarningsResponse {
  success: boolean;
  summary: {
    totalEarnings: number;
    totalOrders: number;
    averageEarning: number;
  };
  chartData: ChartItem[];
  transactions: Transaction[];
}

const EarningsScreen: React.FC<EarningsScreenProps> = ({ onBack }) => {
  const [selectedPeriod, setSelectedPeriod] = useState<Period>('Today');

  const [earnings, setEarnings] = useState<EarningsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showDetails, setShowDetails] = useState(false);

  const formatCurrency = (amount: number) =>
    `₹${Number(amount || 0).toLocaleString('en-IN')}`;

  const fetchEarnings = async (period: Period) => {
    try {
      setLoading(true);
      setError('');

      const token = await AsyncStorage.getItem('riderToken');

      if (!token) {
        throw new Error('Please log in again to view your earnings.');
      }

      const periodValue = period.toLowerCase();

      const response = (await apiRequest(
        `/rider/earnings?period=${periodValue}`,
        { method: 'GET' },
        token,
      )) as EarningsResponse;

      setEarnings(response);
    } catch (err: any) {
      console.error('Earnings fetch error:', err);
      setError(err.message || 'Unable to load earnings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEarnings(selectedPeriod);
  }, [selectedPeriod]);

  const chartData = earnings?.chartData || [];

  const maximumEarning = Math.max(
    ...chartData.map(item => Number(item.earnings)),
    0,
  );

  const getBarHeight = (amount: number) => {
    if (maximumEarning === 0) return 5;

    return Math.max(5, (amount / maximumEarning) * 110);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack}>
            <Lucide name="arrow-left" size={24} color="#222222" />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>My Earnings</Text>

          <TouchableOpacity onPress={() => fetchEarnings(selectedPeriod)}>
            <Lucide name="refresh-cw" size={22} color="#222222" />
          </TouchableOpacity>
        </View>

        <View style={styles.filterContainer}>
          {(['Today', 'Week', 'Month'] as Period[]).map(period => (
            <TouchableOpacity
              key={period}
              style={[
                styles.filterButton,
                selectedPeriod === period && styles.activeFilter,
              ]}
              onPress={() => setSelectedPeriod(period)}
            >
              <Text
                style={[
                  styles.filterText,
                  selectedPeriod === period && styles.activeFilterText,
                ]}
              >
                {period}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#00852B" />
            <Text style={styles.loadingText}>Loading earnings...</Text>
          </View>
        ) : error ? (
          <View style={styles.messageCard}>
            <Text style={styles.errorText}>{error}</Text>

            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => fetchEarnings(selectedPeriod)}
            >
              <Text style={styles.retryText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.earningsCard}>
                <Text style={styles.earningsAmount}>
                  {formatCurrency(earnings?.summary.totalEarnings || 0)}
                </Text>

                <Text style={styles.earningsLabel}>Total Earnings</Text>
            </View>
            <View style={styles.chartCard}>
              <View style={styles.chartHeader}>
                <Text style={styles.chartTitle}>Earnings Overview</Text>
                <Text style={styles.chartSubtitle}>
                  {selectedPeriod === 'Today'
                    ? 'Today'
                    : selectedPeriod === 'Week'
                      ? 'Last 7 Days'
                      : 'This Month'}
                </Text>
              </View>

              {chartData.length > 0 ? (
                <View style={styles.chart}>
                  {chartData.map((item, index) => (
                    <View key={index} style={styles.chartColumn}>
                      <View
                        style={[
                          styles.bar,
                          { height: getBarHeight(Number(item.earnings)) },
                        ]}
                      />
                      <Text style={styles.chartDay}>{item.label}</Text>
                    </View>
                  ))}
                </View>
              ) : (
                <View style={styles.emptyChart}>
                  <Text style={styles.emptyText}>
                    No earnings recorded for this period.
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.statsContainer}>
              <View style={styles.statsCard}>
                 <Text style={styles.statsLabel}>Total Orders</Text>

              <Text style={styles.statsValue}>
               {earnings?.summary.totalOrders || 0}
              </Text>
             </View>

             <View style={styles.statsCard}>
                <Text style={styles.statsLabel}>Avg per Order</Text>

              <Text style={styles.statsValue}>
               {formatCurrency(earnings?.summary.averageEarning || 0)}
              </Text>
             </View>
            </View>

             <TouchableOpacity
              style={styles.viewDetailsButton}
              onPress={() => setShowDetails(!showDetails)}
             >
              <Text style={styles.viewDetailsText}>
               {showDetails ? 'Hide Details' : 'View Details'}
              </Text>
             </TouchableOpacity>

             {showDetails && (
               <View style={styles.transactionSection}>
              <View style={styles.transactionHeader}>
                <Text style={styles.transactionTitle}>
                  Recent Transactions
                </Text>
              </View>

              {earnings?.transactions &&
              earnings.transactions.length > 0 ? (
                earnings.transactions.map((item, index) => (
                  <View key={`${item.order_id}-${index}`} style={styles.transactionCard}>
                    <View style={styles.transactionIcon}>
                      <Lucide name="wallet" size={21} color="#00852B" />
                    </View>

                    <View style={styles.transactionInfo}>
                      <Text style={styles.transactionId}>
                        #TM{item.order_id}
                      </Text>

                      <Text style={styles.transactionDate}>
                        {formatDate(item.delivered_at)}
                      </Text>
                    </View>

                    <Text style={styles.transactionAmount}>
                      +{formatCurrency(Number(item.earning_amount))}
                    </Text>
                  </View>
                ))
              ) : (
                <View style={styles.emptyTransactions}>
                  <Text style={styles.emptyText}>
                    No completed deliveries yet.
                  </Text>
                </View>
              )}
            </View>
          )}

          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  scrollContent: {
    paddingBottom: 25,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 17,
    backgroundColor: '#FFFFFF',
  },

  headerTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#17251B',
  },

  filterContainer: {
    flexDirection: 'row',
    backgroundColor: '#F0F2F0',
    marginHorizontal: 20,
    marginTop: 12,
    padding: 4,
    borderRadius: 25,
  },

  filterButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 22,
  },

  activeFilter: {
    backgroundColor: '#079638',
  },

  filterText: {
    fontSize: 14,
    color: '#303830',
    fontWeight: '500',
  },

  activeFilterText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  earningsCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginTop: 24,
    paddingVertical: 12,
    alignItems: 'center',
  },

  earningsLabel: {
    color: '#222222',
    fontSize: 16,
    fontWeight: '500',
    marginTop: 7,
  },

  earningsAmount: {
    color: '#17251B',
    fontSize: 34,
    fontWeight: 'bold',
  },

  earningsGrowth: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 7,
  },

  earningsGrowthText: {
    color: '#FFFFFF',
    fontSize: 12,
  },

  chartCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginTop: 15,
    paddingTop: 15,
    paddingBottom: 18,
    borderRadius: 0,
    borderTopWidth: 1,
    borderTopColor: '#E9EDE9',
    elevation: 0,
  },

  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  chartTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#203B28',
  },

  chartSubtitle: {
    fontSize: 12,
    color: '#087A32',
    fontWeight: '600',
  },

  chart: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 140,
    marginTop: 12,
  },

  chartColumn: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    flex: 1,
  },

  bar: {
    width: 21,
    backgroundColor: '#16A33A',
    borderRadius: 2,
  },

  chartDay: {
    fontSize: 11,
    color: '#737B73',
    marginTop: 9,
  },

  statsContainer: {
    flexDirection: 'column',
    marginHorizontal: 20,
    marginTop: 5,
    borderTopWidth: 1,
    borderTopColor: '#E9EDE9',
  },

  statsCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 17,
    paddingHorizontal: 4,
    borderRadius: 0,
    borderBottomWidth: 1,
    borderBottomColor: '#E9EDE9',
    elevation: 0,
  },

  statsIcon: {
    width: 0,
    height: 0,
  },

  statsValue: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#17251B',
  },

  statsLabel: {
    fontSize: 16,
    color: '#222222',
    fontWeight: '500',
  },

  viewDetailsButton: {
    backgroundColor: '#078C35',
    marginHorizontal: 20,
    marginTop: 22,
    paddingVertical: 14,
    borderRadius: 13,
    alignItems: 'center',
    elevation: 2,
  },

  viewDetailsText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  transactionSection: {
    marginHorizontal: 20,
    marginTop: 22,
    marginBottom: 20,
  },

  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },

  transactionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#203B28',
  },

  transactionCard: {
    backgroundColor: '#F7FAF7',
    padding: 14,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#EDF1ED',
  },

  transactionIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#EAF6ED',
    justifyContent: 'center',
    alignItems: 'center',
  },

  transactionInfo: {
    flex: 1,
    marginLeft: 12,
  },

  transactionId: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#203B28',
  },

  transactionDate: {
    fontSize: 11,
    color: '#819084',
    marginTop: 5,
  },

  transactionAmount: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#087A32',
  },

  loadingContainer: {
    padding: 65,
    alignItems: 'center',
  },

  loadingText: {
    marginTop: 13,
    color: '#647568',
    fontSize: 14,
  },

  messageCard: {
    backgroundColor: '#FFFFFF',
    margin: 18,
    padding: 24,
    borderRadius: 17,
    alignItems: 'center',
  },

  errorText: {
    color: '#D32F2F',
    textAlign: 'center',
    fontSize: 14,
  },

  retryButton: {
    backgroundColor: '#087A32',
    paddingHorizontal: 27,
    paddingVertical: 11,
    borderRadius: 12,
    marginTop: 17,
  },

  retryText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  emptyChart: {
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },

  emptyTransactions: {
    backgroundColor: '#F7FAF7',
    padding: 22,
    borderRadius: 13,
    alignItems: 'center',
  },

  emptyText: {
    color: '#819084',
    fontSize: 13,
    textAlign: 'center',
  },
});


export default EarningsScreen;