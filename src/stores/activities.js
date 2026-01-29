import { defineStore } from 'pinia'
import api from '@/lib/axios'

export const useActivitiesStore = defineStore('activities', {
    state: () => ({
        activities: [],
        isLoading: false,
        error: null
    }),
    actions: {
        async fetchActivities() {
            this.isLoading = true
            this.error = null
            try {
                const response = await api.get('/activities')
                this.activities = response.data.data || response.data || []
            } catch (err) {
                console.error('Fetch activities failed:', err)
                this.error = 'فشل في تحميل مستودع الأنشطة'
            } finally {
                this.isLoading = false
            }
        },

        async addActivity(activityData) {
            this.isLoading = true
            this.error = null
            try {
                const response = await api.post('/admin/activities', activityData)
                await this.fetchActivities()
                return response.data
            } catch (err) {
                console.error('Add activity failed:', err)
                this.error = 'فشل في تسجيل النشاط الجديد'
                throw err
            } finally {
                this.isLoading = false
            }
        },

        async updateActivity(id, updatedData) {
            this.isLoading = true
            this.error = null
            try {
                const response = await api.put(`/admin/activities/${id}`, updatedData)
                await this.fetchActivities()
                return response.data
            } catch (err) {
                console.error('Update activity failed:', err)
                this.error = 'فشل في تحديث بيانات النشاط'
                throw err
            } finally {
                this.isLoading = false
            }
        },

        async updateStatus(id, newStatus) {
            this.isLoading = true
            this.error = null
            try {
                const response = await api.patch(`/activities/${id}/status`, { status: newStatus })
                await this.fetchActivities()
                return response.data
            } catch (err) {
                console.error('Update status failed:', err)
                this.error = 'فشل في تحديث حالة النشاط'
                throw err
            } finally {
                this.isLoading = false
            }
        },

        async deleteActivity(id) {
            this.isLoading = true
            this.error = null
            try {
                await api.delete(`/admin/activities/${id}`)
                await this.fetchActivities()
            } catch (err) {
                console.error('Delete activity failed:', err)
                this.error = 'فشل في حذف النشاط'
                throw err
            } finally {
                this.isLoading = false
            }
        }
    }
})
