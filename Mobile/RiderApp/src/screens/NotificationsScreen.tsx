import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { apiRequest } from '../services/api';

interface RiderNotification {
  id: number;
  order_id: number | null;
  type: string;
  title: string;
  body: string;
  is_read: number;
  created_at: string;
}

interface Props {
  onBack: () => void;
}

const NotificationsScreen: React.FC<Props> = ({ onBack }) => {
  const [notifications, setNotifications] = useState<RiderNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadNotifications = async () => {
    try {
      const token = await AsyncStorage.getItem('riderToken');
      if (!token) throw new Error('Please log in again.');

      const response = await apiRequest('/rider/notifications', {}, token);
      setNotifications(response.notifications || []);
    } catch (error: any) {
      Alert.alert('Notifications', error.message || 'Unable to load notifications.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [])
  );

  const markAsRead = async (id: number) => {
    try {
      const token = await AsyncStorage.getItem('riderToken');
      if (!token) throw new Error('Please log in again.');

      await apiRequest(
        `/rider/notifications/${id}/read`,
        { method: 'PATCH' },
        token
      );

      setNotifications(previous =>
        previous.map(item =>
          item.id === id ? { ...item, is_read: 1 } : item
        )
      );
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Unable to update notification.');
    }
  };

  const markAllAsRead = async () => {
    try {
      const token = await AsyncStorage.getItem('riderToken');
      if (!token) throw new Error('Please log in again.');

      await apiRequest(
        '/rider/notifications/read-all',
        { method: 'PATCH' },
        token
      );

      setNotifications(previous =>
        previous.map(item => ({ ...item, is_read: 1 }))
      );
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Unable to update notifications.');
    }
  };

  const unreadCount = notifications.filter(item => !Number(item.is_read)).length;

  const renderItem = ({ item }: { item: RiderNotification }) => (
    <TouchableOpacity
      style={[styles.card, !Number(item.is_read) && styles.unreadCard]}
      activeOpacity={0.8}
      onPress={() => {
        if (!Number(item.is_read)) markAsRead(item.id);
      }}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{item.title}</Text>
        {!Number(item.is_read) && <View style={styles.dot} />}
      </View>

      <Text style={styles.body}>{item.body}</Text>

      {item.order_id && (
        <Text style={styles.order}>Order #{item.order_id}</Text>
      )}

      <Text style={styles.date}>
        {new Date(item.created_at).toLocaleString()}
      </Text>

      {!Number(item.is_read) && (
        <Text style={styles.markText}>Tap to mark as read</Text>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.back}>‹ Back</Text>
        </TouchableOpacity>

        <Text style={styles.heading}>Notifications</Text>

        <View style={styles.countBadge}>
          <Text style={styles.countText}>{unreadCount}</Text>
        </View>
      </View>

      {notifications.length > 0 && unreadCount > 0 && (
        <TouchableOpacity style={styles.readAllButton} onPress={markAllAsRead}>
          <Text style={styles.readAllText}>Mark all as read</Text>
        </TouchableOpacity>
      )}

      {loading ? (
        <ActivityIndicator size="large" style={styles.loader} color="#258B45" />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={item => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadNotifications();
              }}
            />
          }
          ListEmptyComponent={
            <Text style={styles.empty}>No notifications yet.</Text>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F8F3',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 19,
    backgroundColor: '#087A32',
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  back: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  heading: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  countBadge: {
    backgroundColor: '#FFFFFF',
    minWidth: 30,
    height: 30,
    paddingHorizontal: 7,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    color: '#087A32',
    fontWeight: '800',
    fontSize: 13,
  },
  readAllButton: {
    alignSelf: 'flex-end',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  readAllText: {
    color: '#087A32',
    fontWeight: '700',
    fontSize: 14,
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 5,
    paddingBottom: 25,
    flexGrow: 1,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 17,
    borderRadius: 17,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: '#E8F0E8',
    shadowColor: '#164D29',
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 3,
  },
  unreadCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#087A32',
    backgroundColor: '#FBFFFB',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#203B28',
    flex: 1,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#087A32',
    marginLeft: 10,
  },
  body: {
    color: '#647267',
    marginTop: 9,
    fontSize: 14,
    lineHeight: 21,
  },
  order: {
    color: '#087A32',
    fontWeight: '700',
    marginTop: 10,
    fontSize: 13,
  },
  date: {
    color: '#929B93',
    fontSize: 11,
    marginTop: 12,
  },
  markText: {
    color: '#087A32',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 9,
  },
  empty: {
    textAlign: 'center',
    marginTop: 70,
    color: '#849184',
    fontSize: 15,
  },
  loader: {
    marginTop: 60,
  },
});

export default NotificationsScreen;