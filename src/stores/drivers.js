import { defineStore } from 'pinia'
import api from '@/lib/axios'

export const useDriversStore = defineStore('drivers', {
    state: () => ({
        drivers: [],
        isLoading: false,
        error: null
    }),
    actions: {
        async fetchDrivers() {
            this.isLoading = true
            this.error = null
            try {
                const response = await api.get('/drivers')
                const rawData = response.data.data || response.data
                const driversArray = Array.isArray(rawData) ? rawData : []

                this.drivers = driversArray.map(d => ({
                    ...d,
                    id: d.driver_id || d.id,
                    driver_id: d.driver_id || d.id,
                    name: d.name || d.full_name || '',
                    license_number: d.license_number || d.license || '',
                    phone_number: d.phone_number || d.phone || d.contact || '',
                    status: (['ACTIVE', 'INACTIVE'].includes((d.status || '').toUpperCase()) ? d.status : 'ACTIVE').toUpperCase()
                }))
            } catch (err) {
                console.error('Fetch drivers failed:', err)
                this.error = 'فشل في تحميل بيانات السائقين'
            } finally {
                this.isLoading = false
            }
        },

        async addDriver(driverData) {
            this.isLoading = true
            this.error = null
            try {
                const payload = {
                    name: driverData.name,
                    license_number: driverData.license_number,
                    phone_number: driverData.phone_number,
                    status: (driverData.status || 'ACTIVE').toUpperCase()
                }
                const response = await api.post('/drivers', payload)
                await this.fetchDrivers()
                return response.data
            } catch (err) {
                console.error('Add driver failed:', err)
                const apiError = err.response?.data?.message || 'فشل في إضافة السائق'
                this.error = apiError
                throw err
            } finally {
                this.isLoading = false
            }
        },

        async updateDriver(id, driverData) {
            console.log('Update Driver ID:', id)
            this.isLoading = true
            this.error = null
            try {
                const payload = {
                    name: driverData.name,
                    license_number: driverData.license_number,
                    phone_number: driverData.phone_number,
                    status: (driverData.status || 'ACTIVE').toUpperCase()
                }
                const response = await api.put(`/drivers/${id}`, payload)
                await this.fetchDrivers()
                return response.data
            } catch (err) {
                console.error('Update driver failed:', err)
                const apiError = err.response?.data?.message || 'فشل في تحديث بيانات السائق'
                this.error = apiError
                throw err
            } finally {
                this.isLoading = false
            }
        },

        async deleteDriver(id) {
            console.log('Delete Driver ID:', id)
            this.isLoading = true
            this.error = null
            try {
                await api.delete(`/drivers/${id}`)
                await this.fetchDrivers()
            } catch (err) {
                console.error('Delete driver failed:', err)
                this.error = 'فشل في حذف السائق'
                throw err
            } finally {
                this.isLoading = false
            }
        }
    }
})
