import api from '@/lib/axios'

export const adService = {
    /**
     * Get all active ads (Publically accessible)
     */
    async getAds() {
        const response = await api.get('/ads')
        return response.data
    },

    /**
     * Get all ads including inactive (Admin only)
     */
    async getAllAdsAdmin() {
        const response = await api.get('/admin/ads')
        return response.data
    },

    /**
     * Create a new ad (Admin only)
     */
    async createAd(adData) {
        const response = await api.post('/admin/ads', adData)
        return response.data
    },

    /**
     * Update an existing ad (Admin only)
     */
    async updateAd(adId, adData) {
        const response = await api.put(`/admin/ads/${adId}`, adData)
        return response.data
    },

    /**
     * Delete an ad (Admin only)
     */
    async deleteAd(adId) {
        const response = await api.delete(`/admin/ads/${adId}`)
        return response.data
    }
}
