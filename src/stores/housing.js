import { defineStore } from 'pinia'
import api from '@/lib/axios'
import { useHotelsStore } from './hotels'

export const useHousingStore = defineStore('housing', {
    state: () => ({
        housingData: [], // Nested data (Hotels -> Rooms)
        assignments: [], // Flat list from RoomAssignmentController
        isLoading: false,
        error: null
    }),
    actions: {
        async fetchTripHousing(tripId) {
            this.isLoading = true
            this.error = null

            try {
                const response = await api.get(`/trips/${tripId}/housing`)
                const rawData = response.data.data || response.data
                this.housingData = Array.isArray(rawData) ? rawData : []
            } catch (err) {
                console.error('Fetch housing data failed:', err)
                this.error = 'فشل في تحميل بيانات السكن'
            } finally {
                this.isLoading = false
            }
        },

        async fetchRoomAssignments() {
            this.isLoading = true
            this.error = null
            try {
                // Hits RoomAssignmentController@index
                const response = await api.get('/room-assignments')
                const rawData = response.data.data || response.data
                this.assignments = Array.isArray(rawData) ? rawData : []
            } catch (err) {
                console.error('Fetch assignments failed:', err)
                this.error = 'فشل في تحميل سجل التسكين'
            } finally {
                this.isLoading = false
            }
        },

        async assignPilgrimToRoom(payload) {
            // payload: { trip_id, pilgrim_id, room_id, status }
            this.isLoading = true
            this.error = null

            // 1. Local Capacity Validation (Frontend Safety)
            if (payload.room && payload.room.occupants && payload.room.occupants.length >= payload.room.capacity) {
                this.error = 'عذراً، الغرفة وصلت للسعة القصوى'
                this.isLoading = false
                throw new Error('CAPACITY_REACHED')
            }

            try {
                const response = await api.post('/room-assignments', {
                    trip_id: payload.trip_id,
                    pilgrim_id: payload.pilgrim_id,
                    room_id: payload.room_id,
                    status: payload.status || 'CONFIRMED'
                })

                if (response.status === 201 || response.status === 200) {
                    await this.fetchRoomAssignments()
                    const hotelsStore = useHotelsStore()
                    await hotelsStore.fetchHotels()
                }
                return response.data
            } catch (err) {
                console.error('Assign pilgrim failed:', err)
                this.error = err.response?.data?.message || 'فشل في عملية التسكين'
                throw err
            } finally {
                this.isLoading = false
            }
        },

        async updateAssignmentStatus(assignmentId, status) {
            this.isLoading = true
            try {
                const response = await api.put(`/room-assignments/${assignmentId}`, { status })
                await this.fetchRoomAssignments()
                const hotelsStore = useHotelsStore()
                await hotelsStore.fetchHotels()
                return response.data
            } catch (err) {
                console.error('Update assignment failed:', err)
                throw err
            } finally {
                this.isLoading = false
            }
        }
    }
})
