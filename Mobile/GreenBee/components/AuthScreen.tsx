import { CustomAlertHost, Alert } from './CustomAlert';

import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@react-native-vector-icons/feather';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

type FieldProps = {
  icon: FeatherIconName;
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  rightAction?: React.ReactNode;
};

const AuthScreen: React.FC = () => {
  const [isRegister, setIsRegister] = useState(false);

  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login, register } = useAuth();

  const handleSubmit = async () => {
    if (isSubmitting) return;

    if (isRegister) {
      if (!fullName.trim() || !email.trim() || !phone.trim() || !password || !confirmPassword) {
        Alert.alert('Missing Details', 'Please fill in all the fields.');
        return;
      }
      if (password !== confirmPassword) {
        Alert.alert('Password Error', 'Passwords do not match.');
        return;
      }
      if (password.length < 8) {
        Alert.alert('Password Error', 'Password must be at least 8 characters.');
        return;
      }
      const nameParts = fullName.trim().split(/\s+/);
      if (nameParts.length < 2) {
        Alert.alert('Name Required', 'Please enter your first name and last name.');
        return;
      }
      if (!/^[0-9]{10}$/.test(phone.trim())) {
        Alert.alert('Phone Error', 'Please enter a valid 10-digit phone number.');
        return;
      }
    } else if (!email.trim() || !password) {
      Alert.alert('Missing Details', 'Please enter your email and password.');
      return;
    }

    try {
      setIsSubmitting(true);
      if (isRegister) {
        await register(fullName, email, phone, password);
        Alert.alert('GreenBee', 'Registration successful!');
      } else {
        await login(email, password);
        Alert.alert('Welcome to GreenBee!', 'You are now logged in successfully.');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Something went wrong. Please try again.';
      Alert.alert(isRegister ? 'Registration Failed' : 'Login Failed', message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // IMPORTANT:
  // These are render functions, NOT nested React components.
  // This prevents TextInput from remounting on every keystroke.

  const renderField = ({
    icon,
    placeholder,
    value,
    onChangeText,
    secureTextEntry = false,
    keyboardType = 'default',
    rightAction,
  }: FieldProps) => {
    return (
      <View style={styles.inputContainer}>
        <Feather name={icon} size={19} color="#176044" />

        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor="#858585"
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize="none"
          autoCorrect={false}
          blurOnSubmit={false}
          returnKeyType="next"
        />

        {rightAction}
      </View>
    );
  };

  const renderBrand = () => (
    <View style={styles.brandContainer}>
      <View style={styles.logoRow}>
        <Text style={styles.logoText}>GreenBee</Text>
        <Text style={styles.logoLeaf}>🌱</Text>
      </View>

      <View style={styles.logoUnderline} />

      <Text style={styles.tagline}>
        Freshness at your doorstep
        <Text style={styles.heart}> ♡</Text>
      </Text>
    </View>
  );

  const renderGreenButton = (title: string) => (
    <TouchableOpacity
      style={[styles.greenButton, isSubmitting && { opacity: 0.7 }]}
      activeOpacity={0.85}
      onPress={handleSubmit}
      disabled={isSubmitting}
    >
      {isSubmitting ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <>
          <Text style={styles.greenButtonText}>{title}</Text>
          <Feather name="arrow-right" size={20} color="#FFFFFF" />
        </>
      )}
    </TouchableOpacity>
  );

  const renderDivider = () => (
    <View style={styles.dividerContainer}>
      <View style={styles.dividerLine} />
      <Text style={styles.orText}>OR</Text>
      <View style={styles.dividerLine} />
    </View>
  );

  const renderGoogleButton = () => (
    <TouchableOpacity
      style={styles.socialButton}
      activeOpacity={0.8}
      onPress={() =>
        Alert.alert('Google Sign-In', 'Connect Google authentication here.')
      }
    >
      <Text style={styles.googleG}>G</Text>
      <Text style={styles.socialText}>Continue with Google</Text>
    </TouchableOpacity>
  );

  const renderAppleButton = () => (
    <TouchableOpacity
      style={styles.appleButton}
      activeOpacity={0.8}
      onPress={() =>
        Alert.alert('Apple Sign-In', 'Connect Apple authentication here.')
      }
    >
      <Text style={styles.appleIcon}>●</Text>
      <Text style={styles.appleText}>Continue with Apple</Text>
    </TouchableOpacity>
  );

  // Decorative light green leaves around the banner
  const renderSideLeaves = () => (
    <>
      <View style={styles.leftLeafOne} />
      <View style={styles.leftLeafTwo} />
      <View style={styles.leftLeafThree} />

      <View style={styles.rightLeafOne} />
      <View style={styles.rightLeafTwo} />
      <View style={styles.rightLeafThree} />
    </>
  );

  // Multiple overlapping curved layers
  const renderBannerCurve = () => (
    <View pointerEvents="none" style={styles.bannerCurveContainer}>
      <View style={styles.bannerCurveBack} />
      <View style={styles.bannerCurveFront} />
    </View>
  );

  const renderBottomDecoration = () => (
    <View pointerEvents="none" style={styles.bottomDecoration}>
      <View style={styles.bottomWaveBack} />
      <View style={styles.bottomWaveMiddle} />
      <View style={styles.bottomWaveFront} />

      <View style={styles.footerStem} />
      <View style={styles.footerLeafOne} />
      <View style={styles.footerLeafTwo} />
      <View style={styles.footerLeafThree} />
      <View style={styles.footerLeafFour} />
    </View>
  );

  const renderLoginScreen = () => (
    <>
      {renderBrand()}

      <View style={styles.heroContainer}>
        <Image
          source={require('../assets/images/loginvegie.png')}
          style={styles.heroImage}
          resizeMode="cover"
        />

        {renderSideLeaves()}
        {renderBannerCurve()}
      </View>

      <View style={styles.formSection}>
        <Text style={styles.heading}>Welcome Back!</Text>

        <Text style={styles.subHeading}>
          Log in to continue your healthy journey 🌿
        </Text>

        <View>
          {renderField({
            icon: 'user',
            placeholder: 'Email Address',
            value: email,
            onChangeText: setEmail,
            keyboardType: 'email-address',
          })}

          {renderField({
            icon: 'lock',
            placeholder: 'Password',
            value: password,
            onChangeText: setPassword,
            secureTextEntry: !showPassword,
            rightAction: (
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                hitSlop={10}
              >
                <Feather
                  name={showPassword ? 'eye' : 'eye-off'}
                  size={19}
                  color="#777777"
                />
              </TouchableOpacity>
            ),
          })}
        </View>

        <View style={styles.rememberRow}>
          <TouchableOpacity
            style={styles.rememberLeft}
            onPress={() => setRememberMe(!rememberMe)}
          >
            <View
              style={[
                styles.checkbox,
                rememberMe && styles.checkboxActive,
              ]}
            >
              {rememberMe && (
                <Feather name="check" size={13} color="#FFFFFF" />
              )}
            </View>

            <Text style={styles.rememberText}>Remember Me</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() =>
              Alert.alert(
                'Forgot Password',
                'Connect your password reset flow here.',
              )
            }
          >
            <Text style={styles.forgotText}>Forgot Password?</Text>
          </TouchableOpacity>
        </View>

        {renderGreenButton('Login')}

        {renderDivider()}

        <View style={styles.socialRow}>
          {renderGoogleButton()}
          {renderAppleButton()}
        </View>

        <View style={styles.bottomTextRow}>
          <Text style={styles.bottomText}>
            Don't have an account?{' '}
          </Text>

          <TouchableOpacity onPress={() => setIsRegister(true)}>
            <Text style={styles.registerLink}>Register</Text>
          </TouchableOpacity>
        </View>
      </View>

      {renderBottomDecoration()}
    </>
  );

  const renderRegisterScreen = () => (
    <>
      <View style={styles.registerHeader}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => setIsRegister(false)}
        >
          <Feather name="arrow-left" size={21} color="#14583D" />
        </TouchableOpacity>

        {renderBrand()}
      </View>

      <View style={styles.registerForm}>
        <Text style={styles.heading}>Create Your Account</Text>

        <Text style={styles.subHeading}>
          Join GreenBee for a healthier lifestyle 🌱
        </Text>

        <View>
          {renderField({
            icon: 'user',
            placeholder: 'Full Name',
            value: fullName,
            onChangeText: setFullName,
          })}

          {renderField({
            icon: 'mail',
            placeholder: 'Email Address',
            value: email,
            onChangeText: setEmail,
            keyboardType: 'email-address',
          })}

          {renderField({
            icon: 'phone',
            placeholder: 'Phone Number',
            value: phone,
            onChangeText: setPhone,
            keyboardType: 'phone-pad',
          })}

          {renderField({
            icon: 'lock',
            placeholder: 'Create Password',
            value: password,
            onChangeText: setPassword,
            secureTextEntry: !showPassword,
            rightAction: (
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                hitSlop={10}
              >
                <Feather
                  name={showPassword ? 'eye' : 'eye-off'}
                  size={19}
                  color="#777777"
                />
              </TouchableOpacity>
            ),
          })}

          {renderField({
            icon: 'lock',
            placeholder: 'Confirm Password',
            value: confirmPassword,
            onChangeText: setConfirmPassword,
            secureTextEntry: !showConfirmPassword,
            rightAction: (
              <TouchableOpacity
                onPress={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
                hitSlop={10}
              >
                <Feather
                  name={showConfirmPassword ? 'eye' : 'eye-off'}
                  size={19}
                  color="#777777"
                />
              </TouchableOpacity>
            ),
          })}
        </View>

        {renderGreenButton('Register')}

        {renderDivider()}

        {renderGoogleButton()}

        <Text style={styles.termsText}>
          By signing up, you agree to our
        </Text>

        <Text style={styles.termsLinks}>
          Terms & Conditions and Privacy Policy
        </Text>
      </View>

      {renderBottomDecoration()}
    </>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" />
      <CustomAlertHost />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          keyboardDismissMode="none"
          automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
        >
          <View style={styles.screen}>
            {isRegister ? renderRegisterScreen() : renderLoginScreen()}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },

  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
  },

  screen: {
  flexGrow: 1,
  minHeight: '100%',
  backgroundColor: '#FFFFFF',
  overflow: 'hidden',
  paddingBottom: 150,
  position: 'relative',
  },

  // BRAND
  brandContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 7,
    paddingBottom: 5,
  },

  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  logoText: {
    fontSize: 36,
    color: '#126342',
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: -2,
  },

  logoLeaf: {
    fontSize: 17,
    position: 'absolute',
    top: -9,
    right: 14,
  },

  logoUnderline: {
    width: 125,
    height: 2,
    backgroundColor: '#9BD35C',
    borderRadius: 10,
    marginTop: 0,
    transform: [{ rotate: '-3deg' }],
  },

  tagline: {
    fontSize: 12,
    color: '#555555',
    marginTop: 5,
    fontWeight: '500',
  },

  heart: {
    color: '#278A42',
    fontSize: 15,
  },

  // BANNER
  heroContainer: {
    width: '100%',
    height: 190,
    marginTop: 7,
    backgroundColor: '#EAF5E4',
    position: 'relative',
    overflow: 'hidden',
  },

  heroImage: {
    width: '100%',
    height: '100%',
  },

  // Side decorations
  leftLeafOne: {
    position: 'absolute',
    left: -13,
    top: 10,
    width: 29,
    height: 48,
    borderTopLeftRadius: 35,
    borderBottomRightRadius: 35,
    backgroundColor: '#BDE5A8',
    opacity: 0.75,
    transform: [{ rotate: '-32deg' }],
  },

  leftLeafTwo: {
    position: 'absolute',
    left: 7,
    top: 68,
    width: 20,
    height: 38,
    borderTopLeftRadius: 30,
    borderBottomRightRadius: 30,
    backgroundColor: '#D4EDC4',
    opacity: 0.8,
    transform: [{ rotate: '35deg' }],
  },

  leftLeafThree: {
    position: 'absolute',
    left: -9,
    bottom: 16,
    width: 22,
    height: 37,
    borderTopLeftRadius: 30,
    borderBottomRightRadius: 30,
    backgroundColor: '#C4E8AE',
    opacity: 0.7,
    transform: [{ rotate: '40deg' }],
  },

  rightLeafOne: {
    position: 'absolute',
    right: -13,
    top: 12,
    width: 29,
    height: 48,
    borderTopLeftRadius: 35,
    borderBottomRightRadius: 35,
    backgroundColor: '#BDE5A8',
    opacity: 0.75,
    transform: [{ rotate: '35deg' }],
  },

  rightLeafTwo: {
    position: 'absolute',
    right: 7,
    top: 69,
    width: 20,
    height: 38,
    borderTopLeftRadius: 30,
    borderBottomRightRadius: 30,
    backgroundColor: '#D4EDC4',
    opacity: 0.8,
    transform: [{ rotate: '-35deg' }],
  },

  rightLeafThree: {
    position: 'absolute',
    right: -9,
    bottom: 16,
    width: 22,
    height: 37,
    borderTopLeftRadius: 30,
    borderBottomRightRadius: 30,
    backgroundColor: '#C4E8AE',
    opacity: 0.7,
    transform: [{ rotate: '-40deg' }],
  },

  // Curved banner layers
  bannerCurveContainer: {
    position: 'absolute',
    bottom: -1,
    left: 0,
    right: 0,
    height: 32,
    overflow: 'hidden',
  },

  bannerCurveBack: {
    position: 'absolute',
    left: -35,
    right: -35,
    bottom: -31,
    height: 63,
    backgroundColor: '#DFF0D5',
    borderRadius: 100,
    transform: [{ rotate: '-3deg' }],
  },

  bannerCurveFront: {
    position: 'absolute',
    left: -35,
    right: -35,
    bottom: -42,
    height: 70,
    backgroundColor: '#FFFFFF',
    borderRadius: 100,
    transform: [{ rotate: '3deg' }],
  },

  // FORM
  formSection: {
    paddingHorizontal: 22,
    paddingTop: 2,
  },

  heading: {
    fontSize: 23,
    color: '#124C37',
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 9,
  },

  subHeading: {
    fontSize: 12,
    color: '#555555',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 19,
  },

  inputContainer: {
    width: '100%',
    height: 48,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: '#DCE8D9',
    backgroundColor: '#F3F8F0',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    marginBottom: 10,
  },

  input: {
    flex: 1,
    height: 46,
    fontSize: 13,
    color: '#222222',
    marginLeft: 13,
    paddingVertical: 0,
  },

  // REMEMBER ROW
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 17,
  },

  rememberLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  checkbox: {
    width: 17,
    height: 17,
    borderWidth: 1,
    borderColor: '#258A42',
    borderRadius: 4,
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  checkboxActive: {
    backgroundColor: '#278F3F',
  },

  rememberText: {
    fontSize: 12,
    color: '#444444',
  },

  forgotText: {
    fontSize: 12,
    color: '#24843B',
    fontWeight: '700',
  },

  // BUTTON
  greenButton: {
    width: '100%',
    height: 49,
    borderRadius: 28,
    backgroundColor: '#2C963C',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 11,
    elevation: 2,
    shadowColor: '#237E34',
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: {
      width: 0,
      height: 2,
    },
  },

  greenButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },

  // DIVIDER
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
  },

  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#D8D8D8',
  },

  orText: {
    fontSize: 12,
    color: '#555555',
    paddingHorizontal: 13,
  },

  // SOCIAL BUTTONS
  socialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 9,
  },

  socialButton: {
    minHeight: 43,
    flex: 1,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#278A42',
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 5,
  },

  googleG: {
    color: '#4285F4',
    fontSize: 18,
    fontWeight: '900',
  },

  socialText: {
    color: '#171717',
    fontSize: 10,
    fontWeight: '500',
  },

  appleButton: {
    minHeight: 43,
    flex: 1,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#BBBBBB',
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 5,
  },

  appleIcon: {
    fontSize: 15,
    color: '#111111',
  },

  appleText: {
    fontSize: 10,
    color: '#111111',
    fontWeight: '500',
  },

  // BOTTOM TEXT
  bottomTextRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 12,
  },

  bottomText: {
    fontSize: 12,
    color: '#555555',
  },

  registerLink: {
    fontSize: 13,
    color: '#26843C',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },

  // REGISTER SCREEN
  registerHeader: {
    position: 'relative',
    paddingTop: 8,
    paddingBottom: 10,
  },

  backButton: {
    position: 'absolute',
    left: 20,
    top: 28,
    zIndex: 5,
    width: 36,
    height: 36,
    backgroundColor: '#F0F8EC',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },

  registerForm: {
    paddingHorizontal: 22,
    paddingTop: 8,
  },

  termsText: {
    textAlign: 'center',
    fontSize: 11,
    color: '#555555',
    marginTop: 18,
  },

  termsLinks: {
    textAlign: 'center',
    fontSize: 12,
    color: '#247F39',
    textDecorationLine: 'underline',
    fontWeight: '600',
    marginTop: 5,
  },

  // BOTTOM CURVED DECORATION
  bottomDecoration: {
   height: 150,
  width: '100%',
  position: 'absolute',
  bottom: 0,
  left: 0,
  right: 0,
  overflow: 'hidden',
  backgroundColor: '#FFFFFF',
  marginTop: 0,
  flexShrink: 0,
  },

  bottomWaveBack: {
    position: 'absolute',
    width: '140%',
    height: 105,
    left: '-20%',
    top: 8,
    backgroundColor: '#F0F8E9',
    borderTopLeftRadius: 150,
    borderTopRightRadius: 120,
    transform: [{ rotate: '5deg' }],
  },

  bottomWaveMiddle: {
    position: 'absolute',
    width: '140%',
    height: 85,
    left: '-20%',
    top: 35,
    backgroundColor: '#E6F4D7',
    borderTopLeftRadius: 140,
    borderTopRightRadius: 150,
    transform: [{ rotate: '-4deg' }],
  },

  bottomWaveFront: {
    position: 'absolute',
    width: '140%',
    height: 65,
    left: '-20%',
    top: 67,
    backgroundColor: '#DDF1C8',
    borderTopLeftRadius: 130,
    borderTopRightRadius: 150,
    transform: [{ rotate: '3deg' }],
  },

  // SMALL LEAF DECORATION
  footerStem: {
    zIndex: 2,
  position: 'absolute',
  left: 28,
  bottom: -8,
  width: 2,
  height: 76,
  backgroundColor: '#70B85D',
  transform: [{ rotate: '18deg' }],
  },

  footerLeafOne: {
    position: 'absolute',
    left: 10,
    bottom: 29,
    width: 19,
    height: 35,
    borderTopLeftRadius: 30,
    borderBottomRightRadius: 30,
    backgroundColor: '#8ACB63',
    transform: [{ rotate: '-35deg' }],
  },

  footerLeafTwo: {
    position: 'absolute',
    left: 30,
    bottom: 48,
    width: 17,
    height: 30,
    borderTopLeftRadius: 30,
    borderBottomRightRadius: 30,
    backgroundColor: '#A6D978',
    transform: [{ rotate: '35deg' }],
  },

  footerLeafThree: {
    position: 'absolute',
    left: 31,
    bottom: 8,
    width: 21,
    height: 35,
    borderTopLeftRadius: 30,
    borderBottomRightRadius: 30,
    backgroundColor: '#68B65A',
    transform: [{ rotate: '45deg' }],
  },

  footerLeafFour: {
    position: 'absolute',
    left: 48,
    bottom: 27,
    width: 15,
    height: 27,
    borderTopLeftRadius: 30,
    borderBottomRightRadius: 30,
    backgroundColor: '#A6D978',
    transform: [{ rotate: '55deg' }],
  },
});

export default AuthScreen;
