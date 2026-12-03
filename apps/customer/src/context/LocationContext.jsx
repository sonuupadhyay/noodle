import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const LocationContext = createContext(null);
const LOCATION_STORAGE_KEY = 'noodle_delivery_location';

export function LocationProvider({ children }) {
  const [location, setLocationState] = useState(() => {
    try {
      const saved = localStorage.getItem(LOCATION_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      label: '',
      city: '',
      locality: '',
      pincode: '',
      lat: null,
      lng: null,
      selectedAddressId: null
    };
  });

  const [suggestedLocations, setSuggestedLocations] = useState({ cities: [], pincodes: [], localities: [] });
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);
  const [gpsError, setGpsError] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(location));
    } catch (e) {}
  }, [location]);

  const fetchSuggestions = useCallback(async () => {
    try {
      const res = await api.get('/restaurants/locations/suggest');
      if (res?.success && res.data) {
        setSuggestedLocations(res.data);
      }
    } catch (err) {
      // silent fallback
    }
  }, []);

  const fetchSavedAddresses = useCallback(async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('pjm_customer_token') : null;
    if (!token) {
      setSavedAddresses([]);
      return;
    }
    try {
      const res = await api.get('/customer/addresses');
      if (res?.success && Array.isArray(res.data)) {
        setSavedAddresses(res.data);
      }
    } catch (err) {}
  }, []);

  useEffect(() => {
    fetchSuggestions();
    fetchSavedAddresses();
  }, [fetchSuggestions, fetchSavedAddresses]);

  const setLocation = useCallback((nextLoc) => {
    setLocationState((prev) => ({
      label: nextLoc.label || nextLoc.locality || nextLoc.city || nextLoc.pincode || '',
      city: nextLoc.city ?? prev.city ?? '',
      locality: nextLoc.locality ?? '',
      pincode: nextLoc.pincode ?? '',
      lat: nextLoc.lat ?? null,
      lng: nextLoc.lng ?? null,
      selectedAddressId: nextLoc.selectedAddressId ?? null
    }));
  }, []);

  const selectSavedAddress = useCallback((addr) => {
    if (!addr) return;
    const coords = addr.location?.coordinates;
    setLocationState({
      label: `${addr.label}: ${addr.locality}, ${addr.city}`,
      city: addr.city || '',
      locality: addr.locality || '',
      pincode: addr.pincode || '',
      lat: Array.isArray(coords) && coords.length === 2 ? coords[1] : null,
      lng: Array.isArray(coords) && coords.length === 2 ? coords[0] : null,
      selectedAddressId: addr._id
    });
    setIsModalOpen(false);
  }, []);

  const clearLocation = useCallback(() => {
    setLocationState({
      label: '',
      city: '',
      locality: '',
      pincode: '',
      lat: null,
      lng: null,
      selectedAddressId: null
    });
  }, []);

  const detectCurrentLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser. Please select your city or PIN code manually.');
      return;
    }
    setDetectingGps(true);
    setGpsError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let city = '';
        let locality = '';
        let pincode = '';
        try {
          const geoRes = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
            { headers: { Accept: 'application/json' } }
          );
          if (geoRes.ok) {
            const geoData = await geoRes.json();
            const addr = geoData.address || {};
            city = addr.city || addr.town || addr.state_district || '';
            locality = addr.suburb || addr.neighbourhood || addr.road || '';
            pincode = addr.postcode || '';
          }
        } catch (e) {
          // Coordinates still work cleanly with Haversine distance even if reverse geocoder is unreachable
        }
        setLocationState({
          label: locality && city ? `${locality}, ${city}` : city || `GPS (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
          city,
          locality,
          pincode,
          lat,
          lng,
          selectedAddressId: null
        });
        setDetectingGps(false);
        setIsModalOpen(false);
      },
      (err) => {
        setDetectingGps(false);
        setGpsError(
          err.code === 1
            ? 'Location permission denied. Choose a city, locality, or PIN code below.'
            : 'Unable to detect GPS location right now. Please enter your city or PIN code.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  return (
    <LocationContext.Provider
      value={{
        location,
        setLocation,
        clearLocation,
        selectSavedAddress,
        detectCurrentLocation,
        detectingGps,
        gpsError,
        suggestedLocations,
        savedAddresses,
        refreshSavedAddresses: fetchSavedAddresses,
        isModalOpen,
        openLocationModal: () => setIsModalOpen(true),
        closeLocationModal: () => setIsModalOpen(false)
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocationContext() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocationContext must be used inside LocationProvider');
  return ctx;
}
