import { defineStore } from 'pinia'
import api from '@/lib/axios'

export const useTransportsStore = defineStore('transports', {
    state: () => ({
        transports: [],
        isLoading: false,
        error: null
    }),
    actions: {
        async fetchTransports() {
            this.isLoading = true
            this.error = null
            try {
                const response = await api.get('/transports')
                const rawData = response.data.data || response.data
                const transportsArray = Array.isArray(rawData) ? rawData : []

                this.transports = transportsArray.map(t => ({
                    ...t,
                    id: t.transport_id || t.id,
                    transport_id: t.transport_id || t.id,
                    transport_type: t.transport_type,
                    route_id: t.route_id,
                    route: t.route, // Nested route object
                    departure_time: t.departure_time,
                    arrival_time: t.arrival_time,
                    notes: t.notes,
                    driver_id: t.driver_id,
                    driver: t.driver // Expecting nested driver object for display
                }))
            } catch (err) {
                console.error('Fetch transports failed:', err)
                this.error = 'فشل في تحميل بيانات النقل'
            } finally {
                this.isLoading = false
            }
        },

        async addTransport(transportData) {
            this.isLoading = true
            this.error = null
            try {
                const payload = {
                    transport_type: transportData.transport_type,
                    route_from: transportData.route_from || transportData.route?.start_location,
                    route_to: transportData.route_to || transportData.route?.end_location,
                    departure_time: transportData.departure_time ? (transportData.departure_time.length === 5 ? transportData.departure_time : transportData.departure_time.substring(0, 5)) : null,
                    notes: transportData.notes,
                    driver_id: transportData.driver_id,
                    trip_id: transportData.trip_id
                }
                const response = await api.post('/transports', payload)
                await this.fetchTransports()
                return response.data
            } catch (err) {
                console.error('Add transport failed:', err)
                let apiError = 'فشل في إضافة النقل'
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

        async updateTransport(id, transportData) {
            this.isLoading = true
            this.error = null
            try {
                const payload = {
                    transport_type: transportData.transport_type,
                    route_from: transportData.route_from || transportData.route?.start_location,
                    route_to: transportData.route_to || transportData.route?.end_location,
                    departure_time: transportData.departure_time ? (transportData.departure_time.length === 5 ? transportData.departure_time : transportData.departure_time.substring(0, 5)) : null,
                    notes: transportData.notes,
                    driver_id: transportData.driver_id,
                    trip_id: transportData.trip_id
                }
                await api.put(`/transports/${id}`, payload)
                await this.fetchTransports()
            } catch (err) {
                console.error('Update transport failed:', err)
                let apiError = 'فشل في تحديث النقل'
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

        async deleteTransport(id) {
            this.isLoading = true
            this.error = null
            try {
                await api.delete(`/transports/${id}`)
                await this.fetchTransports()
            } catch (err) {
                console.error('Delete transport failed:', err)
                this.error = 'فشل في حذف النقل'
                throw err
            } finally {
                this.isLoading = false
            }
        }
    }
})
