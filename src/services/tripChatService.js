import api from '@/lib/axios'

export const tripChatService = {
    /**
     * Get messages for a specific trip channel
     * Controller: TripChatController@index
     */
    async getMessages(tripId) {
        try {
            const response = await api.get(`/trips/${tripId}/chat`)
            return response.data.data || response.data || []
        } catch (err) {
            console.error('Fetch chat messages failed:', err)
            // Return a friendly system message if fetch fails
            return [{
                id: 'err',
                senderId: 'SYSTEM',
                senderName: 'النظام',
                text: 'فشل في تحميل المحادثة حالياً. جاري محاولة الربط مع الخادم...',
                sentAt: new Date().toISOString(),
                isSystem: true
            }]
        }
    },

    /**
     * Send a message to a trip channel
     * Controller: TripChatController@store
     */
    async sendMessage(tripId, messageData) {
        try {
            const response = await api.post(`/trips/${tripId}/chat`, {
                message: messageData.text, // Payload field usually 'message' or 'content'
                role: messageData.role
            })
            return response.data.data || response.data
        } catch (err) {
            console.error('Send chat message failed:', err)
            throw err
        }
    }
}
