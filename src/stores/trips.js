import { defineStore } from 'pinia'
import api from '@/lib/axios'

export const useTripsStore = defineStore('trips', {
    state: () => ({
        trips: [],
        isLoading: false,
        error: null
    }),
    actions: {
        async fetchTrips() {
            this.isLoading = true
            this.error = null
            try {
                const response = await api.get('/trips')
                const rawData = response.data.data || response.data
                const tripsArray = Array.isArray(rawData) ? rawData : []

                console.log('[Trips Store] Raw trips data from backend:', tripsArray)
                if (tripsArray.length > 0) {
                    console.log('[Trips Store] First trip structure:', tripsArray[0])
                    console.log('[Trips Store] Accommodations field:', tripsArray[0].accommodations || tripsArray[0].linked_accommodations)
                }

                const statusMap = {
                    'ACTIVE': 'ONGOING',
                    'SCHEDULED': 'PLANNED'
                }

                this.trips = tripsArray.map(t => {
                    const rawStatus = (t.status || 'PLANNED').toUpperCase()
                    const mappedStatus = statusMap[rawStatus] || rawStatus

                    // Normalize linked accommodations from backend
                    let normalizedAccommodations = []
                    if (t.accommodations && Array.isArray(t.accommodations)) {
                        normalizedAccommodations = t.accommodations.map(acc => ({
                            hotelId: acc.accommodation_id || acc.id,
                            hotelName: acc.hotel_name || acc.name || 'فندق غير معروف',
                            rooms: acc.rooms || [],
                            check_in: acc.pivot?.check_in || acc.check_in || '',
                            check_out: acc.pivot?.check_out || acc.check_out || '',
                            city: acc.city
                        }))
                    } else if (t.linked_accommodations && Array.isArray(t.linked_accommodations)) {
                        normalizedAccommodations = t.linked_accommodations
                    }

                    // Map Transports (Vehicles) - Handle various possible key names from backend
                    const rawTransports = t.transports || t.trip_transports || t.vehicles || []
                    const mappedTransports = Array.isArray(rawTransports) ? rawTransports.map(tr => ({
                        id: tr.id || tr.transport_id,
                        transport_type: tr.transport_type || tr.vehicle?.transport_type || 'مركبة',
                        driver_name: tr.driver?.name || tr.vehicle?.driver?.name || 'بدون سائق',
                        route_name: tr.route?.route_name || 'مسار غير محدد',
                        start_location: tr.route?.start_location,
                        end_location: tr.route?.end_location,
                        departure_time: tr.pivot?.departure_time || tr.departure_time,
                        arrival_time: tr.pivot?.arrival_time || tr.arrival_time
                    })) : []

                    if (mappedTransports.length > 0) {
                        console.log(`[Trip Store] Trip ${t.id} has ${mappedTransports.length} transports`, mappedTransports)
                    }

                    return {
                        ...t,
                        id: t.id || t.trip_id,
                        trip_name: t.trip_name || t.name || '',
                        flight_number: t.flight_number || '',
                        airline: t.airline || '',
                        route: t.route || '',
                        start_date: t.start_date || '',
                        end_date: t.end_date || '',
                        status: mappedStatus,
                        capacity: t.capacity || 50,
                        linked_accommodations: normalizedAccommodations,
                        transports: mappedTransports,
                        stages: (t.stages || t.activities || []).map(s => {
                            // DEBUG: Log stage raw data
                            // console.log('[TripStore] Raw Stage/Activity:', s);
                            return {
                                activity_id: s.activity_id || s.id,
                                trip_id: s.trip_id || t.id,
                                activity_type: s.activity_type || s.title || s.name || '',
                                location: s.location || '',
                                activity_date: s.activity_date || t.start_date || '',
                                activity_time: s.activity_time || s.time || '',
                                end_time: s.end_time || '',
                                status: s.status || 'SCHEDULED',
                                description: s.description || ''
                            }
                        })
                    }
                })

                this.error = null
            } catch (err) {
                console.error('Fetch trips failed:', err)
                this.error = 'فشل في تحميل بيانات الرحلات'
            } finally {
                this.isLoading = false
            }
        },

        async addTrip(tripData) {
            this.isLoading = true
            this.error = null
            try {
                // Validation: end_date >= start_date (Frontend side as well)
                if (tripData.start_date && tripData.end_date) {
                    if (new Date(tripData.end_date) < new Date(tripData.start_date)) {
                        throw new Error('تاريخ الانتهاء لا يمكن أن يكون قبل تاريخ البدء');
                    }
                }

                const payload = {
                    trip_name: tripData.trip_name || `${tripData.flight_number} - ${tripData.airline}`.trim(),
                    flight_number: tripData.flight_number,
                    airline: tripData.airline,
                    route: tripData.route,
                    start_date: tripData.start_date,
                    end_date: tripData.end_date,
                    status: (tripData.status || 'PLANNED').toUpperCase(),
                    capacity: parseInt(tripData.capacity || 50),
                    stages: Array.isArray(tripData.stages) ? tripData.stages.map(s => ({
                        activity_id: s.activity_id,
                        trip_id: s.trip_id,
                        activity_type: s.activity_type,
                        location: s.location,
                        activity_date: s.activity_date,
                        activity_time: s.activity_time ? (s.activity_time.length === 5 ? s.activity_time : s.activity_time.substring(0, 5)) : null,
                        end_time: s.end_time ? (s.end_time.length === 5 ? s.end_time : s.end_time.substring(0, 5)) : null,
                        status: (s.status || 'scheduled').toUpperCase()
                    })) : []
                }
                const response = await api.post('/trips', payload)
                await this.fetchTrips()
                return response.data.data || response.data
            } catch (err) {
                console.error('Add trip failed:', err)
                let apiError = 'فشل في إضافة الرحلة'
                if (err.response?.status === 422) {
                    const validationErrors = err.response.data.errors;
                    apiError = validationErrors ? Object.values(validationErrors).flat().join(' | ') : err.response.data.message;
                } else {
                    apiError = err.message || apiError;
                }
                this.error = apiError
                throw err
            } finally {
                this.isLoading = false
            }
        },

        async updateTrip(id, tripData) {
            this.isLoading = true
            this.error = null
            try {
                // Validation: end_date >= start_date
                if (tripData.start_date && tripData.end_date) {
                    if (new Date(tripData.end_date) < new Date(tripData.start_date)) {
                        throw new Error('تاريخ الانتهاء لا يمكن أن يكون قبل تاريخ البدء');
                    }
                }

                const payload = {
                    trip_name: tripData.trip_name || tripData.name,
                    flight_number: tripData.flight_number,
                    airline: tripData.airline,
                    route: tripData.route,
                    start_date: tripData.start_date,
                    end_date: tripData.end_date,
                    status: (tripData.status || 'PLANNED').toUpperCase(),
                    capacity: parseInt(tripData.capacity || 50)
                }
                const response = await api.put(`/trips/${id}`, payload)
                await this.fetchTrips()
                return response.data.data || response.data
            } catch (err) {
                console.error('Update trip failed:', err)
                let apiError = 'فشل في تحديث الرحلة'
                if (err.response?.status === 422) {
                    const validationErrors = err.response.data.errors;
                    apiError = validationErrors ? Object.values(validationErrors).flat().join(' | ') : err.response.data.message;
                } else {
                    apiError = err.message || apiError;
                }
                this.error = apiError
                throw err
            } finally {
                this.isLoading = false
            }
        },

        async deleteTrip(id) {
            this.isLoading = true
            this.error = null
            try {
                await api.delete(`/trips/${id}`)
                await this.fetchTrips()
            } catch (err) {
                console.error('Delete trip failed:', err)
                this.error = 'فشل في حذف الرحلة'
                throw err
            } finally {
                this.isLoading = false
            }
        },

        async cancelTrip(id) {
            this.isLoading = true
            this.error = null
            try {
                // Assuming there is a cancel endpoint or we just update status
                await api.patch(`/trips/${id}/cancel`)
                await this.fetchTrips()
            } catch (err) {
                // Fallback to update if cancel endpoint doesn't exist
                try {
                    await this.updateTrip(id, { status: 'CANCELLED' })
                } catch (updateErr) {
                    console.error('Cancel trip failed:', updateErr)
                    this.error = 'فشل في إلغاء الرحلة'
                    throw updateErr
                }
            } finally {
                this.isLoading = false
            }
        },

        async addTransportToTrip(payload) {
            this.isLoading = true;
            this.error = null;
            try {
                // Format dates for backend (YYYY-MM-DD HH:mm:ss)
                const formatTime = (time) => {
                    if (!time) return null;
                    return time.replace('T', ' ') + ':00';
                };

                const updateData = {
                    trip_id: payload.trip_id,
                    route_id: payload.route_id,
                    driver_id: payload.driver_id,
                    transport_type: payload.transport_type,
                    departure_time: formatTime(payload.departure_time),
                    arrival_time: formatTime(payload.arrival_time),
                    // Including transport_id as vehicle_id if needed, but per prompt strictness allowing it to be defined by driver/type
                    // However, it's safer to include original ID if the backend allows it for tracking
                    vehicle_id: payload.transport_id
                };

                // Changed to POST /transports per user instruction to "Add" transport rather than update existing
                const response = await api.post('/transports', updateData);

                await this.fetchTrips();
                return response.data;
            } catch (err) {
                console.error('Add transport to trip failed:', err);
                this.error = err.response?.data?.message || 'فشل في إضافة النقل للرحلة';
                throw err;
            } finally {
                this.isLoading = false;
            }
        },
        async addActivity(payload) {
            this.isLoading = true;
            this.error = null;
            try {
                // Ensure time format HH:mm:ss
                const formatTime = (t) => t ? (t.length === 5 ? t + ':00' : t) : null;

                const data = {
                    trip_id: payload.trip_id,
                    activity_type: payload.activity_type,
                    location: payload.location,
                    activity_date: payload.activity_date,
                    activity_time: formatTime(payload.activity_time),
                    end_time: formatTime(payload.end_time),
                    status: payload.status || 'SCHEDULED',
                    description: payload.description
                };

                const response = await api.post('/activities', data);
                await this.fetchTrips();
                return response.data;
            } catch (err) {
                console.error('Add activity failed:', err);
                this.error = err.response?.data?.message || 'فشل في إضافة النشاط';
                throw err;
            } finally {
                this.isLoading = false;
            }
        },
        async updateActivity(activityId, payload) {
            this.isLoading = true;
            this.error = null;
            try {
                const formatTime = (t) => t ? (t.length === 5 ? t + ':00' : t) : null;

                const data = {
                    trip_id: payload.trip_id,
                    activity_type: payload.activity_type,
                    location: payload.location,
                    activity_date: payload.activity_date,
                    activity_time: formatTime(payload.activity_time),
                    end_time: formatTime(payload.end_time),
                    status: payload.status || 'SCHEDULED',
                    description: payload.description
                };

                // Use activityId in URL (assuming /activities/:id)
                const response = await api.put(`/activities/${activityId}`, data);
                await this.fetchTrips();
                return response.data;
            } catch (err) {
                console.error('Update activity failed:', err);
                this.error = err.response?.data?.message || 'فشل في تحديث النشاط';
                throw err;
            } finally {
                this.isLoading = false;
            }
        },
        async deleteActivity(activityId) {
            this.isLoading = true;
            this.error = null;
            try {
                await api.delete(`/activities/${activityId}`);
                await this.fetchTrips();
            } catch (err) {
                console.error('Delete activity failed:', err);
                this.error = err.response?.data?.message || 'فشل في حذف النشاط';
                throw err;
            } finally {
                this.isLoading = false;
            }
        }
    }
})
