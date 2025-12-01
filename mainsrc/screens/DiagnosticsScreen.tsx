import React, { useCallback, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';

type CheckResult = {
  name: string;
  ok: boolean;
  detail?: string;
};

export const DiagnosticsScreen: React.FC = () => {
  const [results, setResults] = useState<CheckResult[]>([]);
  const [running, setRunning] = useState(false);

  const bucket = useMemo(() => 'profile-photos', []);

  const handleRun = useCallback(async () => {
    setRunning(true);
    const items: CheckResult[] = [];
    try {
      // 1) Session
      const sessionRes = await supabase.auth.getSession();
      const sessionOk = Boolean(sessionRes.data.session);
      items.push({ name: 'Auth session', ok: sessionOk, detail: sessionOk ? 'Session present' : 'No session' });

      // 2) RLS-protected select (profiles table assumed; will show error if not present)
      try {
        const { error, data } = await supabase.from('profiles').select('*').limit(1);
        if (error) {
          items.push({ name: 'RLS select profiles', ok: false, detail: error.message });
        } else {
          items.push({ name: 'RLS select profiles', ok: true, detail: `Rows: ${data?.length ?? 0}` });
        }
      } catch (e: any) {
        items.push({ name: 'RLS select profiles', ok: false, detail: String(e?.message ?? e) });
      }

      // 3) Storage signed URL list for owned path prefix (user id)
      const userId = sessionRes.data.session?.user.id;
      if (userId) {
        try {
          const prefix = `${userId}`; // rely on path convention profile-photos/<userId>/...
          const { data, error } = await supabase.storage.from(bucket).list(prefix, { limit: 1 });
          if (error) {
            items.push({ name: 'Storage list (owned)', ok: false, detail: error.message });
          } else {
            const file = data?.[0]?.name;
            if (file) {
              const { data: signed, error: signErr } = await supabase.storage.from(bucket).createSignedUrl(`${prefix}/${file}`, 60);
              if (signErr) {
                items.push({ name: 'Storage signed URL', ok: false, detail: signErr.message });
              } else {
                items.push({ name: 'Storage signed URL', ok: true, detail: signed?.signedUrl ? 'OK' : 'No URL' });
              }
            } else {
              items.push({ name: 'Storage list (owned)', ok: true, detail: 'No files yet' });
            }
          }
        } catch (e: any) {
          items.push({ name: 'Storage list (owned)', ok: false, detail: String(e?.message ?? e) });
        }
      } else {
        items.push({ name: 'Storage check skipped', ok: true, detail: 'No user id' });
      }
    } finally {
      setResults(items);
      setRunning(false);
    }
  }, [bucket]);

  const handleExplain = useCallback(() => {
    Alert.alert(
      'Diagnostics',
      'Runs session, RLS, and storage checks.\nProfiles table is assumed; errors here help validate policies.'
    );
  }, []);

  const summary = useMemo(() => {
    if (results.length === 0) {
      return { label: 'No checks run yet', tone: 'info', passed: 0 };
    }
    const passed = results.filter((r) => r.ok).length;
    if (passed === results.length) {
      return { label: 'All checks passed', tone: 'success', passed };
    }
    if (passed === 0) {
      return { label: 'All checks failed', tone: 'error', passed };
    }
    return { label: `${passed} / ${results.length} checks passed`, tone: 'warn', passed };
  }, [results]);

  const getToneStyles = (tone: 'info' | 'success' | 'warn' | 'error') => {
    switch (tone) {
      case 'success':
        return styles.summarySuccess;
      case 'warn':
        return styles.summaryWarn;
      case 'error':
        return styles.summaryError;
      default:
        return styles.summaryInfo;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text accessibilityRole="header" style={styles.headerTitle}>Diagnostics</Text>
        <TouchableOpacity onPress={handleExplain} style={styles.helpButton}>
          <Text style={styles.helpText}>What is this?</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity
        accessibilityLabel="Run diagnostics"
        onPress={handleRun}
        disabled={running}
        style={[styles.runButton, running && styles.runButtonDisabled]}
      >
        <Text style={styles.runButtonText}>{running ? 'Running…' : 'Run checks'}</Text>
      </TouchableOpacity>
      <View style={[styles.summaryCard, getToneStyles(summary.tone)]}>
        <Text style={styles.summaryLabel}>{summary.label}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.resultsWrapper}>
        {results.length === 0 ? (
          <Text style={styles.placeholderText}>Tap “Run checks” to validate session, RLS, and storage policies.</Text>
        ) : (
          results.map((r, idx) => (
            <View key={`${r.name}-${idx}`} style={styles.resultRow}>
              <Text style={[styles.resultTitle, r.ok ? styles.resultPass : styles.resultFail]}>
                {r.ok ? 'PASS' : 'FAIL'} — {r.name}
              </Text>
              {!!r.detail && <Text style={styles.resultDetail}>{r.detail}</Text>}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
};

export default DiagnosticsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#fff',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  helpButton: {
    padding: 8,
  },
  helpText: {
    color: '#2563eb',
    fontWeight: '600',
  },
  runButton: {
    backgroundColor: '#111827',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  runButtonDisabled: {
    opacity: 0.6,
  },
  runButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  summaryCard: {
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  summaryInfo: {
    backgroundColor: '#eef2ff',
    borderWidth: 1,
    borderColor: '#c7d2fe',
  },
  summarySuccess: {
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#6ee7b7',
  },
  summaryWarn: {
    backgroundColor: '#fefce8',
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  summaryError: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  summaryLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  resultsWrapper: {
    paddingBottom: 24,
  },
  placeholderText: {
    color: '#6b7280',
    fontSize: 14,
  },
  resultRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  resultTitle: {
    fontWeight: '600',
  },
  resultPass: {
    color: '#047857',
  },
  resultFail: {
    color: '#dc2626',
  },
  resultDetail: {
    color: '#374151',
    marginTop: 4,
    fontSize: 13,
  },
});


