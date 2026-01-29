import { defineStore } from 'pinia'
import api from '@/lib/axios'

export const useHotelsStore = defineStore('hotels', {
    state: () => ({
        hotels: [],
        isLoading: false,
        error: null
    }),
    actions: {
        async fetchHotels() {
            this.isLoading = true
            this.error = null

            try {
                // 1. Dual Fetch: Pull accommodations and rooms in parallel for maximum synchronization
                const [accResponse, roomsResponse] = await Promise.allSettled([
                    api.get('/accommodations'),
                    api.get('/rooms')
                ])

                // 2. Extract Accommodations
                let hotelsArray = [];
                if (accResponse.status === 'fulfilled') {
                    const data = accResponse.value.data;
                    if (Array.isArray(data)) hotelsArray = data;
                    else if (data?.data && Array.isArray(data.data)) hotelsArray = data.data;
                    else if (data?.accommodations && Array.isArray(data.accommodations)) hotelsArray = data.accommodations;
                }

                // 3. Extract Rooms
                let allRooms = [];
                if (roomsResponse.status === 'fulfilled') {
                    const data = roomsResponse.value.data;
                    if (Array.isArray(data)) allRooms = data;
                    else if (data?.data && Array.isArray(data.data)) allRooms = data.data;
                    else if (data?.rooms && Array.isArray(data.rooms)) allRooms = data.rooms;
                }

                console.log(`[Hotels Store] Fetched ${hotelsArray.length} hotels and ${allRooms.length} standalone rooms.`)

                // 4. Normalization & Merging
                this.hotels = hotelsArray.map((h, index) => {
                    const hotel_id = h.accommodation_id || h.id || `idx-${index}`;

                    // Priority 1: Rooms from the dedicated index (matched by ID)
                    // Priority 2: Nested rooms in the hotel object (if eager loaded)
                    const standaloneRooms = allRooms.filter(r =>
                        String(r.accommodation_id) === String(hotel_id) ||
                        String(r.hotel_id) === String(hotel_id)
                    );

                    const sourceRooms = standaloneRooms.length > 0 ? standaloneRooms : (Array.isArray(h.rooms) ? h.rooms : []);

                    return {
                        ...h,
                        accommodation_id: hotel_id,
                        id: h.id || h.accommodation_id || `idx-${index}`,
                        hotel_name: h.hotel_name || h.name || 'فندق بدون اسم',
                        city: h.city || h.hotel_location || h.location || 'غير محدد',
                        room_type: h.room_type || 'standard',
                        capacity: h.capacity || 0,
                        notes: h.notes || '',
                        start: Number(h.start || h.stars || 0),
                        email: h.email || h.contact_email || '',
                        phone: h.phone || h.contact_phone || '',
                        rooms: sourceRooms.map((r, rIdx) => ({
                            ...r,
                            id: r.id || r.room_id || `r-${index}-${rIdx}`,
                            room_type: r.room_type || r.type || 'standard',
                            status: r.status || 'AVAILABLE'
                        }))
                    };
                });

                this.error = null;
            } catch (err) {
                console.error('[Hotels Store] Global Fetch Failed:', err);
                this.error = 'فشل في تحديث بيانات الفنادق والغرف';
            } finally {
                this.isLoading = false;
            }
        },

        async addHotel(hotelData) {
            this.isLoading = true
            this.error = null

            // Payload for creating a BRAND NEW hotel
            const payload = {
                hotel_name: hotelData.hotel_name,
                city: hotelData.city,
                start: Number(hotelData.start || hotelData.stars || 0),
                email: hotelData.email || hotelData.contact_email || '',
                phone: hotelData.phone || hotelData.contact_phone || '',
                capacity: Number(hotelData.capacity || 0),
                room_type: hotelData.room_type || 'standard',
                notes: hotelData.notes || '',
                status: 'active'
            }

            // 1. Validation Check: Ensure all required fields are present for creation
            const requiredFields = ['hotel_name', 'city', 'start', 'email', 'phone', 'capacity']
            const missingFields = requiredFields.filter(field => !payload[field] && payload[field] !== 0)

            if (missingFields.length > 0) {
                this.error = `Required fields missing for new hotel: ${missingFields.join(', ')}`
                this.isLoading = false
                console.error('[Hotels Store] Validation Failed:', this.error)
                throw new Error(this.error)
            }

            console.log('[Hotels Store] Sending Create Request:', payload)

            try {
                // Hits AccommodationController@store (Create)
                const response = await api.post('/accommodations', payload)

                if (response.status === 201 || response.status === 200) {
                    console.log('[Hotels Store] Created successfully:', response.data)
                    await this.fetchHotels()
                    return response.data
                }
            } catch (err) {
                console.error('[Hotels Store] Add hotel failed:', err)
                const apiError = err.response?.data?.message || err.response?.data?.errors || 'Failed to create hotel'
                this.error = apiError
                throw err
            } finally {
                this.isLoading = false
            }
        },

        /**
         * Link an existing hotel to a trip
         * Controller: TripController@addHotel
         */
        async linkHotelToTrip(data) {
            this.isLoading = true
            this.error = null

            // Validation: Ensure accommodation_id exists and is valid
            if (!data.accommodation_id || !data.trip_id) {
                this.error = 'بيانات الربط غير مكتملة (المجموعة أو الفندق)';
                this.isLoading = false;
                throw new Error(this.error);
            }

            const payload = {
                accommodation_id: parseInt(data.accommodation_id),
                trip_id: parseInt(data.trip_id),
                check_in: data.check_in,
                check_out: data.check_out,
                rooms: data.rooms
            }

            console.log('[Hotels Store] Sending Link Request to /trips/add-hotel:', payload)

            try {
                // Corrected endpoint per user requirement
                const response = await api.post('/trips/add-hotel', payload)

                if (response.status === 201 || response.status === 200) {
                    return response.data
                }
            } catch (err) {
                console.error('[Hotels Store] Linking failed:', err)
                let apiError = 'فشل في ربط الفندق بالرحلة'
                if (err.response?.status === 422) {
                    const validationErrors = err.response.data.errors;
                    apiError = validationErrors ? Object.values(validationErrors).flat().join(' | ') : err.response.data.message;
                }
                this.error = apiError
                throw err
            } finally {
                this.isLoading = false
            }
        },

        async unlinkHotelFromTrip(tripId, hotelId) {
            this.isLoading = true
            this.error = null
            try {
                // Assuming DELETE /trips/{trip_id}/hotels/{hotel_id} or similar
                const response = await api.delete(`/trips/${tripId}/hotels/${hotelId}`)
                return response.data
            } catch (err) {
                console.error('[Hotels Store] Unlinking failed:', err)
                this.error = 'فشل في حذف ربط الفندق'
                throw err
            } finally {
                this.isLoading = false
            }
        },

        async updateHotel(id, updatedData) {
            this.isLoading = true
            this.error = null

            if (!id) {
                this.error = 'خطأ: رقم المعرف للفندق مفقود'
                this.isLoading = false
                return
            }

            // 1. Map and Clean Payload (Consistent with create)
            const payload = {
                hotel_name: updatedData.hotel_name,
                city: updatedData.city || updatedData.hotel_location,
                start: Number(updatedData.start || updatedData.stars || 0),
                email: updatedData.email || updatedData.contact_email,
                phone: updatedData.phone || updatedData.contact_phone,
                room_type: updatedData.room_type || 'standard',
                capacity: Number(updatedData.capacity),
                notes: updatedData.notes || '',
                rooms: updatedData.rooms || []
            }

            // 2. Validation
            const requiredFields = ['hotel_name', 'city', 'start', 'email', 'phone', 'capacity']
            const missingFields = requiredFields.filter(f => !payload[f] && payload[f] !== 0)

            if (missingFields.length > 0) {
                const errorMsg = `Required fields missing for update: ${missingFields.join(', ')}`
                this.error = errorMsg
                this.isLoading = false
                throw new Error(errorMsg)
            }

            console.log(`[Hotels Store] Updating accommodation_id: ${id}`, payload)

            try {
                // 3. Clean Axios PUT Request
                const response = await api.put(`/accommodations/${id}`, payload)

                if (response.status === 200) {
                    console.log('[Hotels Store] Update successful:', response.data)
                    await this.fetchHotels()
                    return response.data
                }
            } catch (err) {
                console.error('[Hotels Store] Update failed:', err)
                const apiError = err.response?.data?.message || 'فشل في تحديث بيانات الفندق'
                this.error = apiError
                throw err
            } finally {
                this.isLoading = false
            }
        },

        async deleteHotel(id) {
            // id here should be accommodation_id
            this.isLoading = true
            this.error = null

            if (!id) {
                console.error('[Hotels Store] CRITICAL: Attempting to delete hotel with missing accommodation_id!')
                this.error = 'خطأ: رقم المعرف للفندق مفقود'
                this.isLoading = false
                return
            }

            console.log(`[Hotels Store] Deleting accommodation_id: ${id}`)

            try {
                const url = `/accommodations/${id}`
                console.log(`[Hotels Store] DELETE request to: ${url}`)

                const response = await api.delete(url)
                console.log('[Hotels Store] Delete successful:', response.data)

                if (response.status === 200 || response.status === 204) {
                    await this.fetchHotels()
                }
                return response.data
            } catch (err) {
                console.error('[Hotels Store] Delete accommodation failed:', err)
                console.error('[Hotels Store] Error response:', JSON.stringify(err.response?.data, null, 2))
                console.error('[Hotels Store] Request URL was:', err.config?.url)

                this.error = err.response?.data?.message || 'فشل في حذف الفندق'
                throw err
            } finally {
                this.isLoading = false
            }
        },
        async addRoom(roomData) {
            this.isLoading = true
            this.error = null

            // Map frontend naming to backend expectation if necessary
            const payload = {
                accommodation_id: roomData.accommodation_id,
                room_number: roomData.room_number,
                room_type: roomData.room_type,
                capacity: Number(roomData.capacity),
                floor: roomData.floor,
                price: Number(roomData.price),
                status: roomData.status || 'AVAILABLE'
            }

            console.log('[Hotels Store] Creating individual room:', payload)

            try {
                const response = await api.post('/rooms', payload)
                if (response.status === 201 || response.status === 200) {
                    await this.fetchHotels()
                    return response.data
                }
            } catch (err) {
                console.error('[Hotels Store] Room creation failed:', err)
                this.error = err.response?.data?.message || 'فشل في إضافة الغرفة'
                throw err
            } finally {
                this.isLoading = false
            }
        },
        async updateRoom(roomId, roomData) {
            this.isLoading = true
            this.error = null

            const payload = {
                accommodation_id: roomData.accommodation_id,
                room_number: roomData.room_number,
                room_type: roomData.room_type,
                capacity: Number(roomData.capacity),
                floor: roomData.floor,
                price: Number(roomData.price),
                status: roomData.status
            }

            try {
                const response = await api.put(`/rooms/${roomId}`, payload)
                await this.fetchHotels()
                return response.data
            } catch (err) {
                console.error('[Hotels Store] Room update failed:', err)
                this.error = err.response?.data?.message || 'فشل في تحديث الغرفة'
                throw err
            } finally {
                this.isLoading = false
            }
        },
        async deleteRoom(roomId) {
            this.isLoading = true
            try {
                await api.delete(`/rooms/${roomId}`)
                await this.fetchHotels()
            } catch (err) {
                console.error('[Hotels Store] Room deletion failed:', err)
                throw err
            } finally {
                this.isLoading = false
            }
        }
    }
})