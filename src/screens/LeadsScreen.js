import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { supabase } from '../config/supabase';

function formatLabel(key) {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatValue(value) {
  if (value === null || value === undefined || value === '') {
    return '-';
  }

  if (typeof value === 'object') {
    return JSON.stringify(value);
  }

  return String(value);
}

function LeadCard({ lead, index }) {
  const title =
    lead.name ||
    lead.full_name ||
    lead.customer_name ||
    lead.company ||
    lead.email ||
    `Lead ${index + 1}`;

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {Object.entries(lead).map(([key, value]) => (
        <Text key={key} style={styles.cardRow}>
          <Text style={styles.cardLabel}>{formatLabel(key)}: </Text>
          {formatValue(value)}
        </Text>
      ))}
    </View>
  );
}

export default function LeadsScreen({ user }) {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [profile, setProfile] = useState(null);

  const loadLeads = useCallback(async ({ isRefreshing = false } = {}) => {
    if (!supabase) {
      setErrorMessage('Supabase is not configured yet.');
      setLeads([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (isRefreshing) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setErrorMessage('');

    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('id, role, email')
      .eq('id', user.id)
      .single();

    if (profileError) {
      setErrorMessage(profileError.message);
      setProfile(null);
      setLeads([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    setProfile(profileData);

    const role = profileData?.role?.toLowerCase?.() || '';

    let leadsQuery = supabase.from('leads').select('*');

    if (role !== 'admin') {
      leadsQuery = leadsQuery.eq('counsellor', profileData?.email || user.email);
    }

    const { data, error } = await leadsQuery;

    if (error) {
      setErrorMessage(error.message);
      setLeads([]);
    } else {
      setLeads(data ?? []);
    }

    setLoading(false);
    setRefreshing(false);
  }, [user.email, user.id]);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  const handleLogout = async () => {
    if (!supabase) {
      return;
    }

    const { error } = await supabase.auth.signOut();

    if (error) {
      setErrorMessage(error.message);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View>
            <Text style={styles.eyebrow}>Supabase</Text>
            <Text style={styles.title}>All Leads</Text>
          </View>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
            <Text style={styles.logoutButtonText}>Logout</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.subtitle}>
          Signed in as <Text style={styles.code}>{profile?.email || user.email}</Text>
          {' '}({profile?.role || 'user'}).
        </Text>
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color="#0f766e" />
          <Text style={styles.stateText}>Loading leads...</Text>
        </View>
      ) : errorMessage ? (
        <View style={styles.centerState}>
          <Text style={styles.errorTitle}>Could not load leads</Text>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : (
        <FlatList
          data={leads}
          keyExtractor={(item, index) =>
            item.id ? String(item.id) : `lead-${index}`
          }
          contentContainerStyle={[
            styles.listContent,
            leads.length === 0 && styles.emptyListContent,
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadLeads({ isRefreshing: true })}
              tintColor="#0f766e"
            />
          }
          renderItem={({ item, index }) => <LeadCard lead={item} index={index} />}
          ListEmptyComponent={
            <View style={styles.centerState}>
              <Text style={styles.emptyTitle}>No leads found</Text>
              <Text style={styles.stateText}>
                The query ran successfully but the table returned no rows.
              </Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f4f7f8',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 10,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: '#0f766e',
    marginBottom: 8,
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    color: '#0f172a',
  },
  subtitle: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
    color: '#475569',
  },
  code: {
    fontWeight: '700',
    color: '#0f172a',
  },
  logoutButton: {
    backgroundColor: '#dcf3ef',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  logoutButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f766e',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 12,
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#dbe4e8',
    shadowColor: '#0f172a',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    elevation: 2,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 10,
  },
  cardRow: {
    fontSize: 14,
    lineHeight: 21,
    color: '#334155',
    marginBottom: 4,
  },
  cardLabel: {
    fontWeight: '700',
    color: '#0f172a',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  stateText: {
    marginTop: 10,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    color: '#64748b',
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
  },
  errorTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#991b1b',
    marginBottom: 6,
  },
  errorText: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    color: '#b91c1c',
  },
});
