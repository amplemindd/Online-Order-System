
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';

type NotificationItem = {
  id: number;
  order_id: number | null;
  type: string;
  title: string;
  body: string;
  is_read: number;
  created_at: string;
};

type Props = {
  authToken: string | null;
  apiBase: string;
  onBack: () => void;
  onUnreadCountChange?: (count: number) => void;
};

const NotificationsScreen: React.FC<Props> = ({
  authToken,
  apiBase,
  onBack,
  onUnreadCountChange,
}) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState('');

  const fetchNotifications = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError('');

    try {
      const response = await fetch(`${apiBase}/customer/notifications`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Unable to load notifications.');
      }

      setNotifications(result.notifications || []);
      onUnreadCountChange?.(Number(result.unreadCount || 0));
    } catch (err: any) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiBase, authToken, onUnreadCountChange]);
  if (!authToken) {
  setLoading(false);
  setError('Please log in to view notifications.');
  return;
}

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const markAsRead = async (item: NotificationItem) => {
    if (Number(item.is_read) === 1) return;
    if (!authToken) return;

    try {
      const response = await fetch(
        `${apiBase}/customer/notifications/${item.id}/read`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Unable to update notification.');
      }

      setNotifications(current =>
        current.map(notification =>
          notification.id === item.id
            ? { ...notification, is_read: 1 }
            : notification,
        ),
      );

      onUnreadCountChange?.(
        notifications.filter(
          notification =>
            notification.id !== item.id &&
            Number(notification.is_read) === 0,
        ).length,
      );
    } catch (err: any) {
      console.error('Mark notification as read error:', err);
    }
  };

  const markAllAsRead = async () => {
    if (markingAll || !notifications.some(item => Number(item.is_read) === 0)) {
      return;
    }

    setMarkingAll(true);

    try {
      const response = await fetch(
        `${apiBase}/customer/notifications/read-all`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Unable to update notifications.');
      }

      setNotifications(current =>
        current.map(item => ({ ...item, is_read: 1 })),
      );
      onUnreadCountChange?.(0);
    } catch (err: any) {
      setError(err.message || 'Unable to mark all as read.');
    } finally {
      setMarkingAll(false);
    }
  };

  const formatDate = (dateValue: string) => {
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return '';

    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderNotification = ({ item }: { item: NotificationItem }) => {
    const unread = Number(item.is_read) === 0;

    return (
      <TouchableOpacity
        style={[styles.notificationCard, unread && styles.unreadCard]}
        activeOpacity={0.75}
        onPress={() => markAsRead(item)}
      >
        <View style={[styles.iconCircle, unread && styles.unreadIconCircle]}>
          <Feather
            name={item.type?.toLowerCase().includes('cancel') ? 'x-circle' : 'package'}
            size={21}
            color="#16845C"
          />
        </View>

        <View style={styles.notificationContent}>
          <View style={styles.titleRow}>
            <Text style={styles.notificationTitle} numberOfLines={2}>
              {item.title}
            </Text>
            {unread && <View style={styles.unreadDot} />}
          </View>

          <Text style={styles.notificationBody}>{item.body}</Text>

          <View style={styles.metaRow}>
            {item.order_id != null && (
              <Text style={styles.orderText}>Order #{item.order_id}</Text>
            )}
            <Text style={styles.dateText}>{formatDate(item.created_at)}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const unreadCount = notifications.filter(
    item => Number(item.is_read) === 0,
  ).length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={onBack}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <Feather name="arrow-left" size={23} color="#202020" />
        </TouchableOpacity>

        <View style={styles.headerTextContainer}>
          <Text style={styles.headerTitle}>Notifications</Text>
          <Text style={styles.headerSubtitle}>
            {unreadCount > 0
              ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}`
              : 'You are all caught up'}
          </Text>
        </View>

        <TouchableOpacity
          onPress={markAllAsRead}
          disabled={unreadCount === 0 || markingAll}
          style={styles.markAllButton}
          activeOpacity={0.7}
        >
          {markingAll ? (
            <ActivityIndicator size="small" color="#16845C" />
          ) : (
            <Text
              style={[
                styles.markAllText,
                unreadCount === 0 && styles.disabledText,
              ]}
            >
              Read all
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#16845C" />
          <Text style={styles.helperText}>Loading notifications...</Text>
        </View>
      ) : error && notifications.length === 0 ? (
        <View style={styles.centerContainer}>
          <Feather name="wifi-off" size={38} color="#999999" />
          <Text style={styles.emptyTitle}>Unable to load notifications</Text>
          <Text style={styles.helperText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => fetchNotifications()}
          >
            <Text style={styles.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={item => String(item.id)}
          renderItem={renderNotification}
          contentContainerStyle={[
            styles.listContent,
            notifications.length === 0 && styles.emptyListContent,
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchNotifications(true)}
              colors={['#16845C']}
              tintColor="#16845C"
            />
          }
          ListEmptyComponent={
            <View style={styles.centerContainer}>
              <View style={styles.emptyIcon}>
                <Feather name="bell-off" size={34} color="#16845C" />
              </View>
              <Text style={styles.emptyTitle}>No notifications yet</Text>
              <Text style={styles.helperText}>
                Your order updates and other notifications will appear here.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F9F8',
  },
  header: {
    minHeight: 76,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  backButton: {
    width: 38,
    height: 42,
    justifyContent: 'center',
  },
  headerTextContainer: {
    flex: 1,
    marginLeft: 7,
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: '#202020',
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#888888',
    marginTop: 3,
  },
  markAllButton: {
    paddingVertical: 9,
    paddingHorizontal: 5,
    minWidth: 54,
    alignItems: 'center',
  },
  markAllText: {
    color: '#16845C',
    fontSize: 12,
    fontWeight: '700',
  },
  disabledText: {
    color: '#BBBBBB',
  },
  listContent: {
    padding: 14,
    paddingBottom: 30,
  },
  emptyListContent: {
    flexGrow: 1,
  },
  notificationCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    padding: 14,
    marginBottom: 11,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  unreadCard: {
    backgroundColor: '#F0FAF5',
    borderColor: '#D5EDE1',
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#EAF5EF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  unreadIconCircle: {
    backgroundColor: '#DDF2E7',
  },
  notificationContent: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  notificationTitle: {
    flex: 1,
    color: '#222222',
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#16845C',
    marginLeft: 8,
  },
  notificationBody: {
    color: '#666666',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    marginTop: 9,
  },
  orderText: {
    color: '#16845C',
    fontSize: 10,
    fontWeight: '700',
  },
  dateText: {
    color: '#999999',
    fontSize: 10,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 35,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#EAF5EF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333333',
    marginTop: 14,
    textAlign: 'center',
  },
  helperText: {
    color: '#888888',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 7,
  },
  retryButton: {
    backgroundColor: '#16845C',
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 18,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});

export default NotificationsScreen;
