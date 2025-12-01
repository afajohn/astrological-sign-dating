import React, { useCallback, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { Button } from '../components/Button';

export const SignInScreen: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSignIn = useCallback(async () => {
    if (!email || !password) {
      Alert.alert('Missing info', 'Please enter email and password');
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setSubmitting(false);
    if (error) {
      Alert.alert('Sign-in failed', error.message);
    }
  }, [email, password]);

  const handleSignUp = useCallback(async () => {
    if (!email || !password) {
      Alert.alert('Missing info', 'Please enter email and password');
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.auth.signUp({ email, password });
    setSubmitting(false);
    if (error) {
      Alert.alert('Sign-up failed', error.message);
      return;
    }
    Alert.alert('Check your email', 'We sent you a confirmation link.');
  }, [email, password]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
          <Text accessibilityRole="header" style={{ fontSize: 32, fontWeight: '700', marginBottom: 8, color: '#111827' }}>
            Welcome Back
          </Text>
          <Text style={{ fontSize: 16, color: '#6b7280', marginBottom: 40, textAlign: 'center' }}>
            Sign in to continue your cosmic journey
          </Text>
          
          <View style={{ width: '100%', marginBottom: 20 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: '#374151', marginBottom: 8 }}>Email</Text>
            <TextInput
              accessibilityLabel="Email"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              placeholder="Enter your email"
              placeholderTextColor="#9ca3af"
              value={email}
              onChangeText={setEmail}
              style={{
                width: '100%',
                borderWidth: 2,
                borderColor: '#d1d5db',
                borderRadius: 12,
                padding: 18,
                fontSize: 16,
                backgroundColor: '#f9fafb',
              }}
            />
          </View>

          <View style={{ width: '100%', marginBottom: 32 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: '#374151', marginBottom: 8 }}>Password</Text>
            <View style={{ position: 'relative' }}>
              <TextInput
                accessibilityLabel="Password"
                placeholder="Enter your password"
                placeholderTextColor="#9ca3af"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
                style={{
                  width: '100%',
                  borderWidth: 2,
                  borderColor: '#d1d5db',
                  borderRadius: 12,
                  padding: 18,
                  paddingRight: 50,
                  fontSize: 16,
                  backgroundColor: '#f9fafb',
                }}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: 16,
                  top: 0,
                  bottom: 0,
                  justifyContent: 'center',
                  alignItems: 'center',
                  width: 40,
                }}
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                accessibilityRole="button"
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Text style={{ fontSize: 18, color: '#6b7280' }}>
                  {showPassword ? '🙈' : '👁️'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <Button
            title={submitting ? 'Signing in…' : 'Sign In'}
            onPress={handleSignIn}
            disabled={submitting}
            loading={submitting}
            variant="primary"
            size="large"
            fullWidth
            accessibilityLabel="Sign in"
            style={{ marginBottom: 16 }}
          />
          <Button
            title={submitting ? 'Submitting…' : 'Create Account'}
            onPress={handleSignUp}
            disabled={submitting}
            loading={submitting}
            variant="secondary"
            size="large"
            fullWidth
            accessibilityLabel="Create account"
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default SignInScreen;


