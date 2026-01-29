import api from '@/lib/axios'

export const tripService = {
    /**
     * Get specific trip details for a pilgrim based on their package
     */
    async getPilgrimTrip() {
        const response = await api.get('/my-trip')
        return response.data
    },

    /**
     * Get all trips (Admin)
     */
    async getAllTrips() {
        const response = await api.get('/admin/trips')
        return response.data
    },

    /**
     * Get details for a specific trip
     */
    async getTripById(tripId) {
        const response = await api.get(`/admin/trips/${tripId}`)
        return response.data
    }
}
