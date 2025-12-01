import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, BackHandler, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthSessionProvider } from './lib/auth/AuthSessionProvider';
import { useSupabaseAuth } from './lib/auth/useSupabaseAuth';
import { hasCompletedOnboarding, markOnboardingComplete, isEmailVerified } from './lib/auth/onboarding';
import SignInScreen from './screens/SignInScreen';
import OnboardingScreen from './screens/OnboardingScreen';
import ExploreScreen from './screens/ExploreScreen';
import HotlistScreen from './screens/HotlistScreen';
import ConversationsListScreen from './screens/ConversationsListScreen';
import { DailyQuotesScreen } from './screens/DailyQuotesScreen';
import { HomeScreen } from './screens/HomeScreen';
import ProfileScreen from './screens/ProfileScreen';
import ProfilePhotoScreen from './screens/ProfilePhotoScreen';
import ConversationScreen from './screens/ConversationScreen';
import { BottomTabNavigator } from './components/BottomTabNavigator';

type TabType = 'explore' | 'hotlist' | 'messages' | 'quotes' | 'profile';
type SubRoute = 'home' | 'edit' | 'photo';
type ConversationRoute = {
  conversationId?: string;
  targetUserId?: string;
  compatibility?: number;
} | null;

const AuthenticatedApp: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('explore');
  const [subRoute, setSubRoute] = useState<SubRoute>('home');
  const [conversationRoute, setConversationRoute] = useState<ConversationRoute>(null);

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    setSubRoute('home');
  };

  const handleNavigateToEdit = () => {
    setSubRoute('edit');
  };

  const handleNavigateToPhoto = () => {
    setSubRoute('photo');
  };

  const handleBackFromEdit = () => {
    setSubRoute('home');
  };

  const handleBackFromPhoto = () => {
    setSubRoute('home');
  };

  const handleNavigateToConversation = (
    firstParam?: string,
    secondParam?: string | number,
    thirdParam?: number
  ) => {
    // Detect pattern: if secondParam is a number, it's (targetUserId, compatibility)
    // Otherwise, it's (conversationId, targetUserId)
    if (typeof secondParam === 'number') {
      // Pattern: (targetUserId, compatibility)
      setConversationRoute({ 
        conversationId: undefined, 
        targetUserId: firstParam, 
        compatibility: secondParam 
      });
    } else {
      // Pattern: (conversationId, targetUserId, compatibility?)
      setConversationRoute({ 
        conversationId: firstParam, 
        targetUserId: secondParam as string | undefined, 
        compatibility: thirdParam 
      });
    }
  };

  const handleBackFromConversation = () => {
    setConversationRoute(null);
  };

  const renderScreen = () => {
    // Conversation screen takes priority
    if (conversationRoute) {
      return (
        <ConversationScreen
          conversationId={conversationRoute.conversationId}
          targetUserId={conversationRoute.targetUserId}
          compatibility={conversationRoute.compatibility}
          onBack={handleBackFromConversation}
        />
      );
    }

    if (activeTab === 'explore') {
      return <ExploreScreen onNavigateToConversation={handleNavigateToConversation} />;
    }

    if (activeTab === 'hotlist') {
      return <HotlistScreen />;
    }

    if (activeTab === 'messages') {
      return <ConversationsListScreen onNavigateToConversation={handleNavigateToConversation} />;
    }

    if (activeTab === 'quotes') {
      return <DailyQuotesScreen />;
    }

    if (activeTab === 'profile') {
      if (subRoute === 'edit') {
        return (
          <View style={{ flex: 1 }}>
            <ProfileScreen onBack={handleBackFromEdit} />
          </View>
        );
      }
      if (subRoute === 'photo') {
        return (
          <View style={{ flex: 1 }}>
            <ProfilePhotoScreen onBack={handleBackFromPhoto} />
          </View>
        );
      }
      return (
        <HomeScreen
          onNavigateToEdit={handleNavigateToEdit}
          onNavigateToPhoto={handleNavigateToPhoto}
          onNavigateToConversation={handleNavigateToConversation}
        />
      );
    }

    return null;
  };

  // Hide bottom nav when in a conversation screen
  const showBottomNav = !conversationRoute && (activeTab === 'explore' || activeTab === 'hotlist' || activeTab === 'messages' || activeTab === 'quotes' || (activeTab === 'profile' && subRoute === 'home'));

  // Handle Android back button
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      // If in conversation, go back
      if (conversationRoute) {
        handleBackFromConversation();
        return true; // Prevent default behavior
      }

      // If in sub-route (edit/photo), go back to home
      if (subRoute !== 'home') {
        setSubRoute('home');
        return true; // Prevent default behavior
      }

      // Otherwise, allow default Android behavior (minimize/close app)
      return false;
    });

    return () => backHandler.remove();
  }, [conversationRoute, subRoute]);

  return (
    <View style={styles.container}>
      {renderScreen()}
      {showBottomNav && (
        <BottomTabNavigator activeTab={activeTab} onTabChange={handleTabChange} />
      )}
    </View>
  );
};

const AuthGate: React.FC = () => {
  const { session, isLoading } = useSupabaseAuth();
  const [checkingOnboarding, setCheckingOnboarding] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!isLoading && session) {
        const user = session.user;
        
        // Only show onboarding if:
        // 1. Email is verified
        // 2. User hasn't completed onboarding yet
        if (isEmailVerified(user)) {
          const userId = user.id;
          const completed = await hasCompletedOnboarding(userId);
          if (mounted) {
            setShowOnboarding(!completed);
            setCheckingOnboarding(false);
          }
        } else {
          // Email not verified yet, don't show onboarding
          if (mounted) {
            setShowOnboarding(false);
            setCheckingOnboarding(false);
          }
        }
      } else if (!isLoading && !session) {
        // No session, no need to check onboarding
        if (mounted) {
          setCheckingOnboarding(false);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [session, isLoading]);

  const handleOnboardingComplete = async () => {
    if (session?.user?.id) {
      await markOnboardingComplete(session.user.id);
      setShowOnboarding(false);
    }
  };

  if (isLoading || checkingOnboarding) {
    return (
      <View style={styles.container}>
        <ActivityIndicator />
      </View>
    );
  }

  // Show onboarding only for verified new users who haven't completed it
  if (session && showOnboarding && isEmailVerified(session.user)) {
    return <OnboardingScreen onComplete={handleOnboardingComplete} />;
  }

  return session ? <AuthenticatedApp /> : <SignInScreen />;
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthSessionProvider>
        <AuthGate />
        <StatusBar style="auto" />
      </AuthSessionProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
});
