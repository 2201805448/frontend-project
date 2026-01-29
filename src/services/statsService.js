import api from '@/lib/axios'

/**
 * Service for fetching administrative and operational statistics
 * Controller: AdminReportController / StatsController
 */
export const statsService = {
    async getGlobalStats() {
        try {
            const response = await api.get('/admin/stats')
            // Match the data structure expected by Reports.vue
            const data = response.data.data || response.data

            // Fallback to structure if backend differs slightly
            return {
                trips: data.trips || { total: 0, planned: 0, ongoing: 0, completed: 0 },
                packages: data.packages || { active: 0, total: 0 },
                pilgrims: data.pilgrims || { total: 0, distribution: [] },
                bookings: data.bookings || { total: 0, confirmed: 0, pending: 0, attendanceRate: 0 },
                evaluations: data.evaluations || { averageRating: 0, satisfactionRate: 0, recentFeedback: [] }
            }
        } catch (err) {
            console.error('Fetch global stats failed:', err)
            throw err
        }
    }
}
