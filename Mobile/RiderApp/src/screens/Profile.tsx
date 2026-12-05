import React, {useEffect, useState} from 'react';

import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import MaterialIcons from '@react-native-vector-icons/material-icons';
import {apiRequest} from '../services/api';

interface MenuItem {
  id: string;
  title: string;
  iconName: string;
  color: string;
  isLogout?: boolean;
}

interface RiderUser {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  mobile_number: string;
  role: string;
  vehicle_type?: string;
  status?: string;
}

interface ProfileScreenProps {
  onGoBack?: () => void;
  onOpenEarnings?: () => void;
  onOpenSupport?: () => void;
  onLogout?: () => void;
  onOpenActiveOrders?: () => void;
}

const ProfileScreen: React.FC<ProfileScreenProps> = ({
  onGoBack,
  onOpenEarnings,
  onOpenSupport,
  onOpenActiveOrders,
  onLogout,
}) => {
  const [rider, setRider] = useState<RiderUser | null>(null);
  const [accountStatus, setAccountStatus] = useState('offline');

  useEffect(() => {
  const loadRiderProfile = async () => {
    try {
      const storedUser = await AsyncStorage.getItem('riderUser');

      if (storedUser) {
        setRider(JSON.parse(storedUser));
      }

      const token = await AsyncStorage.getItem('riderToken');

      if (token) {
        const response = await apiRequest(
          '/rider/dashboard',
          {},
          token,
        );

        if (response.success && response.summary?.status) {
          setAccountStatus(response.summary.status);
        }
      }
    } catch (error) {
      console.log('Unable to load rider profile:', error);
    }
  };

  loadRiderProfile();
}, []);


  const fullName = rider
    ? `${rider.first_name || ''} ${rider.last_name || ''}`.trim()
    : 'Loading profile...';

  const menuItems: MenuItem[] = [
    {
      id: '1',
      title: 'My Earnings',
      iconName: 'account-balance-wallet',
      color: '#157544',
    },
    {
      id: '2',
      title: 'My Orders',
      iconName: 'receipt-long',
      color: '#157544',
    },
    {
      id: '3',
      title: 'Ratings & Reviews',
      iconName: 'star-border',
      color: '#157544',
    },
    {
      id: '4',
      title: 'Bank Details',
      iconName: 'account-balance',
      color: '#157544',
    },
    {
      id: '5',
      title: 'Support',
      iconName: 'support-agent',
      color: '#157544',
    },
    {
      id: '6',
      title: 'Logout',
      iconName: 'logout',
      color: '#D9383A',
      isLogout: true,
    },
  ];

  const renderIcon = (item: MenuItem) => {
    return (
      <MaterialIcons name={item.iconName as any} size={22} color={item.color} />
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={onGoBack}
          activeOpacity={0.7}>
          <MaterialIcons name="arrow-back" size={25} color="#FFFFFF" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>My Profile</Text>

        <View style={styles.dummySpace} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        
        {/* Profile Image */}
        <View style={styles.profileSection}>
          <View style={styles.avatarContainer}>
            <Image
              source={require('../assets/images/deliverpartner.png')}
              style={styles.avatar}
              resizeMode="cover"
            />
          </View>

          <Text style={styles.userName}>{fullName}</Text>

          <Text style={styles.riderId}>
            Rider ID: {rider ? `TM${rider.id}` : '---'}
          </Text>
        </View>

        {/* Rider Details */}
        <View style={styles.detailsCard}>
          <Text style={styles.sectionTitle}>Personal Information</Text>

          <View style={styles.detailRow}>
            <MaterialIcons name="phone" size={20} color="#157544" />
            <View style={styles.detailTextContainer}>
              <Text style={styles.detailLabel}>Mobile Number</Text>
              <Text style={styles.detailValue}>
                {rider?.mobile_number || 'Not available'}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <MaterialIcons name="email" size={20} color="#157544" />
            <View style={styles.detailTextContainer}>
              <Text style={styles.detailLabel}>Email Address</Text>
              <Text style={styles.detailValue}>
                {rider?.email || 'Not available'}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <MaterialIcons name="two-wheeler" size={20} color="#157544" />
            <View style={styles.detailTextContainer}>
              <Text style={styles.detailLabel}>Vehicle Type</Text>
              <Text style={styles.detailValue}>
                {rider?.vehicle_type || 'Not available'}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <MaterialIcons name="verified-user" size={20} color="#157544" />
            <View style={styles.detailTextContainer}>
              <Text style={styles.detailLabel}>Account Status</Text>
              <Text style={styles.detailValue}>
                 {accountStatus === 'available'
                 ? 'Online'
                 : accountStatus === 'on_delivery'
                 ? 'On Delivery'
                 : accountStatus === 'offline'
                 ? 'Offline'
                 : 'Not available'}
            </Text>
            </View>
          </View>
        </View>

        {/* Menu Card */}
        <View style={styles.card}>
          {menuItems.map((item, index) => (
            <React.Fragment key={item.id}>
              <TouchableOpacity
                style={styles.menuItem}
                activeOpacity={0.7}
                onPress={() => {
                  if (item.title === 'My Earnings') {
                    onOpenEarnings?.();
                  } else if (item.title === 'My Orders') {
                    onOpenActiveOrders?.();
                  } else if (item.title === 'Support') {
                    onOpenSupport?.();
                  } else if (item.title === 'Logout') {
                    onLogout?.();
                  } else {
                    console.log(`${item.title} pressed`);
                  }
                }}>
                <View style={styles.menuItemLeft}>
                  <View style={styles.iconWrapper}>{renderIcon(item)}</View>

                  <Text
                    style={[
                      styles.menuText,
                      item.isLogout && styles.logoutText,
                    ]}>
                    {item.title}
                  </Text>
                </View>

                <MaterialIcons
                  name="chevron-right"
                  size={22}
                  color="#C4C4C4"
                />
              </TouchableOpacity>

              {index < menuItems.length - 1 && (
                <View style={styles.divider} />
              )}
            </React.Fragment>
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

export default ProfileScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F8F3',
  },

  header: {
    backgroundColor: '#087A32',
    height: 65,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },

  backButton: {
    width: 36,
    height: 42,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },

  headerTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '800',
  },

  dummySpace: {
    width: 36,
  },

  content: {
    paddingBottom: 35,
  },

  profileSection: {
    alignItems: 'center',
    marginTop: 28,
    marginBottom: 26,
  },

  avatarContainer: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: '#E1F5E6',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#164D29',
        shadowOffset: {width: 0, height: 3},
        shadowOpacity: 0.12,
        shadowRadius: 6,
      },
      android: {
        elevation: 5,
      },
    }),
  },

  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 56,
  },

  userName: {
    fontSize: 23,
    fontWeight: '800',
    color: '#183D26',
    marginTop: 14,
  },

  riderId: {
    fontSize: 13,
    color: '#788A7B',
    marginTop: 5,
    fontWeight: '500',
  },

  detailsCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    borderRadius: 20,
    padding: 20,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#EAF2EA',
    elevation: 3,
    shadowColor: '#164D29',
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.07,
    shadowRadius: 7,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#183D26',
    marginBottom: 22,
  },

  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 21,
  },

  detailTextContainer: {
    marginLeft: 15,
    flex: 1,
  },

  detailLabel: {
    fontSize: 12,
    color: '#849187',
    fontWeight: '500',
  },

  detailValue: {
    fontSize: 15,
    color: '#263B2B',
    fontWeight: '700',
    marginTop: 4,
  },

  card: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    borderRadius: 20,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#EAF2EA',
    elevation: 3,
    shadowColor: '#164D29',
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.07,
    shadowRadius: 7,
  },

  menuItem: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: 17,
  },

  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  iconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#EAF6ED',
    justifyContent: 'center',
    alignItems: 'center',
  },

  menuText: {
    fontSize: 15,
    color: '#263B2B',
    fontWeight: '600',
    marginLeft: 13,
  },

  logoutText: {
    color: '#D9383A',
    fontWeight: '700',
  },

  divider: {
    height: 1,
    backgroundColor: '#EDF2ED',
    marginLeft: 68,
  },
});