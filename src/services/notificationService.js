import api from '@/lib/axios'

export const notificationService = {
    /**
     * Get unread notifications count for a user
     */
    async getUnreadCount() {
        const response = await api.get('/notifications/unread-count')
        return response.data.count
    },

    /**
     * Mark a notification as read
     */
    async markAsRead(notificationId) {
        await api.post(`/notifications/${notificationId}/read`)
    },

    /**
     * Get filtered notifications based on user role and assignments
     */
    async getUserNotifications() {
        const response = await api.get('/notifications')
        return response.data
    },

    /**
     * Send general notification to all users (Admin only)
     */
    async sendGeneralNotification(title, message) {
        const response = await api.post('/admin/notifications/general', { title, message })
        return response.data
    },

    /**
     * Send notification to specific trip (Supervisor only)
     */
    async sendTripNotification(tripId, title, message) {
        const response = await api.post(`/supervisor/trips/${tripId}/notify`, { title, message })
        return response.data
    },

    /**
     * Send notification to specific group (Supervisor only)
     */
    async sendGroupNotification(groupId, title, message) {
        const response = await api.post(`/supervisor/groups/${groupId}/notify`, { title, message })
        return response.data
    },

    /**
     * Get trips assigned to supervisor
     */
    async getSupervisorTrips() {
        const response = await api.get('/supervisor/trips')
        return response.data
    },

    /**
     * Get groups assigned to supervisor
     */
    async getSupervisorGroups() {
        const response = await api.get('/supervisor/groups')
        return response.data
    },

    /**
     * Broadcast FCM notification to all users
     */
    async broadcastNotification(data) {
        const response = await api.post('/notifications/broadcast', data)
        return response.data
    },

    /**
     * Get all notifications (for debugging/admin history)
     */
    async getAllNotifications() {
        const response = await api.get('/admin/notifications')
        return response.data
    },

    /**
     * Send notification to specific user (Admin only)
     */
    async sendUserNotification(userId, data) {
        // data = { title: "...", message: "..." }
        const response = await api.post(`/notifications/user/${userId}`, data)
        return response.data
    }
}
