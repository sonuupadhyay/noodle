import { useState, useEffect, useRef } from 'react';
import api from '../services/api';

export function useGeolocationTracker(isOnline, activeOrderId = null) {
  const [coords, setCoords] = useState(null);
  const [gpsActive, setGpsActive] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const lastPingTime = useRef(0);

  useEffect(() => {
    if (!isOnline) {
      setGpsActive(false);
      return;
    }

    if (!navigator.geolocation) {
      console.warn('Geolocation is not supported by this browser.');
      return;
    }

    const sendLocationPing = async (latitude, longitude, speed, heading) => {
      const now = Date.now();
      // Throttle to maximum once every 15 seconds
      if (now - lastPingTime.current < 15000) return;
      lastPingTime.current = now;

      try {
        await api.post('/delivery/location', {
          latitude,
          longitude,
          speed: speed || 0,
          heading: heading || 0,
          orderId: activeOrderId || undefined
        });
      } catch (err) {
        console.debug('Location ping failed:', err.message);
      }
    };

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, speed, heading } = pos.coords;
        setCoords({ latitude, longitude });
        setGpsActive(true);
        setPermissionDenied(false);

        sendLocationPing(latitude, longitude, speed, heading);
      },
      (err) => {
        console.warn('GPS position error:', err.message);
        if (err.code === err.PERMISSION_DENIED) {
          setPermissionDenied(true);
        }
        setGpsActive(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 5000
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [isOnline, activeOrderId]);

  return { coords, gpsActive, permissionDenied };
}

