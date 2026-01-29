import api from '@/lib/axios'

export const activityService = {
    async getActivities() {
        const response = await api.get('/activities')
        return response.data
    },

    async updateStatus(id, newStatus) {
        const response = await api.patch(`/activities/${id}/status`, { status: newStatus })
        return response.data
    },

    async addActivity(activity) {
        const response = await api.post('/admin/activities', activity)
        return response.data
    },

    async updateActivity(id, updatedData) {
        const response = await api.put(`/admin/activities/${id}`, updatedData)
        return response.data
    },

    async deleteActivity(id) {
        const response = await api.delete(`/admin/activities/${id}`)
        return response.data
    }
}
