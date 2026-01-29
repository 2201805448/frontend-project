import api from '@/lib/axios'

/**
 * Service for managing Pilgrim Bookings
 * Controller: BookingController
 */
export const bookingService = {
    /**
     * Fetch bookings for current user or all bookings for admin
     */
    async getBookings(userId, isAdmin) {
        try {
            const endpoint = '/bookings'
            const response = await api.get(endpoint)
            return response.data.data || response.data || []
        } catch (err) {
            console.error('Fetch bookings failed:', err)
            return []
        }
    },

    /**
     * Create a new booking
     * REQUIREMENT: package_id is mandatory
     */
    async createBooking(bookingData) {
        if (!bookingData.packageId && !bookingData.package_id) {
            throw new Error('يجب اختيار باقة لإتمام الحجز (Package selection is required)')
        }

        try {
            const payload = {
                user_id: bookingData.user_id,
                trip_id: bookingData.trip_id,
                package_id: bookingData.packageId || bookingData.package_id,
                total_price: bookingData.total_price,
                companions: Number(bookingData.companions || 0),
                duration: bookingData.duration,
                notes: bookingData.notes || ''
            }

            const response = await api.post('/bookings', payload)
            return response.data.data || response.data
        } catch (err) {
            console.error('Create booking failed:', err)
            throw err
        }
    },

    /**
     * Request an edit for a booking (Pilgrim)
     */
    async requestEdit(bookingId, updates) {
        try {
            const response = await api.patch(`/bookings/${bookingId}/request-edit`, updates)
            return response.data.data || response.data
        } catch (err) {
            console.error('Request edit failed:', err)
            throw err
        }
    },

    /**
     * Request cancellation (Pilgrim)
     */
    async requestCancel(bookingId) {
        try {
            const response = await api.post(`/bookings/${bookingId}/request-cancel`)
            return response.data.data || response.data
        } catch (err) {
            console.error('Request cancel failed:', err)
            throw err
        }
    },

    /**
     * Approve an edit request (Admin)
     */
    async approveEdit(bookingId) {
        try {
            const response = await api.post(`/bookings/${bookingId}/approve-edit`)
            return response.data.data || response.data
        } catch (err) {
            console.error('Approve edit failed:', err)
            throw err
        }
    },

    /**
     * Reject an edit request (Admin)
     */
    async rejectEdit(bookingId) {
        try {
            const response = await api.post(`/bookings/${bookingId}/reject-edit`)
            return response.data.data || response.data
        } catch (err) {
            console.error('Reject edit failed:', err)
            throw err
        }
    },

    /**
     * Approve cancellation (Admin)
     */
    async approveCancel(bookingId) {
        try {
            const response = await api.post(`/bookings/${bookingId}/approve-cancel`)
            return response.data.data || response.data
        } catch (err) {
            console.error('Approve cancel failed:', err)
            throw err
        }
    }
}
