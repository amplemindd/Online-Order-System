
import React, {useRef, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  Alert,
  TextInput,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Feather} from '@react-native-vector-icons/feather';

type IconName =
  | 'arrow-left'
  | 'settings'
  | 'shopping-bag'
  | 'heart'
  | 'map-pin'
  | 'credit-card'
  | 'gift'
  | 'star'
  | 'log-out'
  | 'chevron-right'
  | 'user'
  | 'tag'
  | 'edit-2'
  | 'home'
  | 'arrow-up'
  | 'check'
  | 'x';

type ProfileScreenProps = {
  onBack: () => void;
  userName?: string;
  phone?: string;
  email?: string;
  onMenuPress?: (item: string) => void;
  onLogout?: () => void;
};

type ProfileItem = {
  label: string;
  icon: IconName;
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

const ProfileScreen: React.FC<ProfileScreenProps> = ({
  onBack,
  userName = 'GreenBee User',
  phone = '+91 XXXXX XXXXX',
  email = 'user@greenbee.com',
  onMenuPress,
  onLogout,
}) => {
  const scrollRef =
    useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [editingProfile, setEditingProfile] = useState(false);
  const [name, setName] = useState(userName);
  const [gender, setGender] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');

  const handleMenuPress = (item: string) => {
    if (onMenuPress) {
      onMenuPress(item);
    } else {
      Alert.alert(item, `${item} section will be available soon.`);
    }
  };

  const handleBottomNavigation = (item: string) => {
    if (item === 'On Top') {
      scrollRef.current?.scrollTo({
        y: 0,
        animated: true,
      });
      return;
    }

    handleMenuPress(item);
  };

  const handleSaveProfile = () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Please enter your name.');
      return;
    }

    setName(name.trim());
    setEditingProfile(false);
    Alert.alert('Success', 'Profile details updated.');
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout from GreenBee?',
      [
        {text: 'Cancel', style: 'cancel'},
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

  // Only the required profile options are displayed here.
  const profileOptions: ProfileItem[] = [
    {label: 'My Wishlist', icon: 'heart'},
    {label: 'Saved Addresses', icon: 'map-pin'},
    {label: 'Saved Payments', icon: 'credit-card'},
    {label: 'My Gift Cards', icon: 'gift'},
    {label: 'GreenBee Offers', icon: 'tag'},
    {label: 'Rewards & Benefits', icon: 'star'},
  ];

  const renderProfileOptions = () => (
    <View style={styles.section}>
      {profileOptions.map(item => (
        <Pressable
          key={item.label}
          style={({pressed}) => [
            styles.menuRow,
            pressed && styles.pressedRow,
          ]}
          onPress={() => handleMenuPress(item.label)}>
          <View style={styles.menuLeft}>
            <Feather
              name={item.icon}
              size={23}
              color="#444B45"
            />
            <Text style={styles.menuText}>{item.label}</Text>
          </View>

          <Feather
            name="chevron-right"
            size={23}
            color="#626B63"
          />
        </Pressable>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.mainContainer}>
        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}>

          {/* Top Navigation */}
          <View style={styles.topBar}>
            <Pressable
              style={styles.roundButton}
              onPress={onBack}>
              <Feather
                name="arrow-left"
                size={24}
                color="#303830"
              />
            </Pressable>

            <Text style={styles.headerTitle}>My Profile</Text>

            <Pressable
              style={styles.roundButton}
              onPress={() => handleMenuPress('Settings')}>
              <Feather
                name="settings"
                size={23}
                color="#303830"
              />
            </Pressable>
          </View>

          {/* Profile Information */}
          <View style={styles.profileHeader}>
            <View style={styles.avatar}>
              <Feather
                name="user"
                size={35}
                color="#32834B"
              />
              <View style={styles.onlineDot} />
            </View>

            <View style={styles.userDetails}>
              <Text style={styles.greeting}>Hello,</Text>
              <Text style={styles.userName}>{name}</Text>
              <Text style={styles.userPhone}>{phone}</Text>
              <Text style={styles.userEmail}>{email}</Text>
            </View>

            <Pressable
              style={styles.editButton}
              onPress={() => setEditingProfile(true)}>
              <Feather
                name="edit-2"
                size={15}
                color="#32834B"
              />
              <Text style={styles.editText}>Edit</Text>
            </Pressable>
          </View>

          {/* Editable Profile Details */}
          {editingProfile && (
            <View style={styles.editProfileCard}>
              <View style={styles.editHeader}>
                <Text style={styles.editHeading}>
                  Edit Personal Details
                </Text>
                <Pressable
                  onPress={() => setEditingProfile(false)}>
                  <Feather
                    name="x"
                    size={23}
                    color="#444B45"
                  />
                </Pressable>
              </View>

              <Text style={styles.fieldLabel}>Full Name</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Enter your full name"
                placeholderTextColor="#999999"
              />

              <Text style={styles.fieldLabel}>Phone Number</Text>
              <View style={styles.lockedInput}>
                <Text style={styles.lockedText}>{phone}</Text>
                <Feather
                  name="lock"
                  size={17}
                  color="#32834B"
                />
              </View>
              <Text style={styles.helperText}>
                Phone number cannot be changed.
              </Text>

              <Text style={styles.fieldLabel}>Email Address</Text>
              <View style={styles.lockedInput}>
                <Text style={styles.lockedText}>{email}</Text>
                <Feather
                  name="lock"
                  size={17}
                  color="#32834B"
                />
              </View>
              <Text style={styles.helperText}>
                Email address cannot be changed.
              </Text>

              <Text style={styles.fieldLabel}>Gender</Text>
              <TextInput
                style={styles.input}
                value={gender}
                onChangeText={setGender}
                placeholder="Enter gender"
                placeholderTextColor="#999999"
              />

              <Text style={styles.fieldLabel}>Date of Birth</Text>
              <TextInput
                style={styles.input}
                value={dateOfBirth}
                onChangeText={setDateOfBirth}
                placeholder="DD/MM/YYYY"
                placeholderTextColor="#999999"
              />

              <Pressable
                style={styles.saveButton}
                onPress={handleSaveProfile}>
                <Feather
                  name="check"
                  size={18}
                  color="#FFFFFF"
                />
                <Text style={styles.saveButtonText}>
                  Save Changes
                </Text>
              </Pressable>
            </View>
          )}

          {/* Orders and Wallet */}
          <View style={styles.summaryCards}>
            <Pressable
              style={[styles.summaryCard, styles.ordersCard]}
              onPress={() => handleMenuPress('My Orders')}>
              <View style={styles.summaryIcon}>
                <Feather
                  name="shopping-bag"
                  size={25}
                  color="#32834B"
                />
              </View>
              <Text style={styles.summaryLabel}>My Orders</Text>
              <Text style={styles.summarySubtext}>
                View your orders
              </Text>
            </Pressable>

            <Pressable
              style={[styles.summaryCard, styles.walletCard]}
              onPress={() => handleMenuPress('My Wallet')}>
              <View style={styles.summaryIcon}>
                <Feather
                  name="credit-card"
                  size={25}
                  color="#32834B"
                />
              </View>
              <Text style={styles.summaryLabel}>My Wallet</Text>
              <Text style={styles.walletAmount}>₹0</Text>
            </Pressable>
          </View>

          {/* Referral Banner */}
          <Pressable
            style={styles.referralBanner}
            onPress={() => handleMenuPress('Refer & Earn')}>
            <View style={styles.referralIcon}>
              <Feather
                name="gift"
                size={29}
                color="#32834B"
              />
            </View>

            <View style={styles.referralContent}>
              <Text style={styles.referralTitle}>
                Refer & Earn!
              </Text>
              <Text style={styles.referralSubtitle}>
                Invite friends and grow with GreenBee
              </Text>
            </View>

            <Feather
              name="chevron-right"
              size={25}
              color="#32834B"
            />
          </Pressable>

          {/* Required Profile Options */}
          {renderProfileOptions()}

          {/* Logout Button */}
          <Pressable
            style={styles.logoutButton}
            onPress={handleLogout}>
            <Feather
              name="log-out"
              size={19}
              color="#D9534F"
            />
            <Text style={styles.logoutText}>Logout</Text>
          </Pressable>

        </ScrollView>

        {/* Bottom Navigation */}
        <View style={styles.bottomBar}>
          {bottomNavItems.map(item => (
            <Pressable
              key={item.label}
              style={styles.bottomNavItem}
              onPress={() => handleBottomNavigation(item.label)}>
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

export default ProfileScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  mainContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 22,
    paddingBottom: 25,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 30,
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#263C2B',
  },
  roundButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F2F6F1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 27,
  },
  avatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  onlineDot: {
    position: 'absolute',
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: '#32834B',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    right: 2,
    bottom: 3,
  },
  userDetails: {
    flex: 1,
  },
  greeting: {
    fontSize: 15,
    color: '#5F675F',
  },
  userName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#202720',
    marginTop: 2,
  },
  userPhone: {
    fontSize: 13,
    color: '#555E56',
    marginTop: 5,
  },
  userEmail: {
    fontSize: 11,
    color: '#858D85',
    marginTop: 3,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAF5EB',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 18,
  },
  editText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#32834B',
    marginLeft: 4,
  },
  editProfileCard: {
    backgroundColor: '#F7FAF6',
    borderRadius: 18,
    padding: 17,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: '#E0EBE0',
  },
  editHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  editHeading: {
    fontSize: 17,
    fontWeight: '800',
    color: '#263C2B',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#303830',
    marginBottom: 7,
    marginTop: 12,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: '#DCE5DC',
    borderRadius: 11,
    paddingHorizontal: 13,
    color: '#263C2B',
    backgroundColor: '#FFFFFF',
    fontSize: 14,
  },
  lockedInput: {
    height: 48,
    borderWidth: 1,
    borderColor: '#DCE5DC',
    borderRadius: 11,
    paddingHorizontal: 13,
    backgroundColor: '#EDF2ED',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lockedText: {
    fontSize: 14,
    color: '#687268',
  },
  helperText: {
    fontSize: 11,
    color: '#32834B',
    marginTop: 5,
  },
  saveButton: {
    height: 48,
    backgroundColor: '#32834B',
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 22,
  },
  saveButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    marginLeft: 8,
  },
  summaryCards: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  summaryCard: {
    flex: 1,
    minHeight: 145,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 14,
  },
  ordersCard: {
    backgroundColor: '#EAF5EB',
  },
  walletCard: {
    backgroundColor: '#F0F5E9',
  },
  summaryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 9,
  },
  summaryLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#303830',
  },
  summarySubtext: {
    fontSize: 11,
    color: '#737D73',
    marginTop: 4,
  },
  walletAmount: {
    fontSize: 20,
    fontWeight: '800',
    color: '#176B37',
    marginTop: 4,
  },
  referralBanner: {
    minHeight: 100,
    borderRadius: 20,
    backgroundColor: '#E8F5E9',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 15,
    marginBottom: 20,
  },
  referralIcon: {
    width: 57,
    height: 57,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  referralContent: {
    flex: 1,
  },
  referralTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#263C2B',
  },
  referralSubtitle: {
    fontSize: 12,
    color: '#58675B',
    marginTop: 5,
    lineHeight: 18,
  },
  section: {
    marginBottom: 15,
  },
  menuRow: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  pressedRow: {
    opacity: 0.65,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#202520',
    marginLeft: 17,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF0EF',
    borderRadius: 13,
    paddingVertical: 13,
    width: '100%',
    marginTop: 10,
    marginBottom: 15,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#D9534F',
    marginLeft: 9,
  },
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
