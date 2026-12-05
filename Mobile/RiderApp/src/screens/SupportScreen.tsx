
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';

import { MaterialIcons as Icon } from '@react-native-vector-icons/material-icons';

interface SupportScreenProps {
  onGoBack?: () => void;
}

const SupportScreen: React.FC<SupportScreenProps> = ({ onGoBack }) => {
  return (
    <View style={styles.container}>

      {/* Green Header - Same as Settings */}
      <View style={styles.greenHeader}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={onGoBack}
          activeOpacity={0.7}
        >
          <Icon name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Support</Text>

        <View style={styles.emptySpace} />
      </View>

      <View style={styles.content}>

        {/* Illustration */}
        <Image
          source={require('../assets/images/SupportDesk.png')}
          style={styles.illustration}
          resizeMode="contain"
        />

        {/* Need Help Text */}
        <Text style={styles.title}>Need Help?</Text>

        <Text style={styles.subtitle}>
          Our support team is here to assist you.
        </Text>

        {/* Chat With Us Button */}
        <TouchableOpacity style={styles.greenButton} activeOpacity={0.8}>
          <Icon name="chat" size={22} color="#FFFFFF" />
          <Text style={styles.buttonText}> Chat With Us</Text>
        </TouchableOpacity>

        {/* Or Call Us Section */}
        <View style={styles.orContainer}>
          <View style={styles.orLine} />
          <Text style={styles.orText}>Or Call Us</Text>
          <View style={styles.orLine} />
        </View>

        {/* Call Us Button */}
        <TouchableOpacity style={styles.callButton} activeOpacity={0.8}>
          <View style={styles.callIconContainer}>
            <Icon name="phone" size={22} color="#157544" />
          </View>

          <View style={styles.callTextContainer}>
            <Text style={styles.callLabel}>Call Us</Text>
            <Text style={styles.phoneNumber}>+91 98765 43210</Text>
          </View>

          <Icon name="chevron-right" size={22} color="#157544" />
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

  greenHeader: {
    height: 65,
    backgroundColor: '#087A32',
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
    flex: 1,
    textAlign: 'center',
  },

  emptySpace: {
    width: 36,
  },

  content: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 30,
    paddingHorizontal: 16,
  },

  illustration: {
    width: 250,
    height: 250,
    marginBottom: 18,
  },

  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#203B28',
    marginBottom: 8,
    textAlign: 'center',
  },

  subtitle: {
    fontSize: 15,
    color: '#718174',
    textAlign: 'center',
    lineHeight: 23,
    marginBottom: 30,
    paddingHorizontal: 25,
  },

  greenButton: {
    backgroundColor: '#087A32',
    paddingVertical: 16,
    paddingHorizontal: 34,
    borderRadius: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
    elevation: 3,
    shadowColor: '#164D29',
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.18,
    shadowRadius: 5,
  },

  buttonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  orContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
    width: '90%',
  },

  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#DCE8DC',
  },

  orText: {
    color: '#849184',
    fontSize: 14,
    fontWeight: '600',
    marginHorizontal: 14,
  },

  callButton: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderRadius: 18,
    width: '90%',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8F0E8',
    shadowColor: '#164D29',
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.08,
    shadowRadius: 7,
    elevation: 3,
  },

  callIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#EAF6ED',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },

  callTextContainer: {
    flex: 1,
  },

  callLabel: {
    fontSize: 14,
    color: '#849184',
    marginBottom: 4,
    fontWeight: '500',
  },

  phoneNumber: {
    fontSize: 19,
    fontWeight: '700',
    color: '#203B28',
  },
});


export default SupportScreen;
