import React, { useState } from 'react';
import { StyleSheet, View, Text, Switch, TouchableOpacity } from 'react-native';

import MaterialIcons from '@react-native-vector-icons/material-icons';

interface SettingsScreenProps {
  onGoBack?: () => void;
  onLogout?: () => void;
  onOpenSupport?: () => void;
}

const SettingsScreen: React.FC<SettingsScreenProps> = ({
  onGoBack,
  onLogout,
  onOpenSupport,
}) => {
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [locationEnabled, setLocationEnabled] = useState(true);
  return (
    <View style={styles.container}>
      {/* Header - Same as Profile Screen */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={onGoBack}
          activeOpacity={0.7}
        >
          <MaterialIcons name="arrow-back" size={25} color="#FFFFFF" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Settings</Text>

        <View style={styles.dummySpace} />
      </View>

      <View style={styles.settingsList}>
        {/* Notifications */}
        <TouchableOpacity style={styles.item} activeOpacity={0.7}>
          <View style={styles.itemLeft}>
            <View style={styles.iconCircle}>
              <MaterialIcons name="notifications" size={22} color="#157544" />
            </View>
            <Text style={styles.itemText}>Notifications</Text>
          </View>

          <View style={styles.itemRight}>
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{ false: '#D1D1D6', true: '#157544' }}
              thumbColor="#fff"
              ios_backgroundColor="#D1D1D6"
            />
          </View>
        </TouchableOpacity>

        {/* Location Services */}
        <TouchableOpacity style={styles.item} activeOpacity={0.7}>
          <View style={styles.itemLeft}>
            <View style={styles.iconCircle}>
              <MaterialIcons name="my-location" size={22} color="#157544" />
            </View>
            <Text style={styles.itemText}>Location Services</Text>
          </View>

          <View style={styles.itemRight}>
            <Switch
              value={locationEnabled}
              onValueChange={setLocationEnabled}
              trackColor={{ false: '#D1D1D6', true: '#157544' }}
              thumbColor="#fff"
              ios_backgroundColor="#D1D1D6"
            />
          </View>
        </TouchableOpacity>

        {/* Language */}
        <TouchableOpacity style={styles.item} activeOpacity={0.7}>
          <View style={styles.itemLeft}>
            <View style={styles.iconCircle}>
              <MaterialIcons name="language" size={22} color="#157544" />
            </View>
            <Text style={styles.itemText}>Language</Text>
          </View>

          <View style={styles.itemRight}>
            <View style={styles.rightTextContainer}>
              <Text style={styles.rightText}>English</Text>
              <MaterialIcons name="chevron-right" size={18} color="#8E8E93" />
            </View>
          </View>
        </TouchableOpacity>

        {/* Help & Support */}
        <TouchableOpacity
          style={styles.item}
          activeOpacity={0.7}
          onPress={onOpenSupport}
        >
          <View style={styles.itemLeft}>
            <View style={styles.iconCircle}>
              <MaterialIcons name="help" size={22} color="#157544" />
            </View>
            <Text style={styles.itemText}>Help & Support</Text>
          </View>

          <View style={styles.itemRight}>
            <MaterialIcons name="chevron-right" size={18} color="#8E8E93" />
          </View>
        </TouchableOpacity>

        {/* Terms & Conditions */}
        <TouchableOpacity style={styles.item} activeOpacity={0.7}>
          <View style={styles.itemLeft}>
            <View style={styles.iconCircle}>
              <MaterialIcons name="description" size={22} color="#157544" />
            </View>
            <Text style={styles.itemText}>Terms & Conditions</Text>
          </View>

          <View style={styles.itemRight}>
            <MaterialIcons name="chevron-right" size={18} color="#8E8E93" />
          </View>
        </TouchableOpacity>

        {/* Privacy Policy */}
        <TouchableOpacity style={styles.item} activeOpacity={0.7}>
          <View style={styles.itemLeft}>
            <View style={styles.iconCircle}>
              <MaterialIcons name="policy" size={22} color="#157544" />
            </View>
            <Text style={styles.itemText}>Privacy Policy</Text>
          </View>

          <View style={styles.itemRight}>
            <MaterialIcons name="chevron-right" size={18} color="#8E8E93" />
          </View>
        </TouchableOpacity>

        {/* Logout */}
        <TouchableOpacity
          style={[styles.item, styles.logoutItem]}
          activeOpacity={0.7}
          onPress={onLogout}
        >
          <View style={styles.itemLeft}>
            <View style={styles.iconCircleLogout}>
              <MaterialIcons name="logout" size={22} color="#FF3B30" />
            </View>
            <Text style={[styles.itemText, styles.logoutText]}>Logout</Text>
          </View>

          <View style={styles.itemRight}>
            <MaterialIcons name="chevron-right" size={18} color="#8E8E93" />
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
};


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

  settingsList: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 22,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EAF2EA',
    shadowColor: '#164D29',
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.08,
    shadowRadius: 7,
    elevation: 4,
  },

  item: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 68,
    paddingVertical: 13,
    paddingHorizontal: 17,
    borderBottomWidth: 1,
    borderBottomColor: '#EDF2ED',
  },

  itemLast: {
    borderBottomWidth: 0,
  },

  logoutItem: {
    backgroundColor: '#FFF8F8',
  },

  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#EAF6ED',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },

  iconCircleLogout: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#FFEBEE',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },

  itemText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#263B2B',
  },

  logoutText: {
    color: '#D9383A',
    fontWeight: '700',
  },

  itemRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  rightTextContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  rightText: {
    fontSize: 14,
    color: '#087A32',
    fontWeight: '600',
    marginRight: 8,
  },
});

export default SettingsScreen;
