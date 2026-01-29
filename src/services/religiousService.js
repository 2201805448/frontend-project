import api from '@/lib/axios'

export const religiousService = {
    /**
     * Get all religious guides
     */
    async getGuides() {
        const response = await api.get('/guides')
        return response.data
    },

    /**
     * Get prayer times based on location
     */
    async getPrayerTimes(location = 'MAKKAH') {
        const response = await api.get('/prayer-times', { params: { location } })
        return response.data
    },

    /**
     * Admin: Create guide
     */
    async createGuide(data) {
        const response = await api.post('/admin/guides', data)
        return response.data
    },

    /**
     * Admin: Update guide
     */
    async updateGuide(id, data) {
        const response = await api.put(`/admin/guides/${id}`, data)
        return response.data
    },

    /**
     * Admin: Delete guide
     */
    async deleteGuide(id) {
        const response = await api.delete(`/admin/guides/${id}`)
        return response.data
    }
}
