
import React, {useRef, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  Switch,
  Alert,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Feather} from '@react-native-vector-icons/feather';

type IconName =
  | 'arrow-left'
  | 'user'
  | 'lock'
  | 'shield'
  | 'bell'
  | 'globe'
  | 'info'
  | 'help-circle'
  | 'chevron-right'
  | 'log-out'
  | 'home'
  | 'heart'
  | 'shopping-bag'
  | 'settings'
  | 'arrow-up';

type SettingsScreenProps = {
  onBack: () => void;
  onOpenProfile: () => void;
  onLogout?: () => void;
  onNavigate?: (screen: string) => void;
};

const bottomNavItems: {
  label: string;
  icon: IconName;
}[] = [
  {label: 'Home', icon: 'home'},
  {label: 'Wishlist', icon: 'heart'},
  {label: 'Cart', icon: 'shopping-bag'},
  {label: 'Setting', icon: 'settings'},
  {label: 'On Top', icon: 'arrow-up'},
];

type SettingItemProps = {
  icon: IconName;
  title: string;
  subtitle: string;
  onPress: () => void;
};

const SettingItem: React.FC<SettingItemProps> = ({
  icon,
  title,
  subtitle,
  onPress,
}) => (
  <Pressable
    style={({pressed}) => [
      styles.settingRow,
      pressed && styles.pressedRow,
    ]}
    onPress={onPress}>
    <View style={styles.settingIcon}>
      <Feather name={icon} size={22} color="#444B45" />
    </View>

    <View style={styles.settingTextContainer}>
      <Text style={styles.settingTitle}>{title}</Text>
      <Text style={styles.settingSubtitle}>{subtitle}</Text>
    </View>

    <Feather
      name="chevron-right"
      size={22}
      color="#737D73"
    />
  </Pressable>
);

const SettingsScreen: React.FC<SettingsScreenProps> = ({
  onBack,
  onOpenProfile,
  onLogout,
  onNavigate,
}) => {
  const scrollRef =
    useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [notificationsEnabled, setNotificationsEnabled] =
    useState(true);

  const [selectedLanguage, setSelectedLanguage] =
    useState('English');

  const handleLanguage = () => {
    Alert.alert(
      'Choose Language',
      'Select your preferred language',
      [
        {
          text: 'English',
          onPress: () => setSelectedLanguage('English'),
        },
        {
          text: 'Hindi',
          onPress: () => setSelectedLanguage('Hindi'),
        },
        {
          text: 'Marathi',
          onPress: () => setSelectedLanguage('Marathi'),
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ],
    );
  };

  const handleChangePassword = () => {
    Alert.alert(
      'Change Password',
      'Password change screen will be connected here.',
    );
  };

  const handlePrivacySecurity = () => {
    Alert.alert(
      'Privacy & Security',
      'Manage your account privacy and security settings here.',
    );
  };

  const handleAboutGreenBee = () => {
    Alert.alert(
      'About GreenBee',
      'GreenBee App\nVersion 1.0\nFresh choices. Greener living.',
    );
  };

  const handleHelpSupport = () => {
    Alert.alert(
      'Help & Support',
      'Contact GreenBee support for assistance.',
    );
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: () => {
            if (onLogout) {
              onLogout();
            } else {
              Alert.alert(
                'GreenBee',
                'Logout action is not connected yet.',
              );
            }
          },
        },
      ],
    );
  };

  const handleBottomNavigation = (item: string) => {
    if (item === 'On Top') {
      scrollRef.current?.scrollTo({
        y: 0,
        animated: true,
      });
      return;
    }

    if (item === 'Setting') {
      return;
    }

    if (onNavigate) {
      onNavigate(item);
      return;
    }

    if (item === 'Home') {
      onBack();
      return;
    }

    Alert.alert(
      item,
      `${item} screen will be connected here.`,
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.container}>
        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}>

          {/* Header */}
          <View style={styles.header}>
            <Pressable
              style={styles.backButton}
              onPress={onBack}>
              <Feather
                name="arrow-left"
                size={24}
                color="#263C2B"
              />
            </Pressable>

            <Text style={styles.headerTitle}>Settings</Text>

            <View style={styles.headerRightSpace} />
          </View>

          {/* My Profile */}
          <Pressable
            style={({pressed}) => [
              styles.profileCard,
              pressed && styles.pressedRow,
            ]}
            onPress={onOpenProfile}>
            <View style={styles.profileAvatar}>
              <Feather
                name="user"
                size={32}
                color="#32834B"
              />
            </View>

            <View style={styles.profileInfo}>
              <Text style={styles.profileTitle}>
                My Profile
              </Text>
              <Text style={styles.profileSubtitle}>
                View and manage your personal details
              </Text>
            </View>

            <Feather
              name="chevron-right"
              size={24}
              color="#32834B"
            />
          </Pressable>

          {/* Account & Security */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              ACCOUNT & SECURITY
            </Text>

            <SettingItem
              icon="lock"
              title="Change Password"
              subtitle="Keep your account secure"
              onPress={handleChangePassword}
            />

            <SettingItem
              icon="shield"
              title="Privacy & Security"
              subtitle="Manage your privacy settings"
              onPress={handlePrivacySecurity}
            />
          </View>

          {/* App Preferences */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              APP PREFERENCES
            </Text>

            <View style={styles.settingRow}>
              <View style={styles.settingIcon}>
                <Feather
                  name="bell"
                  size={22}
                  color="#444B45"
                />
              </View>

              <View style={styles.settingTextContainer}>
                <Text style={styles.settingTitle}>
                  Notifications
                </Text>
                <Text style={styles.settingSubtitle}>
                  Manage your app notifications
                </Text>
              </View>

              <Switch
                value={notificationsEnabled}
                onValueChange={setNotificationsEnabled}
                trackColor={{
                  false: '#D5DDD5',
                  true: '#A7D6AF',
                }}
                thumbColor={
                  notificationsEnabled
                    ? '#32834B'
                    : '#F4F4F4'
                }
              />
            </View>

            <SettingItem
              icon="globe"
              title="Language"
              subtitle={`Selected: ${selectedLanguage}`}
              onPress={handleLanguage}
            />
          </View>

          {/* Support */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              SUPPORT
            </Text>

            <SettingItem
              icon="info"
              title="About GreenBee"
              subtitle="App version and information"
              onPress={handleAboutGreenBee}
            />

            <SettingItem
              icon="help-circle"
              title="Help & Support"
              subtitle="Get help and find answers"
              onPress={handleHelpSupport}
            />
          </View>

          {/* Logout */}
          <Pressable
            style={({pressed}) => [
              styles.logoutButton,
              pressed && styles.pressedRow,
            ]}
            onPress={handleLogout}>
            <Feather
              name="log-out"
              size={20}
              color="#D9534F"
            />
            <Text style={styles.logoutText}>Logout</Text>
          </Pressable>
        </ScrollView>

        {/* Bottom Navigation - Five Icons */}
        <View style={styles.bottomBar}>
          {bottomNavItems.map(item => (
            <Pressable
              key={item.label}
              style={styles.bottomNavItem}
              onPress={() =>
                handleBottomNavigation(item.label)
              }>
              <View style={styles.bottomIconContainer}>
                <Feather
                  name={item.icon}
                  size={23}
                  color={
                    item.label === 'Setting'
                      ? '#32834B'
                      : '#626B63'
                  }
                />

                {item.label === 'Cart' && (
                  <View style={styles.cartBadge}>
                    <Text style={styles.badgeText}>0</Text>
                  </View>
                )}
              </View>

              <Text
                style={[
                  styles.bottomNavLabel,
                  item.label === 'Setting' &&
                    styles.activeNavLabel,
                ]}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
};

export default SettingsScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: 22,
    paddingBottom: 25,
  },
  header: {
    height: 65,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    marginBottom: 25,
  },
  backButton: {
    width: 47,
    height: 47,
    borderRadius: 24,
    backgroundColor: '#EFF7EF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: '#263C2B',
  },
  headerRightSpace: {
    width: 47,
  },
  profileCard: {
    minHeight: 105,
    backgroundColor: '#EAF5EB',
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    marginBottom: 32,
  },
  profileAvatar: {
    width: 58,
    height: 58,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 13,
  },
  profileInfo: {
    flex: 1,
  },
  profileTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#263C2B',
  },
  profileSubtitle: {
    fontSize: 12,
    color: '#687568',
    marginTop: 5,
    lineHeight: 18,
  },
  section: {
    marginBottom: 27,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#7B857B',
    letterSpacing: 0.5,
    marginBottom: 13,
  },
  settingRow: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EFF1EF',
  },
  settingIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#EDF6ED',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 13,
  },
  settingTextContainer: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#252D26',
  },
  settingSubtitle: {
    fontSize: 12,
    color: '#858D85',
    marginTop: 5,
  },
  pressedRow: {
    opacity: 0.7,
  },
  logoutButton: {
    minHeight: 54,
    backgroundColor: '#FFF0EF',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 5,
    marginBottom: 10,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#D9534F',
    marginLeft: 10,
  },

  /* Bottom Navigation */
  bottomBar: {
    height: 65,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5EAE5',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 5,
  },
  bottomNavItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  bottomIconContainer: {
    position: 'relative',
  },
  bottomNavLabel: {
    fontSize: 10,
    color: '#626B63',
    marginTop: 4,
  },
  activeNavLabel: {
    color: '#32834B',
    fontWeight: '700',
  },
  cartBadge: {
    position: 'absolute',
    right: -8,
    top: -6,
    width: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: '#32834B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    fontSize: 9,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
