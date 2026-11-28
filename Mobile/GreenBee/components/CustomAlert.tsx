import React, {useEffect, useRef, useState} from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

type AlertButton = {
  text?: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
};

type AlertPayload = {
  title: string;
  message?: string;
  buttons?: AlertButton[];
};

const alertHosts: Array<(payload: AlertPayload | null) => void> = [];

const registerAlertHost = (handler: (payload: AlertPayload | null) => void) => {
  alertHosts.push(handler);
  return () => {
    const index = alertHosts.lastIndexOf(handler);
    if (index >= 0) alertHosts.splice(index, 1);
  };
};

export const Alert = {
  alert: (
    title: string,
    message?: string,
    buttons?: AlertButton[],
  ) => alertHosts[alertHosts.length - 1]?.({title, message, buttons}),
};

type AlertKind = 'success' | 'error' | 'warning' | 'info' | 'login' | 'cart';

const getKind = (title: string): AlertKind => {
  const value = title.toLowerCase();
  if (/success|added|thank you|placed|saved|updated|newsletter/.test(value)) return 'success';
  if (/failed|error|unable|connection|invalid|unavailable/.test(value)) return 'error';
  if (/warning|empty|missing|required|delete|remove|confirm/.test(value)) return 'warning';
  if (/login|welcome back|welcome to greenbee/.test(value)) return 'login';
  if (/cart/.test(value)) return 'cart';
  return 'info';
};

const visuals: Record<AlertKind, {emoji: string; eyebrow: string; tint: string}> = {
  success: {emoji: '✓', eyebrow: 'ALL DONE', tint: '#E5F7E9'},
  error: {emoji: '!', eyebrow: 'OOPS!', tint: '#FDECEC'},
  warning: {emoji: '⚠', eyebrow: 'PLEASE NOTE', tint: '#FFF4D9'},
  info: {emoji: '✦', eyebrow: 'GREENBEE UPDATE', tint: '#EAF3FF'},
  login: {emoji: '👋', eyebrow: 'WELCOME BACK', tint: '#E8F7E9'},
  cart: {emoji: '🛍️', eyebrow: 'GOOD CHOICE', tint: '#E8F7E9'},
};

export const CustomAlertHost: React.FC = () => {
  const [payload, setPayload] = useState<AlertPayload | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.82)).current;
  const iconScale = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const unregister = registerAlertHost(next => {
      setPayload(next);
      if (next) {
        opacity.setValue(0);
        scale.setValue(0.82);
        iconScale.setValue(0.5);
        requestAnimationFrame(() => {
          Animated.parallel([
            Animated.timing(opacity, {toValue: 1, duration: 180, useNativeDriver: true}),
            Animated.spring(scale, {toValue: 1, speed: 17, bounciness: 8, useNativeDriver: true}),
            Animated.spring(iconScale, {toValue: 1, speed: 14, bounciness: 12, useNativeDriver: true}),
          ]).start();
        });
      }
    });
    return unregister;
  }, [iconScale, opacity, scale]);

  const close = () => {
    Animated.parallel([
      Animated.timing(opacity, {toValue: 0, duration: 130, useNativeDriver: true}),
      Animated.timing(scale, {toValue: 0.92, duration: 130, useNativeDriver: true}),
    ]).start(() => setPayload(null));
  };

  if (!payload) return null;

  const kind = getKind(payload.title);
  const visual = visuals[kind];
  const buttons = payload.buttons?.length ? payload.buttons : [{text: 'Got it'}];

  return (
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={close}>
      <View style={styles.overlay}>
        <Animated.View style={[styles.scrim, {opacity}]} />
        <Animated.View style={[styles.card, {opacity, transform: [{scale}]}]}>
          <Pressable accessibilityRole="button" onPress={close} style={styles.close}>
            <Text style={styles.closeText}>×</Text>
          </Pressable>

          <View style={[styles.artArea, {backgroundColor: visual.tint}]}>
            <View style={styles.orbitOne} />
            <View style={styles.orbitTwo} />
            <Animated.View style={[styles.iconBubble, {transform: [{scale: iconScale}]}]}>
              <Text style={[styles.iconText, kind === 'success' && styles.successIcon]}>
                {visual.emoji}
              </Text>
            </Animated.View>
            <View style={styles.sparkleA}><Text style={styles.sparkleText}>✦</Text></View>
            <View style={styles.sparkleB}><Text style={styles.sparkleText}>✧</Text></View>
          </View>

          <View style={styles.content}>
            <Text style={styles.eyebrow}>{visual.eyebrow}</Text>
            <Text style={styles.title}>{payload.title}</Text>
            {!!payload.message && <Text style={styles.message}>{payload.message}</Text>}
            <View style={styles.actions}>
              {buttons.map((button, index) => {
                const isCancel = button.style === 'cancel';
                const isDanger = button.style === 'destructive';
                return (
                  <Pressable
                    key={`${button.text || 'action'}-${index}`}
                    onPress={() => {
                      close();
                      button.onPress?.();
                    }}
                    style={({pressed}) => [
                      styles.action,
                      isCancel && styles.cancelAction,
                      isDanger && styles.dangerAction,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={[styles.actionText, isCancel && styles.cancelText]}>
                      {button.text || 'Continue'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.brand}>GREENBEE  ·  FRESHNESS AT YOUR DOOR</Text>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28},
  scrim: {...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(8, 25, 14, 0.66)'},
  card: {width: '100%', maxWidth: 360, backgroundColor: '#FFFFFF', borderRadius: 28, overflow: 'hidden', elevation: 24},
  close: {position: 'absolute', zIndex: 5, right: 14, top: 14, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center'},
  closeText: {fontSize: 25, lineHeight: 28, color: '#24452D', fontWeight: '400'},
  artArea: {height: 154, alignItems: 'center', justifyContent: 'center', overflow: 'hidden'},
  orbitOne: {position: 'absolute', width: 190, height: 190, borderRadius: 95, borderWidth: 1, borderColor: 'rgba(35,139,69,0.12)'},
  orbitTwo: {position: 'absolute', width: 140, height: 140, borderRadius: 70, borderWidth: 1, borderColor: 'rgba(35,139,69,0.12)'},
  iconBubble: {width: 88, height: 88, borderRadius: 30, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', elevation: 8, shadowColor: '#1D6B36', shadowOpacity: 0.16, shadowRadius: 15, shadowOffset: {width: 0, height: 7}},
  iconText: {fontSize: 42, color: '#238B45', fontWeight: '800'},
  successIcon: {fontSize: 48},
  sparkleA: {position: 'absolute', left: '24%', top: 40},
  sparkleB: {position: 'absolute', right: '23%', bottom: 34},
  sparkleText: {fontSize: 24, color: '#7ABF61'},
  content: {paddingHorizontal: 24, paddingTop: 23, paddingBottom: 19, alignItems: 'center'},
  eyebrow: {fontSize: 10, letterSpacing: 2.1, fontWeight: '800', color: '#69A66A', marginBottom: 8},
  title: {fontSize: 21, lineHeight: 27, textAlign: 'center', fontWeight: '800', color: '#173F25'},
  message: {fontSize: 14, lineHeight: 21, color: '#68736B', textAlign: 'center', marginTop: 10},
  actions: {width: '100%', marginTop: 22, gap: 10},
  action: {minHeight: 49, borderRadius: 16, backgroundColor: '#238B35', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16},
  actionText: {fontSize: 15, fontWeight: '800', color: '#FFFFFF'},
  cancelAction: {backgroundColor: '#F1F5F1', borderWidth: 1, borderColor: '#E2EAE2'},
  cancelText: {color: '#45614B'},
  dangerAction: {backgroundColor: '#C93D3D'},
  pressed: {opacity: 0.82, transform: [{scale: 0.985}]},
  brand: {fontSize: 8, letterSpacing: 1.25, color: '#A2ADA3', fontWeight: '700', marginTop: 17},
});
