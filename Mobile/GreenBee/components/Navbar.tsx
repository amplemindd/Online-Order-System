
import React, { useState } from 'react';
import {
  View,
  Image,
  TextInput,
  TouchableOpacity,
  Text,
  StyleSheet,
  Keyboard,
} from 'react-native';

type Props = {
  onMenuPress?: () => void;
  onCategoryPress?: () => void;
  onProfilePress?: () => void;
  onSearch?: (keyword: string) => void;
};

const Navbar: React.FC<Props> = ({
  onMenuPress,
  onProfilePress,
  onSearch,
}) => {
  const [keyword, setKeyword] = useState('');

  const handleSearch = () => {
    Keyboard.dismiss();
    onSearch?.(keyword.trim());
  };

  return (
    <View style={styles.navbar}>
      {/* User Profile / Account */}
      <TouchableOpacity
        style={styles.profileButton}
        onPress={onProfilePress}
        activeOpacity={0.6}
        accessibilityRole="button"
        accessibilityLabel="Open user account"
      >
        <View style={styles.profileCircle}>
          <View style={styles.profileHead} />
          <View style={styles.profileBody} />
        </View>
      </TouchableOpacity>

      {/* Logo */}
      <Image
        source={require('../assets/images/logo.jpg')}
        style={styles.logo}
        resizeMode="contain"
      />

      {/* Search Bar */}
      <View style={styles.searchBox}>
        <TextInput
          placeholder="ENTER YOUR KEYWORD"
          placeholderTextColor="#999999"
          style={styles.input}
          value={keyword}
          onChangeText={setKeyword}
          returnKeyType="search"
          onSubmitEditing={handleSearch}
          autoCapitalize="none"
          accessibilityLabel="Search products"
        />

        <TouchableOpacity
          style={styles.searchButton}
          onPress={handleSearch}
          activeOpacity={0.6}
          accessibilityRole="button"
          accessibilityLabel="Search"
        >
          <View style={styles.searchCircle} />
          <View style={styles.searchHandle} />
        </TouchableOpacity>
      </View>

      {/* Right-side Menu */}
      <TouchableOpacity
        style={styles.menuButton}
        onPress={onMenuPress}
        activeOpacity={0.6}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        accessibilityRole="button"
        accessibilityLabel="Open menu"
      >
        <Text style={styles.menuIcon}>☰</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  navbar: {
    minHeight: 58,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 8,
    elevation: 3,
    zIndex: 10,
  },

  profileButton: {
    width: 30,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },

  profileCircle: {
  width: 27,
  height: 27,
  borderRadius: 14,
  borderWidth: 1.8,
  borderColor: '#000000',
  alignItems: 'center',
  justifyContent: 'flex-end',
  overflow: 'hidden',
},

profileHead: {
  width: 8,
  height: 8,
  borderRadius: 4,
  backgroundColor: '#000000',
  position: 'absolute',
  top: 4,
},

profileBody: {
  width: 16,
  height: 9,
  borderTopLeftRadius: 10,
  borderTopRightRadius: 10,
  backgroundColor: '#000000',
  marginBottom: 2,
},

  logo: {
    width: 94,
    height: 38,
    flexShrink: 0,
  },

  searchBox: {
    flex: 1,
    minWidth: 0,
    height: 40,
    backgroundColor: '#F3F3F5',
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 13,
    paddingRight: 8,
  },

  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 0,
    fontSize: 10,
    color: '#333333',
  },

  searchButton: {
    width: 30,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },

  searchCircle: {
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#16845C',
    position: 'absolute',
    top: 10,
    left: 7,
  },

  searchHandle: {
    width: 7,
    height: 2,
    backgroundColor: '#16845C',
    position: 'absolute',
    top: 23,
    left: 19,
    transform: [{ rotate: '48deg' }],
    borderRadius: 2,
  },

  menuButton: {
    width: 30,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },

  menuIcon: {
    fontSize: 23,
    color: '#111111',
  },
});

export default Navbar;
