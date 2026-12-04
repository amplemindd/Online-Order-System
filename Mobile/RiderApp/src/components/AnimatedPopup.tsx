import React, {useEffect, useRef} from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Easing,
} from 'react-native';

interface Props {
  visible: boolean;
  type?: 'success' | 'confirm';
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
  onClose: () => void;
}

const AnimatedPopup: React.FC<Props> = ({
  visible,
  type = 'success',
  title,
  message,
  confirmText = 'Continue',
  cancelText = 'Cancel',
  onConfirm,
  onClose,
}) => {
  const scale = useRef(new Animated.Value(0.7)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    if (visible) {
      scale.setValue(0.7);
      opacity.setValue(0);
      ring.setValue(0.5);

      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1,
          friction: 5,
          tension: 65,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.loop(
          Animated.sequence([
            Animated.timing(ring, {
              toValue: 1,
              duration: 900,
              easing: Easing.out(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(ring, {
              toValue: 0.5,
              duration: 900,
              useNativeDriver: true,
            }),
          ]),
        ),
      ]).start();
    }
  }, [visible]);

  const isSuccess = type === 'success';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.card,
            {
              opacity,
              transform: [{scale}],
            },
          ]}>
          <TouchableOpacity
            style={styles.close}
            onPress={onClose}>
            <Text style={styles.closeText}>×</Text>
          </TouchableOpacity>

          <View style={styles.iconArea}>
            <Animated.View
              style={[
                styles.ring,
                {
                  transform: [{scale: ring}],
                  opacity: ring,
                },
              ]}
            />

            <View style={styles.iconCircle}>
              <Text style={styles.icon}>
                {isSuccess ? '✓' : '?'}
              </Text>
            </View>
          </View>

          <Text style={styles.sparkle}>✦　✧　✦</Text>

          <Text style={styles.title}>{title}</Text>

          <Text style={styles.message}>{message}</Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={isSuccess ? onClose : onConfirm}
            activeOpacity={0.85}>
            <Text style={styles.primaryText}>{confirmText}</Text>
          </TouchableOpacity>

          {!isSuccess && (
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={onClose}>
              <Text style={styles.cancelText}>{cancelText}</Text>
            </TouchableOpacity>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
};

export default AnimatedPopup;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 35, 18, 0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 25,
    alignItems: 'center',
    elevation: 15,
  },
  close: {
    alignSelf: 'flex-end',
    backgroundColor: '#F0F5F0',
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 23,
    color: '#55715A',
  },
  iconArea: {
    width: 110,
    height: 110,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
  },
  ring: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#DDF3E1',
  },
  iconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#168A3D',
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    fontSize: 42,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  sparkle: {
    color: '#75B982',
    fontSize: 19,
    marginTop: 10,
  },
  title: {
    fontSize: 23,
    fontWeight: '800',
    color: '#194B29',
    textAlign: 'center',
    marginTop: 12,
  },
  message: {
    fontSize: 14,
    color: '#718174',
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 10,
    marginBottom: 24,
  },
  primaryButton: {
    backgroundColor: '#168A3D',
    width: '100%',
    padding: 15,
    borderRadius: 15,
    alignItems: 'center',
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  cancelButton: {
    padding: 12,
  },
  cancelText: {
    color: '#718174',
    fontWeight: '600',
  },
});
