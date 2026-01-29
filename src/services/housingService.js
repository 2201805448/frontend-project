import api from '@/lib/axios'

export const housingService = {
    async getHousingUnits() {
        const response = await api.get('/admin/housing/units')
        return response.data
    },

    async getRoomDetails(hotelId, roomId) {
        const response = await api.get(`/admin/housing/hotels/${hotelId}/rooms/${roomId}`)
        return response.data
    },

    async getUnassignedPilgrims() {
        const response = await api.get('/admin/housing/unassigned-pilgrims')
        return response.data
    },

    async assignPilgrim(hotelId, roomId, pilgrimId) {
        const response = await api.post('/admin/housing/assign', {
            hotel_id: hotelId,
            room_id: roomId,
            pilgrim_id: pilgrimId
        })
        return response.data
    },

    async vacateRoom(hotelId, roomId, pilgrimId) {
        const response = await api.post('/admin/housing/vacate', {
            hotel_id: hotelId,
            room_id: roomId,
            pilgrim_id: pilgrimId
        })
        return response.data
    },

    async getPilgrimAccommodation() {
        const response = await api.get('/my-accommodations')
        return response.data
    },

    async getPersonalRoomAssignment() {
        const response = await api.get('/my-room-assignment')
        return response.data
    }
}
