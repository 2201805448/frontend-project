import { defineStore } from 'pinia'
import api from '@/lib/axios'

export const useRoutesStore = defineStore('routes', {
    state: () => ({
        routes: [],
        isLoading: false,
        error: null
    }),
    actions: {
        async fetchRoutes() {
            this.isLoading = true
            this.error = null
            try {
                const response = await api.get('/routes')
                const rawData = response.data.data || response.data
                const routesArray = Array.isArray(rawData) ? rawData : []

                this.routes = routesArray.map(r => ({
                    ...r,
                    id: r.route_id || r.id,
                    route_id: r.route_id || r.id,
                    route_name: r.route_name,
                    start_location: r.start_location,
                    end_location: r.end_location,
                    estimated_duration_mins: r.estimated_duration_mins || 0,
                    distance_km: r.distance_km || 0
                }))
            } catch (err) {
                console.error('Fetch routes failed:', err)
                this.error = 'فشل في تحميل المسارات'
            } finally {
                this.isLoading = false
            }
        },

        async addRoute(routeData) {
            this.isLoading = true
            this.error = null
            try {
                const payload = {
                    route_name: routeData.route_name,
                    start_location: routeData.start_location,
                    end_location: routeData.end_location,
                    estimated_duration_mins: routeData.estimated_duration_mins,
                    distance_km: routeData.distance_km
                }
                const response = await api.post('/routes', payload)
                await this.fetchRoutes()
                return response.data
            } catch (err) {
                console.error('Add route failed:', err)
                this.error = err.response?.data?.message || 'فشل في إضافة المسار'
                throw err
            } finally {
                this.isLoading = false
            }
        },

        async updateRoute(id, routeData) {
            this.isLoading = true
            this.error = null
            try {
                const payload = {
                    route_name: routeData.route_name,
                    start_location: routeData.start_location,
                    end_location: routeData.end_location,
                    estimated_duration_mins: routeData.estimated_duration_mins,
                    distance_km: routeData.distance_km
                }
                await api.put(`/routes/${id}`, payload)
                await this.fetchRoutes()
            } catch (err) {
                console.error('Update route failed:', err)
                this.error = err.response?.data?.message || 'فشل في تحديث المسار'
                throw err
            } finally {
                this.isLoading = false
            }
        },

        async deleteRoute(id) {
            this.isLoading = true
            this.error = null
            try {
                await api.delete(`/routes/${id}`)
                await this.fetchRoutes()
            } catch (err) {
                console.error('Delete route failed:', err)
                this.error = 'فشل في حذف المسار'
                throw err
            } finally {
                this.isLoading = false
            }
        }
    }
})
