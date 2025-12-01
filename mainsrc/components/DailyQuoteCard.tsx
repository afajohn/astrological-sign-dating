import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

type DailyQuoteCardProps = {
  quote: string;
  category: 'life' | 'career' | 'heartbreak' | 'finances' | 'losses' | 'health' | 'motivation';
  loading?: boolean;
};

const categoryLabels: Record<string, string> = {
  life: '✨ Life',
  career: '💼 Career',
  heartbreak: '💕 Love',
  finances: '💰 Finances',
  losses: '🌙 Transformation',
  health: '🌿 Health',
  motivation: '🔥 Motivation',
};

export const DailyQuoteCard: React.FC<DailyQuoteCardProps> = ({ quote, category, loading }) => {
  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.categoryLabel}>{categoryLabels[category] || category}</Text>
        <Text style={styles.loadingText}>Loading your daily guidance...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.categoryLabel}>{categoryLabels[category] || category}</Text>
      <Text style={styles.quoteText}>{quote}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#6366f1',
  },
  categoryLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6366f1',
    marginBottom: 8,
  },
  quoteText: {
    fontSize: 15,
    color: '#374151',
    lineHeight: 22,
  },
  loadingText: {
    fontSize: 14,
    color: '#9ca3af',
    fontStyle: 'italic',
  },
});

