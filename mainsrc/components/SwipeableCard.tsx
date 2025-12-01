import React, { useRef, useMemo, useEffect } from 'react';
import { Animated, Image, PanResponder, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { getWesternZodiacIcon, getChineseZodiacEmoji } from '../lib/utils/zodiacIcons';

type SwipeableCardProps = {
  item: {
    id: string;
    photoUrl: string | null;
    firstName: string | null;
    lastName: string | null;
    age: number | null;
    country: string | null;
    westernSign: string | null;
    chineseSign: string | null;
    compatibility: number;
    westernCompatibility: number;
    chineseCompatibility: number;
    isInHotlist: boolean;
    bio: string | null;
  };
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onHeartPress?: () => void;
  onMessagePress?: () => void;
  onCardPress?: () => void;
  index: number;
  totalCards: number;
};

const getCountryFlag = (country: string | null): string => {
  if (country === 'Philippines') return '🇵🇭';
  if (country === 'Thailand') return '🇹🇭';
  return '🏳️';
};

export const SwipeableCard: React.FC<SwipeableCardProps> = ({
  item,
  onSwipeLeft,
  onSwipeRight,
  onHeartPress,
  onMessagePress,
  onCardPress,
  index,
  totalCards,
}) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const hasMoved = useRef(false);
  const rotate = translateX.interpolate({
    inputRange: [-200, 0, 200],
    outputRange: ['-30deg', '0deg', '30deg'],
    extrapolate: 'clamp',
  });

  // Reset position when card becomes the top card (index 0) - instant reset without animation
  useEffect(() => {
    if (index === 0) {
      // Reset immediately without animation for instant response
      translateX.setValue(0);
      translateY.setValue(0);
      hasMoved.current = false;
    }
  }, [index, translateX, translateY]);

  // Recreate pan responder when index changes to ensure it responds correctly
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => index === 0,
        onMoveShouldSetPanResponder: (_, gesture) => {
          if (index !== 0) return false;
          const dx = Math.abs(gesture.dx);
          const dy = Math.abs(gesture.dy);
          return dx > 5 || dy > 5;
        },
        onPanResponderGrant: () => {
          hasMoved.current = false;
        },
        onPanResponderMove: (_, gesture) => {
          const dx = Math.abs(gesture.dx);
          const dy = Math.abs(gesture.dy);
          // Only mark as moved if there's significant movement
          if (dx > 10 || dy > 10) {
            hasMoved.current = true;
          }
          translateX.setValue(gesture.dx);
          translateY.setValue(gesture.dy);
        },
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dx > 120) {
            // Swipe right
            Animated.parallel([
              Animated.spring(translateX, {
                toValue: 500,
                useNativeDriver: true,
              }),
              Animated.spring(translateY, {
                toValue: gesture.dy,
                useNativeDriver: true,
              }),
            ]).start(() => {
              onSwipeRight?.();
            });
          } else if (gesture.dx < -120) {
            // Swipe left
            Animated.parallel([
              Animated.spring(translateX, {
                toValue: -500,
                useNativeDriver: true,
              }),
              Animated.spring(translateY, {
                toValue: gesture.dy,
                useNativeDriver: true,
              }),
            ]).start(() => {
              onSwipeLeft?.();
            });
          } else {
            // Snap back
            Animated.parallel([
              Animated.spring(translateX, {
                toValue: 0,
                useNativeDriver: true,
              }),
              Animated.spring(translateY, {
                toValue: 0,
                useNativeDriver: true,
              }),
            ]).start();
            // Trigger card press if it was a tap (minimal movement)
            // Increased threshold to 20px to be more forgiving
            if (!hasMoved.current && Math.abs(gesture.dx) < 20 && Math.abs(gesture.dy) < 20) {
              onCardPress?.();
            }
          }
        },
      }),
    [index, translateX, translateY, onSwipeRight, onSwipeLeft, onCardPress],
  );

  const stackedTranslateY = index * 12;
  const stackedScale = Math.max(0.86, 1 - index * 0.04);

  const westernScore = item.westernCompatibility ?? item.compatibility;
  const chineseScore = item.chineseCompatibility ?? item.compatibility;

  const cardStyle = useMemo(() => {
    const transforms: any[] = [];

    if (index === 0) {
      transforms.push({ translateX });
      transforms.push({ translateY });
      transforms.push({ rotate });
    }

    transforms.push({ translateY: stackedTranslateY });
    transforms.push({ scale: stackedScale });

    return {
      transform: transforms,
      opacity: index === 0 ? 1 : 0.92 - index * 0.05,
      zIndex: totalCards - index,
      elevation: totalCards - index,
    };
  }, [index, rotate, stackedScale, stackedTranslateY, totalCards, translateX, translateY]);

  return (
    <Animated.View
      style={[styles.card, cardStyle]}
      {...panResponder.panHandlers}
    >
      {item.photoUrl ? (
        <Image source={{ uri: item.photoUrl }} style={styles.photo} resizeMode="cover" />
      ) : (
        <View style={[styles.photo, styles.photoPlaceholder]} />
      )}
      <View style={styles.overlay} pointerEvents="box-none">
        <View style={styles.contentContainer}>
          {/* Left Column */}
          <View style={styles.leftColumn}>
           
            {/* First Name and Last Name Initial */}
            <View style={styles.nameRow}>
              {/* Country Flag */}
              {item.country && (
                <Text style={styles.countryFlag}>{getCountryFlag(item.country)+' '}</Text>
              )}
              <Text style={styles.firstName}>{item.firstName || 'Unknown'}</Text>
              {item.lastName && (
                <Text style={styles.lastNameInitial}> {item.lastName.charAt(0).toUpperCase()}.</Text>
              )}
              {item.age !== null && (
                <Text style={styles.age}> {item.age}</Text>
              )}
            </View>
            {/* Signs */}
            <View style={styles.signsRow}>
              {item.westernSign && (() => {
                const spec = getWesternZodiacIcon(item.westernSign);
                return (
                  <View style={styles.signGroup}>
                    {spec?.family === 'mci' && (
                      <MaterialCommunityIcons name={spec.name as any} size={16} color="#fff" />
                    )}
                    {spec?.family === 'fa5' && (
                      <FontAwesome5 name={spec.name as any} size={14} color="#fff" />
                    )}
                    <Text style={styles.sign}>{' '}{item.westernSign}</Text>
                  </View>
                );
              })()}
              {item.westernSign && item.chineseSign && (
                <Text style={styles.signSeparator}> | </Text>
              )}
              {item.chineseSign && (() => {
                const emoji = getChineseZodiacEmoji(item.chineseSign);
                return (
                  <View style={styles.signGroup}>
                    {!!emoji && <Text style={styles.sign}>{emoji}</Text>}
                    <Text style={styles.sign}>{' '}{item.chineseSign}</Text>
                  </View>
                );
              })()}
            </View>
            {/* Compatibility Percentage */}
            <View style={styles.compatibilityWrapper}>
              <Text style={styles.compatibility}>{item.compatibility}% Compatible</Text>
              <Text style={styles.compatibilityBreakdown}>
                {`Western ${westernScore}% · Chinese ${chineseScore}%`}
              </Text>
            </View>
            {/* Bio/About Section - Max 2 lines ellipsed */}
            {item.bio && (
              <Text style={styles.bio} numberOfLines={2} ellipsizeMode="tail">
                {item.bio}
              </Text>
            )}
          </View>
          
          {/* Right Column - Action Buttons */}
          <View style={styles.rightColumn}>
            <TouchableOpacity
              accessibilityLabel={item.isInHotlist ? 'Remove from hotlist' : 'Add to hotlist'}
              onPress={(e) => {
                e.stopPropagation();
                onHeartPress?.();
              }}
              style={[styles.actionButton, item.isInHotlist && styles.actionButtonActive]}
            >
              <Text style={styles.actionIcon}>❤️</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityLabel="Send message"
              onPress={(e) => {
                e.stopPropagation();
                onMessagePress?.();
              }}
              style={styles.actionButton}
            >
              <Text style={styles.actionIcon}>💬</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    width: '90%',
    maxWidth: 400,
    height: '75%',
    maxHeight: 600,
    alignSelf: 'center',
    borderRadius: 20,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  photoPlaceholder: {
    backgroundColor: '#e5e7eb',
  },
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(53, 5, 82, 0.77)',
    padding: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  contentContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  leftColumn: {
    flex: 1,
    paddingRight: 16,
  },
  countryFlag: {
    fontSize: 24,
    marginBottom: 6,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    marginBottom: 6,
  },
  firstName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
  },
  lastNameInitial: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    opacity: 0.9,
  },
  age: {
    fontSize: 18,
    color: '#fff',
    opacity: 0.9,
  },
  signsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    flexWrap: 'wrap',
  },
  signGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sign: {
    fontSize: 18,
    color: '#fff',
    opacity: 0.9,
  },
  signIcon: {
    opacity: 0.9,
  },
  signSeparator: {
    fontSize: 16,
    marginHorizontal: 4,
    color: '#fff',
    opacity: 0.1,
  },
  compatibility: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
    fontWeight: '600',
    marginTop: 2,
  },
  compatibilityWrapper: {
    marginTop: 2,
  },
  compatibilityBreakdown: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2,
  },
  bio: {
    fontSize: 13,
    color: '#fff',
    opacity: 0.85,
    lineHeight: 18,
    marginTop: 8,
    maxHeight: 36, // 2 lines * 18 line height
  },
  rightColumn: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
    paddingTop: 4, // Align with first three info items
  },
  actionButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  actionButtonActive: {
    backgroundColor: 'rgba(220, 38, 38, 0.3)',
    borderColor: '#dc2626',
  },
  actionIcon: {
    fontSize: 22,
  },
});

