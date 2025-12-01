import React, { useCallback, useRef, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSupabaseAuth } from '../lib/auth/useSupabaseAuth';
import { deleteAccount } from '../lib/account/deleteAccount';
import { Button } from '../components/Button';

export const AccountSettingsScreen: React.FC = () => {
  const { session, signOut } = useSupabaseAuth();
  const userId = session?.user.id;
  const [deleting, setDeleting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const signOutInProgress = useRef(false);

  const handleDeleteAccount = useCallback(async () => {
    if (!userId) {
      Alert.alert('Error', 'User ID not found.');
      return;
    }

    Alert.alert(
      'Delete Account',
      'This will permanently delete your profile, photos, and all associated data. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            Alert.alert(
              'Final Confirmation',
              'Are you absolutely sure? All your data will be permanently deleted.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Yes, Delete',
                  style: 'destructive',
                  onPress: async () => {
                    try {
                      setDeleting(true);
                      await deleteAccount(userId);
                      Alert.alert('Account Deleted', 'Your account and data have been removed.');
                    } catch (e: any) {
                      Alert.alert('Deletion Failed', String(e?.message ?? e));
                    } finally {
                      setDeleting(false);
                    }
                  },
                },
              ],
            );
          },
        },
      ],
    );
  }, [userId]);

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: '600', marginBottom: 12 }}>
        Account Settings
      </Text>
      <Text style={{ color: '#6b7280', marginBottom: 24 }}>
        Manage your account and privacy settings.
      </Text>
      <View style={{ borderTopWidth: 1, borderTopColor: '#e5e7eb', paddingTop: 16, marginBottom: 24 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', marginBottom: 8 }}>Danger Zone</Text>
        <Text style={{ color: '#6b7280', marginBottom: 16 }}>
          Permanently delete your account and all associated data.
        </Text>
        <Button
          title="Delete Account"
          onPress={handleDeleteAccount}
          disabled={deleting}
          loading={deleting}
          variant="danger"
          fullWidth
          accessibilityLabel="Delete account"
        />
      </View>
      <View style={{ borderTopWidth: 1, borderTopColor: '#e5e7eb', paddingTop: 16 }}>
        <Button
        size="large"
          title="Sign Out"
          onPress={async () => {
            // Prevent multiple simultaneous signout attempts
            if (signOutInProgress.current || signingOut) {
              console.log('Sign out already in progress, ignoring press');
              return;
            }

            try {
              signOutInProgress.current = true;
              setSigningOut(true);
              
              console.log('Starting sign out...');
              await signOut();
              console.log('Sign out successful');
              
              // Sign out successful - AuthGate will handle navigation
              // Don't reset signingOut state as navigation will happen
            } catch (error: any) {
              console.error('Sign out error in UI:', error);
              setSigningOut(false);
              signOutInProgress.current = false;
              
              Alert.alert(
                'Sign Out Failed',
                error?.message || 'Failed to sign out. Please check your connection and try again.',
                [{ text: 'OK' }]
              );
            }
          }}
          variant="secondary"
          fullWidth
          disabled={signingOut || signOutInProgress.current}
          loading={signingOut}
          accessibilityLabel="Sign out"
        />
      </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default AccountSettingsScreen;

