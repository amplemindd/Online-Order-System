import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WebView } from 'react-native-webview';

const API_URL = 'https://online-order-system-1.onrender.com/api';

type Order = {
  id: number;
  status: string;
  rider_assigned: boolean | number;
};

type Rider = {
  id: number;
  name: string;
  phone: string;
  latitude: number | null;
  longitude: number | null;
  rider_status: string;
  location_updated_at?: string;
};

const mapHtml = `
<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>
html,body,#map { height:100%; margin:0; padding:0; }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
const map = L.map('map').setView([20.5937,78.9629],5);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{
  attribution:'© OpenStreetMap'
}).addTo(map);

let marker;
function updateLocation(lat,lng) {
  const position = [lat,lng];
  if (!marker) {
    marker = L.marker(position).addTo(map).bindPopup('Your delivery rider');
  } else {
    marker.setLatLng(position);
  }
  map.setView(position,16);
}
</script>
</body>
</html>
`;

export default function HomeOrderTracking({ userId }: { userId: number }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [rider, setRider] = useState<Rider | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mapReady, setMapReady] = useState(false);

  const fetchActiveOrder = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem('greenbee_auth_token');
      if (!token) {
        setOrder(null);
        return;
      }

      const response = await fetch(`${API_URL}/orders/my-orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok || !data.success) return;

      const activeOrder = (data.orders || []).find(
        (item: Order) =>
          Number(item.rider_assigned) === 1 &&
          !['delivered', 'cancelled'].includes(
            String(item.status).toLowerCase(),
          ),
      );

      setOrder(activeOrder || null);

      if (!activeOrder) {
        setRider(null);
        setExpanded(false);
      }
    } catch (error) {
      console.log('Home tracking order error:', error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const fetchRider = useCallback(async () => {
    if (!order) return;

    try {
      const token = await AsyncStorage.getItem('greenbee_auth_token');

      const response = await fetch(
        `${API_URL}/orders/my-orders/${order.id}/tracking`,
        { headers: { Authorization: `Bearer ${token}` } },
      );

      const data = await response.json();

      if (response.ok && data.success) {
        setRider(data.rider);
      }
    } catch (error) {
      console.log('Home tracking rider error:', error);
    }
  }, [order]);

  useEffect(() => {
    fetchActiveOrder();
    const interval = setInterval(fetchActiveOrder, 10000);
    return () => clearInterval(interval);
  }, [fetchActiveOrder]);

  useEffect(() => {
    if (!order) return;

    fetchRider();
    const interval = setInterval(fetchRider, 5000);
    return () => clearInterval(interval);
  }, [order, fetchRider]);

  useEffect(() => {
    if (
      mapReady &&
      rider?.latitude != null &&
      rider?.longitude != null
    ) {
      // The map receives live coordinates through injected JavaScript.
    }
  }, [mapReady, rider]);

  if (loading || !order) return null;

  const pickedUp = rider?.rider_status === 'picked_up';

  const mapScript =
    rider?.latitude != null && rider?.longitude != null
      ? `updateLocation(${Number(rider.latitude)},${Number(rider.longitude)}); true;`
      : '';

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.header}
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.85}
      >
        <View style={styles.headerText}>
          <Text style={styles.title}>🚚 Your order #{order.id}</Text>
          <Text style={styles.subtitle}>
            {pickedUp ? 'Your order is on the way!' : 'Rider has accepted your order'}
          </Text>
        </View>
        <Text style={styles.arrow}>{expanded ? '⌄' : '⌃'}</Text>
      </TouchableOpacity>

      <View style={styles.progress}>
        <View style={styles.step}>
          <View style={styles.dot} />
          <Text style={styles.stepText}>Accepted</Text>
        </View>
        <View style={[styles.line, pickedUp && styles.activeLine]} />
        <View style={styles.step}>
          <View style={[styles.dot, pickedUp && styles.activeDot]} />
          <Text style={styles.stepText}>Picked up</Text>
        </View>
        <View style={[styles.line, order.status === 'delivered' && styles.activeLine]} />
        <View style={styles.step}>
          <View style={styles.dot} />
          <Text style={styles.stepText}>Delivered</Text>
        </View>
      </View>

      {expanded && (
        <View style={styles.details}>
          {rider ? (
            <>
              <Text style={styles.riderName}>Rider: {rider.name}</Text>
              <TouchableOpacity onPress={() => Linking.openURL(`tel:${rider.phone}`)}>
                <Text style={styles.phone}>📞 {rider.phone}</Text>
              </TouchableOpacity>

              {rider.latitude != null && rider.longitude != null ? (
                <View style={styles.mapContainer}>
                  <WebView
                    source={{ html: mapHtml }}
                    javaScriptEnabled
                    domStorageEnabled
                    onLoadEnd={() => setMapReady(true)}
                    injectedJavaScript={mapScript}
                    style={styles.map}
                  />
                </View>
              ) : (
                <Text style={styles.waiting}>
                  Waiting for rider's GPS location...
                </Text>
              )}
            </>
          ) : (
            <ActivityIndicator size="small" color="#238636" />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 12,
    marginBottom: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DCEBDD',
    overflow: 'hidden',
    elevation: 3,
  },
  header: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerText: { flex: 1 },
  title: { fontSize: 14, fontWeight: '700', color: '#183D24' },
  subtitle: { fontSize: 12, color: '#57815E', marginTop: 3 },
  arrow: { fontSize: 22, color: '#238636', paddingHorizontal: 8 },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingBottom: 12,
  },
  step: { alignItems: 'center' },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#B9C8BB',
  },
  activeDot: { backgroundColor: '#238636' },
  line: {
    flex: 1,
    height: 2,
    backgroundColor: '#D5DED6',
    marginHorizontal: 5,
  },
  activeLine: { backgroundColor: '#238636' },
  stepText: { fontSize: 10, color: '#647568', marginTop: 4 },
  details: { paddingHorizontal: 12, paddingBottom: 12 },
  riderName: { fontSize: 14, fontWeight: '600', color: '#263D2B' },
  phone: { color: '#238636', marginTop: 5, fontSize: 13 },
  mapContainer: {
    height: 190,
    marginTop: 10,
    borderRadius: 10,
    overflow: 'hidden',
  },
  map: { flex: 1 },
  waiting: { fontSize: 12, color: '#777', marginTop: 10 },
});